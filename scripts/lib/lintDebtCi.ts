/**
 * CI sharding and step-summary helpers for scripts/checkLintDebt.ts.
 *
 * @file scripts/lib/lintDebtCi.ts
 */

import { readdir } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { isDuplicateArtifactPath } from "./lintDebt";

export const LINT_FILE_EXTENSIONS = /\.(?:ts|tsx|js|jsx|mjs|cjs)$/;

export const lintWorkerResultSchema = z.array(
  z.object({
    filePath: z.string(),
    errorCount: z.number(),
    messages: z.array(
      z.object({
        ruleId: z.string().nullable(),
        line: z.number().optional(),
        column: z.number().optional(),
        messageId: z.string().optional(),
        message: z.string(),
      }),
    ),
    suppressedMessages: z
      .array(
        z.object({
          ruleId: z.string().nullable(),
        }),
      )
      .optional(),
  }),
);

export type LintWorkerResult = z.infer<typeof lintWorkerResultSchema>[number];

export function parseLintDebtWorkerCount(raw: string | undefined): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 4);
}

export function splitLintShards(files: readonly string[], workerCount: number): string[][] {
  const count = Math.max(1, Math.min(workerCount, files.length || 1));
  const shards: string[][] = Array.from({ length: count }, () => []);
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const bucket = shards[i % count];
    if (file !== undefined && bucket !== undefined) {
      bucket.push(file);
    }
  }
  return shards;
}

/** One running shard: `done` settles when its worker exits, `kill` stops it. */
export interface LintShardHandle {
  readonly done: Promise<void>;
  readonly kill: () => void;
}

/**
 * Starts every shard and waits for all of them. When any shard fails, the
 * others are killed before the error is rethrown. A typed-ESLint worker holds
 * several GB, and a sibling left running after the parent has failed is
 * reparented to PID 1 and keeps that memory while the CI runner is trying to
 * clean up the job.
 */
export async function runLintShards<T>(
  shards: readonly T[],
  start: (shard: T, index: number) => LintShardHandle,
): Promise<void> {
  const started: LintShardHandle[] = [];
  try {
    shards.forEach((shard, index) => {
      started.push(start(shard, index));
    });
    await Promise.all(started.map((handle) => handle.done));
  } catch (error) {
    for (const handle of started) handle.kill();
    throw error;
  }
}

/** Why a lint worker ended, in words an operator can act on. */
export function describeLintWorkerExit(
  code: number | null,
  signal: string | null | undefined,
  stderrTail: string,
): string {
  const killedBy = signal ?? null;
  let how = `exited with code ${String(code)}`;
  if (killedBy !== null) {
    how = `was killed by ${killedBy}`;
  } else if (code === null) {
    how = "was killed by a signal (no exit code reported)";
  }
  const hint = killedBy === "SIGKILL" || code === null ? " - usually the OS out-of-memory killer" : "";
  return stderrTail.length > 0
    ? `lint-debt worker ${how}${hint}: ${stderrTail}`
    : `lint-debt worker ${how}${hint}`;
}

export async function collectLintTargetFiles(
  srcDir: string,
  repoRoot: string,
  isIgnored: (relPath: string) => Promise<boolean>,
): Promise<string[]> {
  const candidates: string[] = [];

  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".next") {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(repoRoot, fullPath);
      if (isDuplicateArtifactPath(relPath)) continue;
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (LINT_FILE_EXTENSIONS.test(entry.name)) {
        candidates.push(relPath);
      }
    }
  }

  await walk(srcDir);
  candidates.sort((a, b) => a.localeCompare(b));
  const checks = await Promise.all(
    candidates.map(async (relPath) => ({ relPath, ignored: await isIgnored(relPath) })),
  );
  return checks.filter((c) => !c.ignored).map((c) => c.relPath);
}

export interface LintDebtSummaryInput {
  tracked: number;
  trackedBaseline: number;
  declined: number;
  declinedBaseline: number;
  casts: number;
  castsBaseline: number;
  asAny: number;
  assertionSites: number;
  assertionSitesBaseline: number;
  loose: number;
  looseBaseline: number;
  fileDisables: number;
  fileDisablesCeiling: number;
  pnc?: number | undefined;
  pncBaseline?: number | undefined;
  workers: number;
}

function formatDelta(current: number, baseline: number): string {
  const diff = current - baseline;
  if (diff === 0) return "0";
  return diff > 0 ? `+${diff}` : `${diff}`;
}

export function formatLintDebtStepSummary(m: LintDebtSummaryInput): string {
  const rows: Array<[string, number | string, number | string, string]> = [
    ["Tracked rules", m.tracked, m.trackedBaseline, formatDelta(m.tracked, m.trackedBaseline)],
    ["Declined rules", m.declined, m.declinedBaseline, formatDelta(m.declined, m.declinedBaseline)],
    ["Type casts (as any)", `${m.casts} (${m.asAny})`, m.castsBaseline, formatDelta(m.casts, m.castsBaseline)],
    ["Assertion sites", m.assertionSites, m.assertionSitesBaseline, formatDelta(m.assertionSites, m.assertionSitesBaseline)],
    ["Loose optionality", m.loose, m.looseBaseline, formatDelta(m.loose, m.looseBaseline)],
    ["File-level disables", m.fileDisables, m.fileDisablesCeiling, formatDelta(m.fileDisables, m.fileDisablesCeiling)],
  ];
  if (m.pnc !== undefined && m.pncBaseline !== undefined) {
    rows.push([
      "prefer-nullish-coalescing",
      m.pnc,
      m.pncBaseline,
      formatDelta(m.pnc, m.pncBaseline),
    ]);
  }
  const lines = [
    `### Lint Debt Audit (${m.workers} worker${m.workers === 1 ? "" : "s"})`,
    "",
    "| Metric | Live | Baseline | Delta |",
    "| --- | ---: | ---: | ---: |",
    ...rows.map(([label, live, base, delta]) => `| ${label} | ${live} | ${base} | ${delta} |`),
    "",
  ];
  return lines.join("\n");
}
