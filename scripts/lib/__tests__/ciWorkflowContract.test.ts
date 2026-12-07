/**
 * @jest-environment node
 *
 * CI splits `verify:static` and the jest suite into parallel jobs. These checks
 * hold the invariants that split can silently break: the check names the
 * master ruleset requires, the gate list matching package.json, aggregator jobs
 * failing whenever a leg does not succeed, and `next build` not running under
 * `NODE_ENV=test`.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../../..");
const read = (file: string): string => readFileSync(path.join(root, file), "utf8");

/** Contexts required by ruleset "master: proven before merge" (id 20950461). */
const REQUIRED = [
  "checks (Verify, bun run verify:static)",
  "checks (Build, bun run build)",
  "checks (Test, bun run test --passWithNoTests)",
  "rust",
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function packageScript(name: string): string {
  const pkg: unknown = JSON.parse(read("package.json"));
  const script = isRecord(pkg) && isRecord(pkg.scripts) ? pkg.scripts[name] : undefined;
  if (typeof script !== "string") throw new Error(`package.json has no "${name}" script`);
  return script;
}

/** Each job's id and the text of its block, read from the `jobs:` section. */
function jobBlocks(workflow: string): Map<string, string> {
  const body = workflow.slice(workflow.indexOf("\njobs:\n"));
  const heads = [...body.matchAll(/^ {2}([A-Za-z0-9_-]+):\s*$/gm)];
  return new Map(
    heads.map((head, index) => [head[1] ?? "", body.slice(head.index, heads[index + 1]?.index)]),
  );
}

const ciWorkflow = read(".github/workflows/ci.yml");
const jobs = jobBlocks(ciWorkflow);
const jobName = (id: string, blockText: string): string =>
  /^ {4}name: (.+)$/m.exec(blockText)?.[1]?.trim() ?? id;
const names = [...jobs].map(([id, blockText]) => jobName(id, blockText));

function block(id: string): string {
  const text = jobs.get(id);
  if (text === undefined) throw new Error(`ci.yml has no "${id}" job`);
  return text;
}

describe("CI workflow contract", () => {
  it("reports every check the master ruleset requires", () => {
    expect(names).toEqual(expect.arrayContaining(REQUIRED));
  });

  // /admin/code-health infers "tsc reported no errors" from the first job whose
  // name holds "Verify", so only the job that waits for every leg may use it.
  it("names exactly one job with Verify", () => {
    expect(names.filter((name) => name.includes("Verify"))).toEqual([REQUIRED[0]]);
  });

  it("fails the required verify-gate unless verify-core and verify-lint-debt both succeeded", () => {
    const text = block("verify-gate");
    expect(text).toContain("needs: [verify-core, verify-lint-debt]\n");
    // Without !cancelled(), a failed leg skips the gate, and skipped passes.
    expect(text).toContain("if: ${{ !cancelled() }}");
    expect(text).toContain("needs.verify-core.result");
    expect(text).toContain("needs.verify-lint-debt.result");
  });

  it("fails the required test-gate unless every test-shards leg succeeded", () => {
    const text = block("test-gate");
    expect(text).toContain("needs: [test-shards]\n");
    expect(text).toContain("if: ${{ !cancelled() }}");
    expect(text).toContain("needs.test-shards.result");
  });

  it("runs every verify:static leg defined in package.json", () => {
    expect(packageScript("verify:static")).toBe("bun run verify:static:core && bun run lint:debt");
    expect(packageScript("verify:static:core")).not.toBe("");
    expect(block("verify-core")).toContain("run: bun run verify:static:core");
    expect(block("verify-lint-debt")).toContain("run: bun run lint:debt");
  });

  it("runs every shard of the test suite", () => {
    const text = block("test-shards");
    const shards = [...text.matchAll(/"(\d+)\/(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(shards.length).toBeGreaterThanOrEqual(2);
    expect(shards.every(([, total]) => total === shards.length)).toBe(true);
    expect(shards.map(([index]) => index)).toEqual(
      Array.from({ length: shards.length }, (_, index) => index + 1),
    );
    expect(text).toContain("--shard=${{ matrix.shard }}");
  });

  it("does not force NODE_ENV=test across ci.yml builds", () => {
    const nonCommentLines = ciWorkflow
      .split("\n")
      .filter((line) => !/^\s*#/.test(line))
      .join("\n");
    expect(nonCommentLines).not.toMatch(/\bNODE_ENV:\s*test\b/);
    expect(nonCommentLines).not.toContain("NODE_ENV=test");
  });
});
