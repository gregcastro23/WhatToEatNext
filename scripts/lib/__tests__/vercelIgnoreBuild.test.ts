/**
 * @jest-environment node
 *
 * scripts/vercel-ignore-build-step.cjs decides whether Vercel builds a commit:
 * exit 0 skips, exit 1 builds. Run here against real temporary repositories.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(__dirname, "../../..");
const step = path.join(root, "scripts/vercel-ignore-build-step.cjs");
const SKIP = 0;
const BUILD = 1;

/** The environment without git or Vercel variables a hook or CI may have set. */
function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith("GIT_") || key.startsWith("VERCEL_") || key === "FORCE_PREVIEW_BUILD") delete env[key];
  }
  return env;
}

function git(dir: string, ...args: string[]): string {
  const identity = ["-c", "user.name=t", "-c", "user.email=t@example.test"];
  const quiet = ["-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null"];
  return execFileSync("git", ["-C", dir, ...identity, ...quiet, ...args], { encoding: "utf8", env: cleanEnv() }).trim();
}

function commit(dir: string, file: string): string {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), `${file}\n`, { flag: "a" });
  git(dir, "add", "--", file);
  git(dir, "commit", "-qm", `change ${file}`);
  return git(dir, "rev-parse", "HEAD");
}

function decide(dir: string, env: Record<string, string>): number | null {
  return spawnSync(process.execPath, [step], { cwd: dir, env: { ...cleanEnv(), ...env } }).status;
}

describe("Vercel ignored build step", () => {
  let dir = "";
  let deployed = "";

  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), "vercel-ignore-"));
    git(dir, "init", "-q");
    deployed = commit(dir, "src/app/page.tsx");
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  const production = (previous: string): number | null =>
    decide(dir, { VERCEL_ENV: "production", VERCEL_GIT_PREVIOUS_SHA: previous });

  it.each([
    "NEXT_SESSION_PROMPT.md",
    "docs/research/note.md",
    "scripts/backfill.ts",
    "src/lib/__tests__/thing.test.ts",
  ])("skips a production build when only %s changed", (file) => {
    commit(dir, file);
    expect(production(deployed)).toBe(SKIP);
  });

  it.each([
    "src/app/page.tsx",
    "public/data/sauce-catalogue.json",
    "database/init/109-example.sql",
    "backend/alchm_kitchen/data/json/sauces.json",
    ".lint-debt-baseline.json",
    "bun.lock",
  ])("builds when %s changed", (file) => {
    commit(dir, file);
    expect(production(deployed)).toBe(BUILD);
  });

  it("builds a redeploy of the commit that is already live", () => {
    expect(production(deployed)).toBe(BUILD);
    expect(decide(dir, { VERCEL_ENV: "production", VERCEL_GIT_PREVIOUS_SHA: deployed, VERCEL_GIT_COMMIT_SHA: deployed })).toBe(BUILD);
  });

  it("builds when a runtime file is renamed into a test folder", () => {
    mkdirSync(path.join(dir, "src/app/__tests__"), { recursive: true });
    git(dir, "mv", "src/app/page.tsx", "src/app/__tests__/page.tsx");
    git(dir, "commit", "-qm", "move page into tests");
    expect(production(deployed)).toBe(BUILD);
  });

  it("builds for an undeployed source change under a later docs commit", () => {
    commit(dir, "src/lib/feature.ts");
    commit(dir, "README.md");
    expect(production(deployed)).toBe(BUILD);
  });

  // Falling back to HEAD^ here would skip whatever merged before the last commit.
  it.each([
    ["missing", ""],
    ["not in this clone", "1".repeat(40)],
    ["not a commit id", "HEAD; exit 0"],
  ])("builds when the previous deployment SHA is %s", (_label, previous) => {
    commit(dir, "README.md");
    expect(production(previous)).toBe(BUILD);
  });

  it("still skips previews unless one is asked for", () => {
    commit(dir, "src/lib/feature.ts");
    expect(decide(dir, { VERCEL_ENV: "preview", VERCEL_GIT_PREVIOUS_SHA: deployed })).toBe(SKIP);
  });

  // Vercel deletes ignored files before this step runs: listing .git made every
  // production build fall through to "build".
  it("is not blinded by .vercelignore", () => {
    const rules = readFileSync(path.join(root, ".vercelignore"), "utf8").split("\n");
    expect(rules.map((rule) => rule.trim()).filter((rule) => /^\/?\.git\/?$/.test(rule))).toEqual([]);
  });
});
