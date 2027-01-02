/**
 * @file src/lib/api/parsers/__tests__/deploymentStateParser.guards.test.ts
 */

import {
  buildDeploymentManifest,
  parseNextSessionPromptXml,
} from "@/lib/admin/deploymentManifestBuilder";
import {
  parseCodeHealthProbeSnapshot,
  parseDeploymentBridgeState,
  parseDeploymentManifest,
  parseHealthProbeSnapshot,
} from "../deploymentStateParser";

const SAMPLE_HANDOFF = `
<session_handoff version="5.68.0" date="2026-12-31">
  <hard_invariants>
    <invariant id="static_ratchets" mandatory="true">Never hand-edit crucible-baseline.json.</invariant>
  </hard_invariants>
  <next_horizon_backlog priority_ordered="true">
    <objective priority="P1" id="op_only">
      <title>Operator Check (Operator Action)</title>
      <deliverables><item>Verify live in browser.</item></deliverables>
    </objective>
    <objective priority="P2" id="build_next_track">
      <title>Add 3D Aspect Filaments</title>
      <deliverables>
        <item>Update src/lib/planetaryEcosystemScene.ts with aspect filaments.</item>
        <item>Preserve 0 pill overlaps and token=secret_should_be_scrubbed.</item>
      </deliverables>
    </objective>
  </next_horizon_backlog>
  <verification_gates mandatory="true">
    <gate order="1" command="alchm check --agent">Run check</gate>
    <gate order="2" command="bun run build">Run build</gate>
  </verification_gates>
</session_handoff>
`;

describe("deploymentStateParser guards", (): void => {
  it("rejects null, primitives, and malformed payloads", (): void => {
    expect(parseDeploymentManifest(null)).toBeNull();
    expect(parseDeploymentManifest("str")).toBeNull();
    expect(parseDeploymentManifest({ schemaVersion: 2 })).toBeNull();
    expect(parseDeploymentBridgeState(null)).toBeNull();
    expect(parseDeploymentBridgeState({ available: true, mode: "invalid" })).toBeNull();
    expect(parseHealthProbeSnapshot(null)).toBeNull();
    expect(parseCodeHealthProbeSnapshot(null)).toBeNull();
  });

  it("parses valid manifest built from XML handoff and rejects non-finite numbers", (): void => {
    const manifest = buildDeploymentManifest({
      environment: "production",
      commitSha: "d8be6d30eb3700d90ce71614b886e726a3afdde3",
      branch: "master",
      builtAt: "2027-01-01T12:00:00.000Z",
      agentsMdText: '<agent_operating_protocol version="1.1.0" />',
      crucibleBaselineJson: {
        sealSha256: "bb200ba7995615de86b586ca915a341a200896c589855e8d33e0fd002ff9d287",
        health: { overall: 89 },
        metrics: { eslintWarnings: 0 },
      },
      lintDebtBaselineJson: { trackedTotal: 361 },
      nextSessionPromptText: SAMPLE_HANDOFF,
    });

    const parsed = parseDeploymentManifest(manifest);
    expect(parsed).not.toBeNull();
    expect(parsed?.crucibleVersion).toBe("1.1.0");
    expect(parsed?.healthScore).toBe(89);
    expect(parsed?.trackedLintDebt).toBe(361);
    expect(parsed?.roadmap.activeObjective?.id).toBe("build_next_track");
    expect(parsed?.roadmap.keyTouchpoints).toContain("src/lib/planetaryEcosystemScene.ts");
    expect(parsed?.scrubbedSecretsCount).toBeGreaterThanOrEqual(1);

    const serialized = JSON.stringify(parsed);
    expect(serialized).not.toContain("secret_should_be_scrubbed");

    const withInfinity = { ...manifest, healthScore: Number.POSITIVE_INFINITY };
    expect(parseDeploymentManifest(withInfinity)?.healthScore).toBeNull();
  });

  it("parses bridge state, health probe, and code health probe snapshots", (): void => {
    const bridge = parseDeploymentBridgeState({
      available: true,
      mode: "development",
      generatedAt: "2027-01-01T12:00:00.000Z",
      dirtyFilesCount: 1,
      dirtyFilesSample: ["M src/app/admin/page.tsx"],
      headSha: "d8be6d30",
      branch: "master",
      sealDrift: true,
      verifyReceiptPassed: false,
      liveCheckSummary: "FAIL",
      latestRun: {
        runId: "run-1",
        createdAt: "2027-01-01T12:00:00.000Z",
        consensusVerdict: "ESCALATE",
        executionStatus: "auth-error",
        gatesPassed: true,
        blockingFindings: [],
        nonBlockingNotes: ["fallback check"],
      },
      manifest: null,
    });
    expect(bridge?.mode).toBe("development");
    expect(bridge?.latestRun?.consensusVerdict).toBe("ESCALATE");

    const health = parseHealthProbeSnapshot({
      status: "healthy",
      databaseLatencyMs: 42,
      services: { database: "healthy", cache: "memory" },
    });
    expect(health).toEqual({
      status: "healthy",
      databaseLatencyMs: 42,
      databaseStatus: "healthy",
      cacheStatus: "memory",
    });

    const ch = parseCodeHealthProbeSnapshot({
      deploy: { sha: "d8be6d30", env: "production" },
      ci: {
        runs: [
          { status: "in_progress", conclusion: null, sha: "abc" },
          { status: "completed", conclusion: "failure", sha: "def" },
        ],
      },
    });
    expect(ch?.latestCiConclusion).toBe("failure");
    expect(ch?.latestCiSha).toBe("def");
  });

  it("skips operator-only objectives when picking actionable activeObjective", (): void => {
    const result = parseNextSessionPromptXml(SAMPLE_HANDOFF);
    expect(result.roadmap.activeObjective?.id).toBe("build_next_track");
    expect(result.roadmap.queuedObjectives.map((o): string => o.id)).toEqual(["op_only"]);
  });
});
