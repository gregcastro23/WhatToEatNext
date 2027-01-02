/**
 * Admin Deployment State Bridge
 * GET /api/admin/deployment-state[?liveCheck=1]
 *
 * Combines static repo provenance (`buildDeploymentManifest`) with optional
 * local dev-only Crucible/git diagnostics (`git status`, latest `.alchm/runs/*`
 * verdict, verify receipt, and optional on-demand `alchm check --agent`).
 *
 * @requires Authentication - Admin role required
 * @file src/app/api/admin/deployment-state/route.ts
 */

import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse, type NextRequest } from "next/server";
import { buildDeploymentManifest } from "@/lib/admin/deploymentManifestBuilder";
import {
  parseCrucibleRunSummary,
  type CrucibleRunSummary,
  type DeploymentBridgeState,
  type DeploymentManifest,
} from "@/lib/api/parsers/deploymentStateParser";
import { isPlainObject, readString } from "@/lib/api/parsers/wirePrimitives";
import { validateAdminRequest } from "@/lib/auth/validateRequest";
import { sanitizeSecretsText } from "@/lib/security/sanitizeSecretsText";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

async function readTextSafe(fullPath: string): Promise<string> {
  try {
    return await fs.readFile(fullPath, "utf8");
  } catch {
    return "";
  }
}

async function readJsonSafe(fullPath: string): Promise<unknown> {
  try {
    const raw = await fs.readFile(fullPath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return parsed;
  } catch {
    return null;
  }
}

async function runCmd(
  command: string,
  args: string[],
  timeoutMs: number,
): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  const home = process.env.HOME ?? "";
  const extraPath = `${home}/.bun/bin:/opt/homebrew/bin:/usr/local/bin`;
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${extraPath}:${process.env.PATH ?? ""}`,
  };
  try {
    const result = await execFileAsync(command, args, {
      cwd: process.cwd(),
      timeout: timeoutMs,
      maxBuffer: 256 * 1024,
      env,
    });
    return { ok: true, stdout: result.stdout.trim(), stderr: result.stderr.trim() };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, stdout: "", stderr: message };
  }
}

function scrubRunSummary(summary: CrucibleRunSummary): CrucibleRunSummary {
  return {
    ...summary,
    executionStatus: sanitizeSecretsText(summary.executionStatus, 80).text,
    blockingFindings: summary.blockingFindings
      .slice(0, 6)
      .map((item): string => sanitizeSecretsText(item, 240).text),
    nonBlockingNotes: summary.nonBlockingNotes
      .slice(0, 4)
      .map((item): string => sanitizeSecretsText(item, 240).text),
  };
}

async function readLatestCrucibleRun(repoRoot: string): Promise<CrucibleRunSummary | null> {
  const runsDir = path.join(repoRoot, ".alchm", "runs");
  try {
    const entries = await fs.readdir(runsDir, { withFileTypes: true });
    const dirs = entries
      .filter((entry): boolean => entry.isDirectory())
      .map((entry): string => entry.name)
      .sort()
      .reverse();
    for (const dir of dirs) {
      const parsed = await readJsonSafe(path.join(runsDir, dir, "verdict.json"));
      const summary = parseCrucibleRunSummary(parsed);
      if (summary) return scrubRunSummary(summary);
    }
    return null;
  } catch {
    return null;
  }
}

async function readVerifyReceiptPassed(repoRoot: string): Promise<boolean | null> {
  const raw = await readJsonSafe(
    path.join(repoRoot, ".alchm", "cache", "verify-receipt.json"),
  );
  if (!isPlainObject(raw)) return null;
  if (typeof raw.passed === "boolean") return raw.passed;
  const status = readString(raw.status);
  if (status === "PASS") return true;
  if (status === "FAIL") return false;
  return null;
}

async function buildCurrentManifest(
  repoRoot: string,
  headSha: string | null,
  branch: string | null,
): Promise<DeploymentManifest> {
  const [agentsMdText, crucibleBaselineJson, lintDebtBaselineJson, nextSessionPromptText] =
    await Promise.all([
      readTextSafe(path.join(repoRoot, "AGENTS.md")),
      readJsonSafe(path.join(repoRoot, ".alchm", "baselines", "crucible-baseline.json")),
      readJsonSafe(path.join(repoRoot, ".lint-debt-baseline.json")),
      readTextSafe(path.join(repoRoot, "NEXT_SESSION_PROMPT.md")),
    ]);
  return buildDeploymentManifest({
    repoName: "WhatToEatNext",
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    commitSha: headSha ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "unknown",
    branch: branch ?? process.env.VERCEL_GIT_COMMIT_REF ?? "unknown",
    agentsMdText,
    crucibleBaselineJson,
    lintDebtBaselineJson,
    nextSessionPromptText,
  });
}

async function buildDevBridgeState(
  repoRoot: string,
  runLiveCheck: boolean,
): Promise<DeploymentBridgeState> {
  const [statusRes, shaRes, branchRes, latestRun, receiptPassed] = await Promise.all([
    runCmd("git", ["status", "--porcelain"], 3000),
    runCmd("git", ["rev-parse", "HEAD"], 3000),
    runCmd("git", ["rev-parse", "--abbrev-ref", "HEAD"], 3000),
    readLatestCrucibleRun(repoRoot),
    readVerifyReceiptPassed(repoRoot),
  ]);
  const dirtyLines = statusRes.ok
    ? statusRes.stdout.split("\n").map((l): string => l.trim()).filter((l): boolean => l.length > 0)
    : [];
  const headSha = shaRes.ok && shaRes.stdout.length > 0 ? shaRes.stdout : null;
  const branch = branchRes.ok && branchRes.stdout.length > 0 ? branchRes.stdout : null;
  const manifest = await buildCurrentManifest(repoRoot, headSha, branch);
  let liveCheckSummary: string | null = null;
  let verifyReceiptPassed = receiptPassed;
  if (runLiveCheck) {
    const checkRes = await runCmd("alchm", ["check", "--agent"], 12_000);
    const rawLine =
      checkRes.stdout.length > 0
        ? checkRes.stdout
        : checkRes.stderr.length > 0
          ? checkRes.stderr
          : checkRes.ok
            ? "PASS"
            : "FAIL";
    liveCheckSummary = sanitizeSecretsText(rawLine.split("\n")[0] ?? rawLine, 260).text;
    verifyReceiptPassed = checkRes.ok;
  }
  return {
    available: true,
    mode: "development",
    generatedAt: new Date().toISOString(),
    dirtyFilesCount: dirtyLines.length,
    dirtyFilesSample: dirtyLines.slice(0, 8),
    headSha,
    branch,
    sealDrift: dirtyLines.length > 0 || verifyReceiptPassed === false,
    verifyReceiptPassed,
    liveCheckSummary,
    latestRun,
    manifest,
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const authResult = await validateAdminRequest(request);
  if ("error" in authResult) return authResult.error;

  const repoRoot = process.cwd();
  if (process.env.NODE_ENV === "development") {
    const runLiveCheck = request.nextUrl.searchParams.get("liveCheck") === "1";
    const devState = await buildDevBridgeState(repoRoot, runLiveCheck);
    return NextResponse.json(devState);
  }

  const headSha = process.env.VERCEL_GIT_COMMIT_SHA ?? null;
  const branch = process.env.VERCEL_GIT_COMMIT_REF ?? null;
  const manifest = await buildCurrentManifest(repoRoot, headSha, branch);
  const deployedState: DeploymentBridgeState = {
    available: true,
    mode: "deployed",
    generatedAt: new Date().toISOString(),
    dirtyFilesCount: 0,
    dirtyFilesSample: [],
    headSha,
    branch,
    sealDrift: false,
    verifyReceiptPassed: null,
    liveCheckSummary: null,
    latestRun: null,
    manifest,
  };
  return NextResponse.json(deployedState);
}
