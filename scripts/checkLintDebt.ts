import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { appendFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import { z } from "zod";

import { AUDITED_RULES } from "../eslint.config.audit.mjs";
import {
  compareAssertionSites,
  compareCasts,
  compareDeclinedDebt,
  compareLintDebt,
  compareLooseOptionality,
  compareSubBaseline,
  compareSuppressions,
  findPerRuleRegressions,
  lintDebtBaselineSchema,
  scanAssertionSites,
  scanFileCasts,
  scanFileLevelDisables,
  scanLooseOptionality,
} from "./lib/lintDebt";
import {
  collectLintTargetFiles,
  describeLintWorkerExit,
  formatLintDebtStepSummary,
  lintWorkerResultSchema,
  parseLintDebtWorkerCount,
  runLintShards,
  splitLintShards,
  type LintShardHandle,
  type LintWorkerResult,
} from "./lib/lintDebtCi";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

function flagValue(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  const val = idx !== -1 ? process.argv[idx + 1] : undefined;
  return val && !val.startsWith("--") ? val : null;
}

if (process.argv.includes("--lint-worker")) {
  const inPath = flagValue("--worker-in");
  const outPath = flagValue("--worker-out");
  if (!inPath || !outPath) {
    console.error("--lint-worker requires --worker-in and --worker-out");
    process.exit(1);
  }
  const files = z.array(z.string()).parse(JSON.parse(await readFile(inPath, "utf8")));
  const workerEslint = new ESLint({ cwd: repoRoot, overrideConfigFile: "eslint.config.audit.mjs" });
  const raw = files.length > 0 ? await workerEslint.lintFiles(files) : [];
  const compact: LintWorkerResult[] = raw.map((r) => ({
    filePath: r.filePath,
    errorCount: r.errorCount,
    messages: r.messages.map((m) => ({
      ruleId: m.ruleId,
      ...(m.line !== undefined ? { line: m.line } : {}),
      ...(m.column !== undefined ? { column: m.column } : {}),
      ...(m.messageId !== undefined ? { messageId: m.messageId } : {}),
      message: m.message,
    })),
    suppressedMessages: (r.suppressedMessages ?? []).map((s) => ({ ruleId: s.ruleId })),
  }));
  await writeFile(outPath, JSON.stringify(compact), "utf8");
  process.exit(0);
}

const baselinePath = new URL("../.lint-debt-baseline.json", import.meta.url);
const baseline = lintDebtBaselineSchema.parse(
  JSON.parse(await readFile(baselinePath, "utf8")),
);
const auditedRuleNames = Object.keys(AUDITED_RULES).sort();
const baselineRuleNames = Object.keys(baseline.rules).sort();

const ruleArgIdx = process.argv.indexOf("--rule");
const rawRuleCandidate = ruleArgIdx !== -1 ? process.argv[ruleArgIdx + 1] : undefined;
const rawRuleFilter =
  rawRuleCandidate && !rawRuleCandidate.startsWith("-")
    ? rawRuleCandidate
    : null;

if (ruleArgIdx !== -1 && !rawRuleFilter) {
  console.error("❌ --rule requires a rule name argument.");
  process.exit(1);
}

const messageIdArgIdx = process.argv.indexOf("--messageId");
const rawMessageIdCandidate = messageIdArgIdx !== -1 ? process.argv[messageIdArgIdx + 1] : undefined;
const messageIdFilter =
  rawMessageIdCandidate && !rawMessageIdCandidate.startsWith("-")
    ? rawMessageIdCandidate
    : null;

if (messageIdArgIdx !== -1 && !messageIdFilter) {
  console.error("❌ --messageId requires a messageId argument.");
  process.exit(1);
}

let ruleFilter: string | null = null;
if (rawRuleFilter) {
  if (auditedRuleNames.includes(rawRuleFilter)) {
    ruleFilter = rawRuleFilter;
  } else if (auditedRuleNames.includes(`@typescript-eslint/${rawRuleFilter}`)) {
    ruleFilter = `@typescript-eslint/${rawRuleFilter}`;
  } else {
    console.error(
      `❌ Unknown rule "${rawRuleFilter}". Note: --rule validates against the 28 audited rules (defined in checkLintDebt.ts). Valid audited rules:`,
    );
    for (const r of auditedRuleNames) {
      console.error(`  ${r} (or ${r.replace("@typescript-eslint/", "")})`);
    }
    process.exit(1);
  }
}

console.log("Checking lint debt, casts, and assertion sites against baseline...");
const startTime = Date.now();
// The ESLint stage alone takes ~390 s on a 4-core container, so 5 minutes
// failed healthy runs there; this is a hang backstop, not a speed target.
const WATCHDOG_MS = 480_000;
const timeoutTimer = setTimeout(() => {
  console.error(`\n❌ checkLintDebt timed out after ${WATCHDOG_MS / 60_000} minutes.`);
  process.exit(1);
}, WATCHDOG_MS);
timeoutTimer.unref();

const heartbeat = setInterval(() => {
  const elapsedSec = Math.round((Date.now() - startTime) / 1000);
  console.log(`⏳ checkLintDebt in progress (${elapsedSec}s elapsed)...`);
}, 15_000);
heartbeat.unref();

const typesDir = path.join(repoRoot, ".next", "types");
const needsTypegen = !existsSync(typesDir) || process.argv.includes("--typegen");
if (needsTypegen) {
  console.log("[1/6] Generating Next.js route types...");
  execFileSync("./node_modules/.bin/next", ["typegen"], {
    cwd: repoRoot,
    stdio: "ignore",
  });
} else {
  console.log("[1/6] Next.js route types already present, skipping redundant typegen.");
}

if (JSON.stringify(auditedRuleNames) !== JSON.stringify(baselineRuleNames)) {
  console.error(
    "Lint debt configuration and baseline cover different rules; re-run the full audit and update both together.",
  );
  process.exit(1);
}

function startLintWorker(inPath: string, outPath: string): LintShardHandle {
  const child = spawn(
    process.execPath,
    [path.join(repoRoot, "scripts", "checkLintDebt.ts"), "--lint-worker", "--worker-in", inPath, "--worker-out", outPath],
    {
      cwd: repoRoot,
      env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=4096" },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  let stderr = "";
  child.stderr?.on("data", (chunk: Buffer) => {
    stderr += chunk.toString();
  });
  const done = new Promise<void>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(describeLintWorkerExit(code, signal, stderr.slice(-1500))));
    });
  });
  return {
    done,
    kill: () => {
      child.kill("SIGKILL");
    },
  };
}

async function runAuditEslint(eslint: ESLint, workers: number): Promise<LintWorkerResult[]> {
  if (workers <= 1) {
    return await eslint.lintFiles(["src"]);
  }
  const files = await collectLintTargetFiles(
    path.join(repoRoot, "src"),
    repoRoot,
    (relPath) => eslint.isPathIgnored(relPath),
  );
  const shards = splitLintShards(files, workers);
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "lint-debt-"));
  try {
    const jobs = shards.map((shardFiles, idx) => ({
      shardFiles,
      inPath: path.join(tmpDir, `in-${idx}.json`),
      outPath: path.join(tmpDir, `out-${idx}.json`),
    }));
    await Promise.all(
      jobs.map((job) => writeFile(job.inPath, JSON.stringify(job.shardFiles), "utf8")),
    );
    // One failed worker kills the rest (runLintShards); never leave an orphan.
    await runLintShards(jobs, (job) => startLintWorker(job.inPath, job.outPath));
    const parsedShards = await Promise.all(
      jobs.map(async (job) =>
        lintWorkerResultSchema.parse(JSON.parse(await readFile(job.outPath, "utf8"))),
      ),
    );
    return parsedShards.flat();
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

const workerCount = ruleFilter ? 1 : parseLintDebtWorkerCount(process.env.LINT_DEBT_WORKERS);
console.log(
  `[2/6] Linting src/ against 28 audited rules (ESLint${workerCount > 1 ? `, ${workerCount} workers` : ""})...`,
);
const eslint = new ESLint({
  cwd: repoRoot,
  overrideConfigFile: "eslint.config.audit.mjs",
});
const results = await runAuditEslint(eslint, workerCount);
const counts: Record<string, number> = Object.fromEntries(
  auditedRuleNames.map((rule) => [rule, 0]),
);
let lintErrors = 0;

const declinedRules = new Set(Object.keys(baseline.declined.rules));
const subBaselineRules = new Set<string>();
if (baseline.subBaselines?.preferNullishCoalescing) {
  subBaselineRules.add("@typescript-eslint/prefer-nullish-coalescing");
}

interface RuleFinding {
  file: string;
  line: number;
  column: number;
  messageId: string;
  message: string;
}

const ruleFindings: RuleFinding[] = [];

interface FileDebt {
  filePath: string;
  trackedCount: number;
  byRule: Record<string, number>;
}

const liveSuppressions: Record<string, number> = {};
const fileDebts: FileDebt[] = [];

for (const result of results) {
  lintErrors += result.errorCount;
  let fileTrackedCount = 0;
  const fileByRule: Record<string, number> = {};

  for (const suppressed of result.suppressedMessages ?? []) {
    if (suppressed.ruleId && Object.hasOwn(counts, suppressed.ruleId)) {
      liveSuppressions[suppressed.ruleId] = (liveSuppressions[suppressed.ruleId] ?? 0) + 1;
    }
  }

  for (const message of result.messages) {
    if (message.ruleId && Object.hasOwn(counts, message.ruleId)) {
      counts[message.ruleId] = (counts[message.ruleId] ?? 0) + 1;
      if (!declinedRules.has(message.ruleId) && !subBaselineRules.has(message.ruleId)) {
        fileTrackedCount += 1;
        fileByRule[message.ruleId] = (fileByRule[message.ruleId] ?? 0) + 1;
      }
    }
    if (ruleFilter && message.ruleId === ruleFilter) {
      if (!messageIdFilter || message.messageId === messageIdFilter) {
        ruleFindings.push({
          file: path.relative(repoRoot, result.filePath),
          line: message.line ?? 0,
          column: message.column ?? 0,
          messageId: message.messageId ?? "default",
          message: message.message,
        });
      }
    }
  }

  if (fileTrackedCount > 0) {
    fileDebts.push({
      filePath: path.relative(repoRoot, result.filePath),
      trackedCount: fileTrackedCount,
      byRule: fileByRule,
    });
  }
}

if (lintErrors > 0) {
  console.error(
    `Audit aborted: the normal lint configuration reported ${lintErrors} error(s).`,
  );
  process.exit(1);
}

const trackedTotal = Object.entries(counts).reduce(
  (total, [rule, count]) =>
    total + (declinedRules.has(rule) || subBaselineRules.has(rule) ? 0 : count),
  0,
);
const declinedTotal = Object.entries(counts).reduce(
  (total, [rule, count]) => total + (declinedRules.has(rule) ? count : 0),
  0,
);

const baselineDeclinedTotal =
  baseline.declined.total ??
  Object.values(baseline.declined.rules).reduce((a, b) => a + b, 0);

if (ruleFilter) {
  const distinctFiles = new Set(ruleFindings.map((f) => f.file)).size;
  const filterDesc = messageIdFilter ? ` [messageId: ${messageIdFilter}]` : "";
  console.log(
    `\n=== FINDINGS FOR ${ruleFilter}${filterDesc}: ${ruleFindings.length} total across ${distinctFiles} file(s) ===\n`,
  );

  const byMessageId = new Map<string, RuleFinding[]>();
  for (const f of ruleFindings) {
    const list = byMessageId.get(f.messageId) ?? [];
    list.push(f);
    byMessageId.set(f.messageId, list);
  }

  const sortedMessageIds = [...byMessageId.entries()].sort(
    (a, b) => b[1].length - a[1].length,
  );

  console.log("Distribution by messageId:");
  for (const [mid, list] of sortedMessageIds) {
    console.log(`  ${mid}: ${list.length}`);
  }
  console.log("");

  if (!process.argv.includes("--summary")) {
    for (const [mid, list] of sortedMessageIds) {
      console.log(`[messageId: ${mid}] (${list.length} finding${list.length === 1 ? "" : "s"})`);
      list.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
      for (const f of list) {
        console.log(`  ${f.file}:${f.line}:${f.column} - ${f.message}`);
      }
      console.log("");
    }
  }

  if (!process.argv.includes("--ratchet") && process.env.LINT_DEBT_AUTO_RATCHET !== "1") {
    console.log("ℹ️  Query mode (--rule) — gate checks skipped.");
    process.exit(0);
  }
}

// Scan and count type casts (as any, as unknown as) in src/
console.log("[3/6] Scanning codebase for type casts (as any, as unknown as)...");
const castScan = scanFileCasts(path.join(repoRoot, "src"), repoRoot);
const currentCasts = castScan.summary;
const baselineCasts = baseline.casts;

if (!baselineCasts) {
  console.error("❌ Baseline is missing the required `casts` section; aborting audit.");
  process.exit(1);
}

// Distinct assertion sites (AST). A chain counts once, so relabelling
// `as unknown as T` into `as T` cannot move this number — only deleting an
// assertion can. See Operating Rule 8.
console.log("[4/6] Scanning AST assertion sites...");
const siteScan = scanAssertionSites(path.join(repoRoot, "src"), repoRoot);
const currentSites = { ...siteScan.summary };
const baselineSites = baseline.assertionSites;

if (!baselineSites) {
  console.error(
    "❌ Baseline is missing the required `assertionSites` section; aborting audit.",
  );
  process.exit(1);
}

console.log("[5/6] Scanning AST loose optionality (?: T | undefined)...");
const baselineLoose = baseline.looseOptionality;

if (!baselineLoose) {
  console.error(
    "❌ Baseline is missing the required `looseOptionality` section; aborting audit.",
  );
  process.exit(1);
}

const looseScan = scanLooseOptionality(
  path.join(repoRoot, "src"),
  repoRoot,
  baselineLoose.wireAllowlist ?? [],
);
const currentLoose = looseScan.summary;

console.log("[6/6] Scanning file-level disables...");
const fileDisableScan = scanFileLevelDisables(path.join(repoRoot, "src"), repoRoot);
const baselineFileDisables = baseline.fileLevelDisables;

if (!baselineFileDisables) {
  console.error(
    "❌ Baseline is missing the required `fileLevelDisables` section; aborting audit.",
  );
  process.exit(1);
}

clearInterval(heartbeat);
clearTimeout(timeoutTimer);

const comparison = compareLintDebt(trackedTotal, baseline.trackedTotal);
const declinedComparison = compareDeclinedDebt(declinedTotal, baselineDeclinedTotal);
const castComparison = compareCasts(currentCasts, baselineCasts);
const siteComparison = compareAssertionSites(currentSites, baselineSites);
const looseComparison = compareLooseOptionality(currentLoose, baselineLoose);
const suppressionComparison = compareSuppressions(liveSuppressions, baseline.suppressions);
const ignoredRules = new Set([...subBaselineRules]);
const ruleRegressions = findPerRuleRegressions(counts, baseline.rules, ignoredRules);

const currentPnc = counts["@typescript-eslint/prefer-nullish-coalescing"] ?? 0;
const pncBaseline = baseline.subBaselines?.preferNullishCoalescing?.total;
const subBaselineComparison =
  pncBaseline !== undefined
    ? compareSubBaseline(currentPnc, pncBaseline)
    : null;

fileDebts.sort((a, b) => b.trackedCount - a.trackedCount);

// Check if --top, --ranking, or --casts flag was requested
const topArgIdx = process.argv.findIndex((arg) => arg === "--top" || arg === "--ranking");
const showTop = topArgIdx !== -1 || process.argv.includes("--files");
let topN = 25;
const rawTopCandidate = topArgIdx !== -1 ? process.argv[topArgIdx + 1] : undefined;
if (rawTopCandidate && /^\d+$/.test(rawTopCandidate)) {
  topN = parseInt(rawTopCandidate, 10);
}

const showCasts = process.argv.includes("--casts") || process.argv.includes("--top-casts");
const castArgIdx = process.argv.findIndex((arg) => arg === "--top-casts");
let topCastsN = 25;
const rawCastCandidate = castArgIdx !== -1 ? process.argv[castArgIdx + 1] : undefined;
if (rawCastCandidate && /^\d+$/.test(rawCastCandidate)) {
  topCastsN = parseInt(rawCastCandidate, 10);
}

if (showTop) {
  console.log(`\n=== TOP ${Math.min(topN, fileDebts.length)} FILES BY TRACKED DEBT (${trackedTotal} total tracked) ===`);
  for (const item of fileDebts.slice(0, topN)) {
    const topRules = Object.entries(item.byRule)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([r, c]) => `${r.replace("@typescript-eslint/", "")}: ${c}`)
      .join(", ");
    console.log(`${item.trackedCount.toString().padStart(4)} warnings: ${item.filePath}`);
    console.log(`     (${topRules})`);
  }
  console.log("");
}

if (showCasts) {
  const prodCasts = castScan.files.filter((f) => !f.isTest);
  const testCasts = castScan.files.filter((f) => f.isTest);
  const prodTotal = prodCasts.reduce((s, f) => s + f.total, 0);
  const prodAsAny = prodCasts.reduce((s, f) => s + f.asAny, 0);
  const prodAsUnknownAs = prodCasts.reduce((s, f) => s + f.asUnknownAs, 0);
  const testTotal = testCasts.reduce((s, f) => s + f.total, 0);
  const testAsAny = testCasts.reduce((s, f) => s + f.asAny, 0);
  const testAsUnknownAs = testCasts.reduce((s, f) => s + f.asUnknownAs, 0);

  console.log(`\n=== TYPE CAST SURFACE: ${currentCasts.total} total (${currentCasts.asAny} as any, ${currentCasts.asUnknownAs} as unknown as) ===`);
  console.log(`  Production: ${prodTotal} (${prodAsAny} as any, ${prodAsUnknownAs} as unknown as) | Test: ${testTotal} (${testAsAny} as any, ${testAsUnknownAs} as unknown as)`);
  console.log(
    `\n=== ASSERTION SITES (AST): ${currentSites.total} distinct ` +
      `(${currentSites.asAny} as any, ${currentSites.chained} chained, ${currentSites.single} single) ===`,
  );
  console.log(
    `  Production: ${currentSites.production} | Test: ${currentSites.test}` +
      `  [monitored: ${currentSites.asConst} \`as const\`, ${currentSites.nonNull} non-null \`!\`]`,
  );
  console.log(`=== TOP ${Math.min(topCastsN, siteScan.files.length)} FILES BY ASSERTION SITES ===`);
  for (const item of siteScan.files.slice(0, topCastsN)) {
    const tag = item.isTest ? "[TEST] " : "       ";
    console.log(
      `${item.total.toString().padStart(4)} sites (${item.asAny.toString().padStart(2)} any, ` +
        `${item.chained.toString().padStart(2)} chained, ${item.single.toString().padStart(3)} single) ${tag}: ${item.filePath}`,
    );
  }
  console.log(`\n=== TOP ${Math.min(topCastsN, castScan.files.length)} FILES BY GATED CASTS ===`);
  for (const item of castScan.files.slice(0, topCastsN)) {
    const tag = item.isTest ? "[TEST] " : "       ";
    console.log(`${item.total.toString().padStart(4)} casts (${item.asAny.toString().padStart(2)} as any, ${item.asUnknownAs.toString().padStart(2)} as unknown as) ${tag}: ${item.filePath}`);
  }
  console.log("");
}

let hasError = false;

if (comparison.exceedsBaseline) {
  hasError = true;
  console.error(
    `❌ Lint debt increased by ${comparison.increasedBy}: ` +
      `${trackedTotal} exceeds the baseline of ${baseline.trackedTotal}.`,
  );
}

if (ruleRegressions.length > 0) {
  hasError = true;
  console.error(`❌ Per-rule non-regression check failed (${ruleRegressions.length} rule(s) regressed):`);
  for (const reg of ruleRegressions) {
    console.error(`  ${reg.rule}: ${reg.baselineCount} -> ${reg.currentCount} (+${reg.delta})`);
  }
}

if (subBaselineComparison?.exceedsBaseline) {
  hasError = true;
  console.error(
    `❌ prefer-nullish-coalescing sub-baseline exceeded by ${subBaselineComparison.increasedBy}: ` +
      `${currentPnc} exceeds sub-baseline of ${pncBaseline}.`,
  );
}

if (declinedComparison.exceedsBaseline) {
  hasError = true;
  console.error(
    `❌ Declined rules pool increased by ${declinedComparison.increasedBy}: ` +
      `${declinedTotal} exceeds baseline of ${baselineDeclinedTotal}.`,
  );
}

if (castComparison.exceedsBaseline) {
  hasError = true;
  if (castComparison.totalIncreasedBy > 0) {
    console.error(
      `❌ Type casts increased by ${castComparison.totalIncreasedBy}: ` +
        `${currentCasts.total} exceeds baseline of ${baselineCasts.total} ` +
        `(as any: ${currentCasts.asAny} vs ${baselineCasts.asAny}, as unknown as: ${currentCasts.asUnknownAs} vs ${baselineCasts.asUnknownAs}).`,
    );
  }
  if (castComparison.asAnyIncreasedBy > 0 && castComparison.totalIncreasedBy === 0) {
    console.error(
      `❌ \`as any\` casts increased by ${castComparison.asAnyIncreasedBy}: ` +
        `${currentCasts.asAny} exceeds baseline of ${baselineCasts.asAny} (total casts remained ${currentCasts.total}).`,
    );
  }
  if (castComparison.productionIncreasedBy > 0 && castComparison.totalIncreasedBy === 0) {
    console.error(
      `❌ Production type casts increased by ${castComparison.productionIncreasedBy}: ` +
        `${currentCasts.production} exceeds baseline of ${baselineCasts.production}.`,
    );
  }
}

if (siteComparison.exceedsBaseline) {
  hasError = true;
  if (siteComparison.totalIncreasedBy > 0) {
    console.error(
      `❌ Assertion sites increased by ${siteComparison.totalIncreasedBy}: ` +
        `${currentSites.total} exceeds baseline of ${baselineSites.total} ` +
        `(as any: ${currentSites.asAny} vs ${baselineSites.asAny}, chained: ${currentSites.chained} vs ${baselineSites.chained}, single: ${currentSites.single} vs ${baselineSites.single}).`,
    );
  }
  if (siteComparison.asAnyIncreasedBy > 0) {
    console.error(
      `❌ \`as any\` assertion sites increased by ${siteComparison.asAnyIncreasedBy}: ` +
        `${currentSites.asAny} exceeds baseline of ${baselineSites.asAny}.`,
    );
  }
  if (siteComparison.productionIncreasedBy > 0) {
    console.error(
      `❌ Production assertion sites increased by ${siteComparison.productionIncreasedBy}: ` +
        `${currentSites.production} exceeds baseline of ${baselineSites.production}.`,
    );
  }
  if (siteComparison.nonNullIncreasedBy > 0) {
    console.error(
      `❌ Non-null assertion sites increased by ${siteComparison.nonNullIncreasedBy}: ` +
        `${currentSites.nonNull} exceeds baseline of ${baselineSites.nonNull}.`,
    );
  }
  if (siteComparison.singleIncreasedBy > 0) {
    console.error(
      `❌ Single assertion sites increased by ${siteComparison.singleIncreasedBy}: ` +
        `${currentSites.single} exceeds baseline of ${baselineSites.single}.`,
    );
  }
}

if (looseComparison.exceedsBaseline) {
  hasError = true;
  if (looseComparison.totalIncreasedBy > 0) {
    console.error(
      `❌ Loose optionality (?: T | undefined) increased by ${looseComparison.totalIncreasedBy}: ` +
        `${currentLoose.total} exceeds baseline of ${baselineLoose.total}.`,
    );
  }
  if (looseComparison.domainIncreasedBy > 0) {
    console.error(
      `❌ Domain loose optionality increased by ${looseComparison.domainIncreasedBy}: ` +
        `${currentLoose.domain} exceeds baseline of ${baselineLoose.domain}.`,
    );
  }
  if (looseComparison.wireIncreasedBy > 0) {
    console.error(
      `❌ Wire loose optionality increased by ${looseComparison.wireIncreasedBy}: ` +
        `${currentLoose.wire} exceeds baseline of ${baselineLoose.wire}.`,
    );
  }
  if (looseComparison.productionIncreasedBy > 0 && looseComparison.totalIncreasedBy === 0) {
    console.error(
      `❌ Production loose optionality increased by ${looseComparison.productionIncreasedBy}: ` +
        `${currentLoose.production} exceeds baseline of ${baselineLoose.production}.`,
    );
  }
}

if (fileDisableScan.unauthorizedNoConsole.length > 0) {
  hasError = true;
  console.error(
    `❌ Unauthorized file-level no-console disable found in ${fileDisableScan.unauthorizedNoConsole.length} site(s):`,
  );
  for (const site of fileDisableScan.unauthorizedNoConsole) {
    console.error(`  ${site} (only allowed in designated logger sinks)`);
  }
}

if (fileDisableScan.total > baselineFileDisables.ceiling) {
  hasError = true;
  console.error(
    `❌ File-level disable count ${fileDisableScan.total} exceeds ceiling of ${baselineFileDisables.ceiling}.`,
  );
}

if (suppressionComparison.exceedsBaseline) {
  hasError = true;
  console.error(
    `❌ ESLint suppressions increased for ${suppressionComparison.regressions.length} rule(s):`,
  );
  for (const reg of suppressionComparison.regressions) {
    console.error(`  ${reg.rule}: ${reg.baselineCount} -> ${reg.currentCount} (+${reg.delta})`);
  }
}

const summaryFile = process.env.GITHUB_STEP_SUMMARY;
if (summaryFile) {
  const md = formatLintDebtStepSummary({
    tracked: trackedTotal,
    trackedBaseline: baseline.trackedTotal,
    declined: declinedTotal,
    declinedBaseline: baselineDeclinedTotal,
    casts: currentCasts.total,
    castsBaseline: baselineCasts.total,
    asAny: currentCasts.asAny,
    assertionSites: currentSites.total,
    assertionSitesBaseline: baselineSites.total,
    loose: currentLoose.total,
    looseBaseline: baselineLoose.total,
    fileDisables: fileDisableScan.total,
    fileDisablesCeiling: baselineFileDisables.ceiling,
    pnc: currentPnc,
    pncBaseline,
    workers: workerCount,
  });
  await appendFile(summaryFile, `${md}\n`, "utf8");
}

if (hasError) {
  process.exit(1);
}

const shouldRatchet = process.argv.includes("--ratchet") || process.env.LINT_DEBT_AUTO_RATCHET === "1";

const pncDecreased = pncBaseline !== undefined && currentPnc < pncBaseline;
const singleSitesDecreased = currentSites.single < baselineSites.single;
const looseDecreased =
  currentLoose.total < baselineLoose.total ||
  currentLoose.domain < baselineLoose.domain ||
  currentLoose.wire < baselineLoose.wire ||
  currentLoose.production < baselineLoose.production;
const fileDisablesDecreased = fileDisableScan.total < baselineFileDisables.ceiling;
const suppressionsDecreased = Object.entries(baseline.suppressions).some(
  ([rule, prevCount]) => (liveSuppressions[rule] ?? 0) < prevCount,
);

const anyDecreased =
  trackedTotal < baseline.trackedTotal ||
  currentCasts.total < baselineCasts.total ||
  currentCasts.asAny < baselineCasts.asAny ||
  (baselineCasts.production !== undefined && (currentCasts.production ?? 0) < baselineCasts.production) ||
  currentSites.total < baselineSites.total ||
  currentSites.asAny < baselineSites.asAny ||
  singleSitesDecreased ||
  currentSites.production < baselineSites.production ||
  (baselineSites.nonNull !== undefined && currentSites.nonNull < baselineSites.nonNull) ||
  declinedTotal < baselineDeclinedTotal ||
  pncDecreased ||
  looseDecreased ||
  fileDisablesDecreased ||
  suppressionsDecreased;

if (anyDecreased) {
  if (baselineSites.nonNull !== undefined && currentSites.nonNull < baselineSites.nonNull) {
    const nonNullDecreasedBy = baselineSites.nonNull - currentSites.nonNull;
    console.log(
      `🎉 Non-null assertions decreased by ${nonNullDecreasedBy}: ${currentSites.nonNull} (down from ${baselineSites.nonNull}).`,
    );
  }
  if (singleSitesDecreased) {
    console.log(
      `🎉 Single assertion sites decreased by ${baselineSites.single - currentSites.single}: ` +
        `${currentSites.single} (down from ${baselineSites.single}).`,
    );
  }
  if (trackedTotal < baseline.trackedTotal) {
    const decreasedBy = baseline.trackedTotal - trackedTotal;
    console.log(
      `🎉 Lint debt decreased by ${decreasedBy}: ${trackedTotal} (down from ${baseline.trackedTotal}).`,
    );
  }
  if (pncDecreased && pncBaseline !== undefined) {
    const decreasedBy = pncBaseline - currentPnc;
    console.log(
      `🎉 prefer-nullish-coalescing sub-baseline decreased by ${decreasedBy}: ${currentPnc} (down from ${pncBaseline}).`,
    );
  }
  if (currentCasts.total < baselineCasts.total || currentCasts.asAny < baselineCasts.asAny) {
    const castsDecreasedBy = baselineCasts.total - currentCasts.total;
    console.log(
      `🎉 Type casts decreased: ${currentCasts.total} (down ${castsDecreasedBy >= 0 ? castsDecreasedBy : 0} from ${baselineCasts.total}; as any: ${currentCasts.asAny} vs baseline ${baselineCasts.asAny}, as unknown as: ${currentCasts.asUnknownAs} vs baseline ${baselineCasts.asUnknownAs}).`,
    );
  }
  if (currentSites.total < baselineSites.total) {
    console.log(
      `🎉 Assertion sites decreased by ${baselineSites.total - currentSites.total}: ` +
        `${currentSites.total} (down from ${baselineSites.total}).`,
    );
  } else if (
    currentSites.chained < baselineSites.chained &&
    currentSites.total === baselineSites.total
  ) {
    console.log(
      `ℹ️  ${baselineSites.chained - currentSites.chained} chained assertion(s) became single ` +
        `assertions but the site total held at ${currentSites.total}: that is relabelling, not remediation (Rule 8).`,
    );
  }
  if (looseDecreased) {
    console.log(
      `🎉 Loose optionality decreased: ${currentLoose.total} (${currentLoose.domain} domain, ${currentLoose.wire} wire; down from baseline ${baselineLoose.total}: ${baselineLoose.domain} domain, ${baselineLoose.wire} wire).`,
    );
  }
  if (fileDisablesDecreased) {
    console.log(
      `🎉 File-level disables decreased: ${fileDisableScan.total} (down from ceiling ${baselineFileDisables.ceiling}).`,
    );
  }
  if (suppressionsDecreased) {
    console.log(`🎉 ESLint suppressions decreased on audited rules.`);
  }
  if (declinedTotal < baselineDeclinedTotal) {
    const declinedDecreasedBy = baselineDeclinedTotal - declinedTotal;
    console.log(
      `🎉 Declined rules pool decreased by ${declinedDecreasedBy}: ${declinedTotal} (down from ${baselineDeclinedTotal}).`,
    );
  }
}

if (shouldRatchet && anyDecreased) {
  const updatedBaseline = {
    ...baseline,
    trackedTotal,
    casts: {
      total: Math.min(currentCasts.total, baselineCasts.total),
      asAny: Math.min(currentCasts.asAny, baselineCasts.asAny),
      asUnknownAs: Math.min(currentCasts.asUnknownAs, baselineCasts.asUnknownAs),
      production: Math.min(currentCasts.production ?? 0, baselineCasts.production ?? (currentCasts.production ?? 0)),
      test: Math.min(currentCasts.test ?? 0, baselineCasts.test ?? (currentCasts.test ?? 0)),
    },
    assertionSites: {
      total: Math.min(currentSites.total, baselineSites.total),
      asAny: Math.min(currentSites.asAny, baselineSites.asAny),
      chained: Math.min(currentSites.chained, baselineSites.chained),
      single: Math.min(currentSites.single, baselineSites.single),
      production: Math.min(currentSites.production, baselineSites.production),
      test: Math.min(currentSites.test, baselineSites.test),
      asConst: Math.min(currentSites.asConst, baselineSites.asConst),
      nonNull: Math.min(currentSites.nonNull, baselineSites.nonNull ?? currentSites.nonNull),
    },
    looseOptionality: {
      total: Math.min(currentLoose.total, baselineLoose.total),
      domain: Math.min(currentLoose.domain, baselineLoose.domain),
      wire: Math.min(currentLoose.wire, baselineLoose.wire),
      production: Math.min(currentLoose.production, baselineLoose.production),
      test: Math.min(currentLoose.test, baselineLoose.test),
      ...(baselineLoose.wireAllowlist ? { wireAllowlist: baselineLoose.wireAllowlist } : {}),
    },
    fileLevelDisables: {
      ceiling: Math.min(fileDisableScan.total, baselineFileDisables.ceiling),
    },
    suppressions: Object.fromEntries(
      Object.entries(baseline.suppressions).map(([rule, prevCount]) => [
        rule,
        Math.min(liveSuppressions[rule] ?? prevCount, prevCount),
      ]),
    ),
    ...(baseline.subBaselines?.preferNullishCoalescing && pncBaseline !== undefined
      ? {
          subBaselines: {
            ...baseline.subBaselines,
            preferNullishCoalescing: {
              ...baseline.subBaselines.preferNullishCoalescing,
              total: Math.min(currentPnc, pncBaseline),
            },
          },
        }
      : {}),
    // The declined pool ratchets like every other counter. It used to carry
    // `total` and every per-rule count forward UNCHANGED while the log line
    // below printed the live `declinedTotal` — so `--ratchet` reported a
    // ratchet it never performed, and the only way the pool ever moved was a
    // hand edit. That is how it drifted 14 above its own live value.
    declined: {
      total: Math.min(declinedTotal, baselineDeclinedTotal),
      rules: Object.fromEntries(
        Object.entries(baseline.declined.rules).map(([rule, prevCount]) => [
          rule,
          Math.min(counts[rule] ?? prevCount, prevCount),
        ]),
      ),
      ...(baseline.declined.note ? { note: baseline.declined.note } : {}),
    },
    rules: Object.fromEntries(
      Object.entries(baseline.rules).map(([rule, info]) => [
        rule,
        {
          ...info,
          count: declinedRules.has(rule)
            ? info.count
            : Math.min(counts[rule] ?? info.count, info.count),
        },
      ]),
    ),
  };
  await writeFile(baselinePath, JSON.stringify(updatedBaseline, null, 2) + "\n", "utf8");
  const pncLog = updatedBaseline.subBaselines?.preferNullishCoalescing
    ? `, prefer-nullish-coalescing: ${updatedBaseline.subBaselines.preferNullishCoalescing.total}`
    : "";
  // Reports the values actually WRITTEN, not the live measurements — the two
  // diverge wherever a Math.min keeps the old floor.
  console.log(`🔒 Baseline auto-ratcheted down: tracked ${trackedTotal}, declined ${updatedBaseline.declined.total}, casts ${updatedBaseline.casts.total} (as any: ${updatedBaseline.casts.asAny}, prod: ${updatedBaseline.casts.production}, test: ${updatedBaseline.casts.test}), assertion sites ${updatedBaseline.assertionSites.total} (as any: ${updatedBaseline.assertionSites.asAny}, prod: ${updatedBaseline.assertionSites.production}), loose: ${updatedBaseline.looseOptionality.total} (${updatedBaseline.looseOptionality.domain} domain, ${updatedBaseline.looseOptionality.wire} wire), fileDisables: ${updatedBaseline.fileLevelDisables.ceiling}${pncLog}.`);
} else if (anyDecreased) {
  console.log("ℹ️ Improvements detected. Run `bun run lint:debt:ratchet` to lock them into the baseline.");
} else {
  console.log("✅ All lint debt, type cast, assertion site, and loose optionality gates passed.");
}
