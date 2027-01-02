/**
 * @file src/lib/__tests__/deploymentTelemetryAndComposer.test.ts
 */

import { composeAdminSessionPrompt } from "../adminPromptComposer";
import type { DeploymentManifest } from "../api/parsers/deploymentStateParser";
import { runDeploymentProbes } from "../deploymentProbes";
import {
  clearTelemetryEvents,
  getTelemetryEvents,
  recordTelemetryEvent,
} from "../deploymentTelemetry";

function makeManifest(extraDeliverables: string[] = []): DeploymentManifest {
  return {
    schemaVersion: 1,
    repoName: "WhatToEatNext",
    environment: "production",
    commitSha: "d8be6d30eb3700d90ce71614b886e726a3afdde3",
    branch: "master",
    builtAt: "2027-01-01T10:00:00.000Z",
    crucibleVersion: "1.1.0",
    sealHash: "bb200ba7995615de86b586ca915a341a200896c589855e8d33e0fd002ff9d287",
    healthScore: 89,
    warningCount: 0,
    trackedLintDebt: 361,
    scrubbedSecretsCount: 0,
    roadmap: {
      handoffVersion: "5.68.0",
      activeObjective: {
        id: "fbd_3d_aspect_filaments",
        priority: "P2",
        title: "Add 3D Aspect Filaments",
        deliverables: [
          "Extend src/lib/planetaryEcosystemScene.ts with aspect lines.",
          "Preserve 0 pill overlaps across all 60 views.",
          ...extraDeliverables,
        ],
        isOperatorAction: false,
      },
      queuedObjectives: [
        {
          id: "home_bundle_headroom",
          priority: "P2",
          title: "Widen Home Route Bundle Headroom",
          deliverables: ["Audit shared root layout chunks."],
          isOperatorAction: false,
        },
      ],
      invariants: [
        "static_ratchets: Never hand-edit crucible-baseline.json.",
        "no_credential_forgery: Never read JWT_SECRET or forge cookies.",
      ],
      keyTouchpoints: ["src/lib/planetaryEcosystemScene.ts"],
      verificationCommands: ["alchm check --agent", "bun run verify:static"],
    },
  };
}

function assertXmlTagsBalanced(xml: string): void {
  const opens = (xml.match(/<alchm_admin_session_prompt\b/g) ?? []).length;
  const closes = (xml.match(/<\/alchm_admin_session_prompt>/g) ?? []).length;
  expect(opens).toBe(1);
  expect(closes).toBe(1);
  for (const tag of [
    "deployment_identity",
    "urgent_issues",
    "suspected_touchpoints",
    "session_mission",
  ]) {
    const hasOpen = new RegExp(`<${tag}\\b`).test(xml);
    const hasClose = new RegExp(`</${tag}>`).test(xml);
    expect(hasOpen).toBe(hasClose);
  }
}

describe("deployment telemetry & admin prompt composer", (): void => {
  const realFetch = globalThis.fetch;

  beforeEach((): void => {
    clearTelemetryEvents();
  });

  afterEach((): void => {
    globalThis.fetch = realFetch;
  });

  it("triages P0 runtime error + failed fetch into INCIDENT_REPAIR with inferred touchpoints", (): void => {
    recordTelemetryEvent({
      kind: "error_boundary",
      signature: "boundary:verdict",
      headline: "TypeError: Cannot read properties of undefined (reading 'verdict')",
      detail: "Crash inside admin panel",
      stack: "at AdminPanel (src/components/admin/AdminSessionPromptPanel.tsx:42:10)",
    });
    recordTelemetryEvent({
      kind: "fetch_failure",
      signature: "fetch:POST:/api/experiments:500",
      headline: "POST /api/experiments -> HTTP 500",
      detail: "Database timeout",
      method: "POST",
      route: "/api/experiments",
      status: 500,
      latencyMs: 312,
    });

    const composed = composeAdminSessionPrompt({
      events: getTelemetryEvents(),
      manifest: makeManifest(),
      origin: "https://alchm.kitchen",
      generatedAt: "2027-01-01T14:00:00.000Z",
    });

    expect(composed.severity).toBe("P0");
    expect(composed.mode).toBe("INCIDENT_REPAIR");
    expect(composed.includedIssuesCount).toBe(2);
    expect(composed.xmlPrompt).toContain("src/components/admin/AdminSessionPromptPanel.tsx");
    expect(composed.xmlPrompt).toContain("src/services/vesselExperimentStore.ts");
    assertXmlTagsBalanced(composed.xmlPrompt);
  });

  it("falls back to NEXT_TRACK_BUILD when /api/health returns healthy with hardcoded memory cache", async (): Promise<void> => {
    const manifest = makeManifest();
    globalThis.fetch = jest.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.includes("/deployment-manifest.json")) {
        return new Response(JSON.stringify(manifest), { status: 200 });
      }
      if (url.includes("/api/health")) {
        return new Response(
          JSON.stringify({
            status: "healthy",
            databaseLatencyMs: 28,
            services: { database: "healthy", cache: "memory" },
          }),
          { status: 200 },
        );
      }
      if (url.includes("/api/admin/code-health")) {
        return new Response(
          JSON.stringify({
            deploy: { sha: "d8be6d30", env: "production" },
            ci: { runs: [{ status: "completed", conclusion: "success", sha: "d8be6d30" }] },
          }),
          { status: 200 },
        );
      }
      return new Response("not found", { status: 404 });
    });

    const report = await runDeploymentProbes();
    expect(report.probeErrorCount).toBe(0);
    expect(getTelemetryEvents()).toHaveLength(0);

    const composed = composeAdminSessionPrompt({
      events: getTelemetryEvents(),
      manifest: report.manifest,
      origin: "https://alchm.kitchen",
      generatedAt: "2027-01-01T14:00:00.000Z",
    });

    expect(composed.severity).toBe("P3");
    expect(composed.mode).toBe("NEXT_TRACK_BUILD");
    expect(composed.xmlPrompt).toContain("Add 3D Aspect Filaments");
    expect(composed.cliBriefCommand).toBe("alchm brief --task fbd_3d_aspect_filaments");
    assertXmlTagsBalanced(composed.xmlPrompt);
  });

  it("scrubs secrets across stacks, fetch routes/details, and operator notes", (): void => {
    recordTelemetryEvent({
      kind: "fetch_failure",
      signature: "fetch:GET:/api/secret:401",
      headline: "GET /api/secret?token=topsecretvalue -> HTTP 401",
      detail: "Authorization: Bearer my_bearer_secret_value",
      stack: "Error: key apikey_1234567890abcdef1234 at src/app/api/secret/route.ts:12:4",
      route: "/api/secret?token=topsecretvalue",
      status: 401,
    });

    const composed = composeAdminSessionPrompt({
      events: getTelemetryEvents(),
      manifest: makeManifest(),
      operatorNote: "Tried with sk-ant-api03-verysecretkey123 and <script>tag</script>",
      generatedAt: "2027-01-01T14:00:00.000Z",
    });

    expect(composed.mode).toBe("REGRESSION_FIX");
    expect(composed.scrubbedSecretsCount).toBeGreaterThanOrEqual(4);
    expect(composed.xmlPrompt).not.toContain("topsecretvalue");
    expect(composed.xmlPrompt).not.toContain("my_bearer_secret_value");
    expect(composed.xmlPrompt).not.toContain("apikey_1234567890abcdef1234");
    expect(composed.xmlPrompt).not.toContain("sk-ant-api03-verysecretkey123");
    expect(composed.xmlPrompt).toContain("&lt;script&gt;tag&lt;/script&gt;");
    assertXmlTagsBalanced(composed.xmlPrompt);
  });

  it("truncates safely within compact and full budgets without leaving unclosed XML tags", (): void => {
    for (let i = 0; i < 15; i += 1) {
      recordTelemetryEvent({
        kind: "runtime_error",
        signature: `runtime:overflow:${i}`,
        headline: `Overflow runtime failure #${i}: ${"x".repeat(160)}`,
        detail: `Detailed trace payload ${"d".repeat(280)}`,
        stack: Array.from({ length: 8 }, (_v, idx): string =>
          `at fn${idx} (src/components/Module${i}.tsx:${idx}:1)`,
        ).join("\n"),
      });
    }

    const hugeManifest = makeManifest(
      Array.from({ length: 4 }, (_v, idx): string => `Deliverable ${idx}: ${"w".repeat(180)}`),
    );

    const compact = composeAdminSessionPrompt({
      events: getTelemetryEvents(),
      manifest: hugeManifest,
      budget: "compact",
      generatedAt: "2027-01-01T14:00:00.000Z",
    });
    const full = composeAdminSessionPrompt({
      events: getTelemetryEvents(),
      manifest: hugeManifest,
      budget: "full",
      generatedAt: "2027-01-01T14:00:00.000Z",
    });

    expect(compact.truncated).toBe(true);
    expect(compact.xmlPrompt.length).toBeLessThanOrEqual(4_600);
    expect(full.xmlPrompt.length).toBeLessThanOrEqual(13_500);
    assertXmlTagsBalanced(compact.xmlPrompt);
    assertXmlTagsBalanced(full.xmlPrompt);
  });
});
