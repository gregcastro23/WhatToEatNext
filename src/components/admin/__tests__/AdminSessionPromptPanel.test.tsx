/**
 * @file src/components/admin/__tests__/AdminSessionPromptPanel.test.tsx
 */

import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import {
  clearTelemetryEvents,
  recordTelemetryEvent,
  uninstallDeploymentTelemetry,
} from "@/lib/deploymentTelemetry";
import { AdminSessionPromptPanel } from "../AdminSessionPromptPanel";

const MOCK_MANIFEST = {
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
      deliverables: ["Update scene"],
      isOperatorAction: false,
    },
    queuedObjectives: [],
    invariants: [],
    keyTouchpoints: ["src/lib/planetaryEcosystemScene.ts"],
    verificationCommands: ["alchm check --agent"],
  },
};

describe("AdminSessionPromptPanel", (): void => {
  const realFetch = globalThis.fetch;
  const writeTextMock = jest.fn((): Promise<void> => Promise.resolve());

  beforeEach((): void => {
    clearTelemetryEvents();
    writeTextMock.mockClear();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
    globalThis.fetch = jest.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.includes("/deployment-manifest.json")) {
        return new Response(JSON.stringify(MOCK_MANIFEST), { status: 200 });
      }
      if (url.includes("/api/health")) {
        return new Response(
          JSON.stringify({
            status: "healthy",
            databaseLatencyMs: 25,
            services: { database: "healthy", cache: "memory" },
          }),
          { status: 200 },
        );
      }
      return new Response("not found", { status: 404 });
    });
  });

  afterEach((): void => {
    uninstallDeploymentTelemetry();
    globalThis.fetch = realFetch;
  });

  it("pivots between INCIDENT_REPAIR and NEXT_TRACK_BUILD when toggling issues and overrides", async (): Promise<void> => {
    recordTelemetryEvent({
      kind: "error_boundary",
      signature: "boundary:boom",
      headline: "Boom in widget",
      detail: "Component crashed",
    });

    render(<AdminSessionPromptPanel theme="light" defaultExpanded={true} />);

    await waitFor((): void => {
      expect(screen.getByText("INCIDENT_REPAIR")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Run Probes" })).toBeEnabled();
    });
    expect(screen.getByText("P0 · 1")).toBeInTheDocument();

    const checkbox = screen.getByLabelText("Include issue Boom in widget");
    fireEvent.click(checkbox);

    await waitFor((): void => {
      expect(screen.getByText("NEXT_TRACK_BUILD")).toBeInTheDocument();
    });
    expect(screen.getByText("Nominal · P3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Urgent Fix" }));
    expect(screen.getByText("REGRESSION_FIX")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Auto" }));
    expect(screen.getByText("NEXT_TRACK_BUILD")).toBeInTheDocument();
  });

  it("scrubs secrets typed in operator note and copies XML prompt", async (): Promise<void> => {
    render(<AdminSessionPromptPanel theme="dark" defaultExpanded={true} />);

    await waitFor((): void => {
      expect(screen.getByText(/Add 3D Aspect Filaments/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Run Probes" })).toBeEnabled();
    });

    const input = screen.getByPlaceholderText(/What were you doing/i);
    fireEvent.change(input, { target: { value: "Key leaked: sk-ant-secret123456" } });

    expect(screen.getByText("Secrets scrubbed: 1")).toBeInTheDocument();
    const preview = screen.getByLabelText("Generated XML session prompt");
    expect(preview.textContent).toContain("[REDACTED]");
    expect(preview.textContent).not.toContain("sk-ant-secret123456");

    fireEvent.click(screen.getByRole("button", { name: "Full (~3.5k)" }));
    expect(preview.textContent).toContain('budget="full"');

    fireEvent.click(screen.getByRole("button", { name: "Copy Prompt" }));
    await waitFor((): void => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
    });
  });

  it("runs probes on click without throwing", async (): Promise<void> => {
    render(<AdminSessionPromptPanel theme="light" defaultExpanded={true} />);
    const btn = await screen.findByRole("button", { name: "Run Probes" });
    fireEvent.click(btn);
    await waitFor((): void => {
      expect(screen.getByRole("button", { name: "Run Probes" })).toBeEnabled();
    });
  });
});
