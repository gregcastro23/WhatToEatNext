/**
 * Generates sanitized build/seal provenance manifest at `public/deployment-manifest.json`.
 * Runs during `predev` / `prebuild` (ignored in git so working trees remain clean).
 *
 * @file scripts/generateDeploymentManifest.ts
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDeploymentManifest } from "../src/lib/admin/deploymentManifestBuilder";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

function readTextSafe(relPath: string): string {
  try {
    return fs.readFileSync(path.join(repoRoot, relPath), "utf8");
  } catch {
    return "";
  }
}

function readJsonSafe(relPath: string): unknown {
  try {
    const raw = fs.readFileSync(path.join(repoRoot, relPath), "utf8");
    const parsed: unknown = JSON.parse(raw);
    return parsed;
  } catch {
    return null;
  }
}

function gitValue(args: string[]): string | null {
  try {
    const out = execFileSync("git", args, {
      cwd: repoRoot,
      encoding: "utf8",
      timeout: 3000,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return out.length > 0 ? out : null;
  } catch {
    return null;
  }
}

function main(): void {
  const commitSha =
    process.env.VERCEL_GIT_COMMIT_SHA ??
    gitValue(["rev-parse", "HEAD"]) ??
    "unknown";
  const branch =
    process.env.VERCEL_GIT_COMMIT_REF ??
    gitValue(["rev-parse", "--abbrev-ref", "HEAD"]) ??
    "unknown";
  const environment =
    process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development";

  const manifest = buildDeploymentManifest({
    repoName: "WhatToEatNext",
    environment,
    commitSha,
    branch,
    agentsMdText: readTextSafe("AGENTS.md"),
    crucibleBaselineJson: readJsonSafe(".alchm/baselines/crucible-baseline.json"),
    lintDebtBaselineJson: readJsonSafe(".lint-debt-baseline.json"),
    nextSessionPromptText: readTextSafe("NEXT_SESSION_PROMPT.md"),
  });

  const outDir = path.join(repoRoot, "public");
  const outPath = path.join(outDir, "deployment-manifest.json");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(
    `✅ Generated public/deployment-manifest.json (${manifest.commitSha.slice(0, 7)} · ${manifest.environment} · scrubbed=${manifest.scrubbedSecretsCount})`,
  );
}

main();
