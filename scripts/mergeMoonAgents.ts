/**
 * §18g — merge each `moon-agent-<N>` account into its
 * `planetary-moon-<sign>-<deg>` twin (docs/physics/SYNTHESIS_MODEL.md).
 *
 * Feed events and publications move to the twin. The twin keeps its own
 * subscription, or receives the duplicate's if it has none. The duplicate's
 * profile and account are then removed. An account that anything else points
 * at, or that looks used, is skipped and listed with its reasons.
 *
 * DRY RUN BY DEFAULT: it reads inside a READ ONLY transaction and prints the
 * plan with a fingerprint. `--apply=<fingerprint>` carries out exactly that plan
 * in one transaction, recording every row it changes in a
 * `moon_agent_merge_<stamp>` table. The fingerprint covers the pairs, the rows
 * to move or remove, both subscriptions of each pair, the skips and these script
 * files. If any of that has changed since the dry run (the 03:00 UTC feed
 * pruning removes old events) it refuses; run the dry run again.
 *
 * `--restore=<table>` shows how to undo a merge and `--apply` does it, once.
 * Rows moved or subscriptions changed since the merge are left as they are. It
 * refuses if a removed account exists again, or if users, user_profiles or
 * user_subscriptions have gained, lost or retyped a column.
 *
 *   railway run --service Postgres -- sh -c \
 *     'PGOPTIONS="-c default_transaction_read_only=on" bun scripts/mergeMoonAgents.ts'
 *   railway run --service Postgres -- bun scripts/mergeMoonAgents.ts --apply=<fingerprint>
 */
import { readFileSync } from "node:fs";
import pg from "pg";
import {
  fingerprint,
  planFingerprint,
  planMerge,
  sourceVersion,
  summarizePlan,
  type MergePlan,
} from "./lib/moonAgentMerge";
import {
  applyMerge,
  applyUndo,
  isSnapshotTableName,
  lockMergeRows,
  planUndo,
  readDuplicates,
  snapshotTableName,
  type UndoPlan,
} from "./lib/moonAgentMergeDb";

const COMMAND = "bun scripts/mergeMoonAgents.ts";
const USAGE = `Usage:
  ${COMMAND}                                          dry run
  ${COMMAND} --apply=<plan fingerprint>               merge
  ${COMMAND} --restore=<undo table>                   dry run of the undo
  ${COMMAND} --restore=<undo table> --apply=<undo fingerprint>`;

/** A reason to stop that the operator can act on. Nothing has been changed. */
class Refusal extends Error {}

/** COMMIT itself failed, so what the database holds has to be looked at. */
class CommitFailed extends Error {
  constructor(
    reason: string,
    readonly howToCheck: string,
  ) {
    super(reason);
  }
}

interface Options {
  apply: string | null;
  restore: string | null;
}

function parseOptions(args: readonly string[]): Options {
  const options: Options = { apply: null, restore: null };
  for (const arg of args) {
    const apply = /^--apply=([0-9a-f]{16})$/.exec(arg)?.[1];
    const restore = /^--restore=(.+)$/.exec(arg)?.[1];
    if (apply && options.apply === null) options.apply = apply;
    else if (restore && isSnapshotTableName(restore) && options.restore === null) {
      options.restore = restore;
    } else throw new Refusal(`unrecognised argument: ${arg}\n${USAGE}`);
  }
  return options;
}

function row(label: string, value: number): void {
  console.log(`  ${label.padEnd(34)}${String(value).padStart(6)}`);
}

const slug = (email: string) => email.slice(0, email.indexOf("@"));

function printPlan(plan: MergePlan): void {
  const summary = summarizePlan(plan);
  row("accounts found", summary.found);
  row("  to merge", summary.merge);
  row("  skipped", summary.skipped);
  row("feed events to move", summary.feedEvents);
  row("publications to move", summary.publications);
  row("subscriptions to move", summary.subscriptionsMoved);
  row("subscriptions to remove", summary.subscriptionsRemoved);
  row("  kept one differs or ends sooner", summary.keptSubscriptionDiffers);
  row("profiles to delete", summary.profiles);
  row("accounts to delete", summary.accounts);

  if (plan.skipped.length > 0) {
    console.log("\nskipped accounts, by reason");
    for (const [reason, count] of Object.entries(summary.skipReasons).sort()) {
      console.log(`  ${reason.padEnd(44)}${String(count).padStart(5)}`);
    }
    console.log("\nskipped accounts");
    for (const account of plan.skipped) {
      console.log(`  ${slug(account.duplicateEmail)}: ${account.reasons.join("; ")}`);
    }
  }
  const differing = plan.merge.filter((step) => step.keptSubscriptionDiffers);
  if (differing.length > 0) {
    const names = differing.map((step) => slug(step.duplicateEmail)).join(", ");
    console.log(`\nkept subscription differs or ends sooner: ${names}`);
  }
  if (plan.merge.length > 0) {
    console.log(`\nfirst ${Math.min(5, plan.merge.length)} of ${plan.merge.length} pairs`);
    for (const step of plan.merge.slice(0, 5)) {
      console.log(
        `  ${slug(step.duplicateEmail)} -> ${slug(step.twinEmail)}: ` +
          `${step.feedEventIds.length} events, ${step.publicationIds.length} publications, ` +
          `subscription ${step.subscription.action}`,
      );
    }
  }
}

function printUndo(plan: UndoPlan): void {
  console.log(`undo table: ${plan.snapshotTable}`);
  row("accounts to restore", plan.reinsert.users.length);
  row("profiles to restore", plan.reinsert.user_profiles.length);
  row("subscriptions to restore", plan.reinsert.user_subscriptions.length);
  row("subscriptions to move back", plan.moveBack.user_subscriptions.length);
  row("feed events to move back", plan.moveBack.feed_events.length);
  row("publications to move back", plan.moveBack.agent_publications.length);
  row("left as they are", plan.leftAlone.length);
  for (const left of plan.leftAlone) console.log(`    ${left}`);
}

/** Run `work` in a transaction that can write nothing. */
async function readOnly(db: pg.Client, work: () => Promise<void>): Promise<void> {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const { rows } = await db.query<{ read_only: string }>(
      "SELECT current_setting('transaction_read_only') AS read_only",
    );
    if (rows[0]?.read_only !== "on") {
      throw new Refusal("the dry run could not open a read-only transaction.");
    }
    await work();
  } finally {
    await db.query("ROLLBACK");
  }
}

/** Run `work` in one write transaction, committing only if all of it succeeds. */
async function oneTransaction(
  db: pg.Client,
  howToCheck: string,
  work: () => Promise<void>,
): Promise<void> {
  await db.query("BEGIN ISOLATION LEVEL READ COMMITTED");
  try {
    await db.query("SET LOCAL lock_timeout = '5s'");
    await db.query("SET LOCAL statement_timeout = '120s'");
    await db.query("SELECT pg_advisory_xact_lock(hashtext('moon-agent-merge'))");
    await work();
  } catch (error) {
    // A rollback that cannot be sent must not hide why the work failed; the
    // server abandons the transaction when the connection goes.
    await db.query("ROLLBACK").catch(() => undefined);
    throw error;
  }
  try {
    await db.query("COMMIT");
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new CommitFailed(reason, howToCheck);
  }
}

async function merge(db: pg.Client, version: string, approved: string | null): Promise<void> {
  if (approved === null) {
    console.log("Moon Agent merge: dry run, nothing is written\n");
    await readOnly(db, async () => {
      const plan = planMerge(await readDuplicates(db));
      printPlan(plan);
      if (plan.merge.length === 0) {
        console.log("\nNothing to merge.");
        return;
      }
      const reviewed = planFingerprint(plan, version);
      console.log(`\nPlan fingerprint: ${reviewed}`);
      console.log(`To apply exactly this plan: ${COMMAND} --apply=${reviewed}`);
    });
    return;
  }
  console.log("Moon Agent merge: apply\n");
  const snapshot = snapshotTableName(new Date());
  let merged = 0;
  const howToCheck =
    "Run the dry run to see what the database holds; " +
    "if it did commit, the undo table named above exists.";
  await oneTransaction(db, howToCheck, async () => {
    await lockMergeRows(db);
    const plan = planMerge(await readDuplicates(db));
    printPlan(plan);
    // The new fingerprint is not shown: only a reviewed dry run's is for applying.
    if (planFingerprint(plan, version) !== approved) {
      throw new Refusal(
        "the data or the script changed since that dry run. Run the dry run again and review it.",
      );
    }
    if (plan.merge.length === 0) throw new Refusal("nothing to merge.");
    // Said before the commit, so it is on screen even if the commit is not confirmed.
    console.log(`\nundo table: ${snapshot}`);
    await applyMerge(db, plan, snapshot);
    merged = plan.merge.length;
  });
  console.log(`\nCommitted: ${merged} accounts merged. Undo table: ${snapshot}`);
  console.log(`To see how to undo this: ${COMMAND} --restore=${snapshot}`);
}

async function undo(
  db: pg.Client,
  version: string,
  table: string,
  approved: string | null,
): Promise<void> {
  if (approved === null) {
    console.log("Moon Agent merge: dry run of the undo, nothing is written\n");
    await readOnly(db, async () => {
      const plan = await planUndo(db, table);
      printUndo(plan);
      const reviewed = fingerprint({ version, plan });
      console.log(`\nUndo fingerprint: ${reviewed}`);
      console.log(`To undo exactly this: ${COMMAND} --restore=${table} --apply=${reviewed}`);
    });
    return;
  }
  console.log("Moon Agent merge: undo\n");
  const howToCheck =
    `Run ${COMMAND} --restore=${table} without --apply: ` +
    `"already been used" means it committed; a listed plan means it did not.`;
  await oneTransaction(db, howToCheck, async () => {
    const plan = await planUndo(db, table);
    printUndo(plan);
    if (fingerprint({ version, plan }) !== approved) {
      throw new Refusal(
        "the data or the script changed since that dry run. Run it again and review it.",
      );
    }
    await applyUndo(db, plan);
  });
  console.log("\nCommitted: Merge undone.");
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const url = process.env.DATABASE_PUBLIC_URL;
  if (!url) throw new Refusal("DATABASE_PUBLIC_URL is not set.");
  const { hostname, pathname } = new URL(url);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  console.log(`database: ${pathname.slice(1)} (${local ? "local" : "remote"})`);
  const version = sourceVersion((file) => readFileSync(new URL(file, import.meta.url), "utf8"));
  console.log(`script version: ${version}`);
  const db = new pg.Client({
    connectionString: url,
    ssl: local ? false : { rejectUnauthorized: false },
  });
  await db.connect();
  try {
    // Dates are read, and rows recorded as text, the same way on every connection.
    await db.query("SET DateStyle = 'ISO, YMD'");
    if (options.restore) await undo(db, version, options.restore, options.apply);
    else await merge(db, version, options.apply);
  } finally {
    await db.end();
  }
}

try {
  await main();
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  const outcome =
    error instanceof CommitFailed
      ? `The commit was not confirmed. ${error.howToCheck}`
      : "Nothing was changed.";
  console.error(`\nStopped: ${reason}\n${outcome}`);
  process.exitCode = 1;
}
