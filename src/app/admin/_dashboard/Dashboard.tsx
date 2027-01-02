"use client";

import React from "react";
import { AdminSessionPromptPanel } from "@/components/admin/AdminSessionPromptPanel";
import { AgentFeedControlRoom } from "./agents";
import "./dashboard.css";
import {
  PALETTES,
  type AdminDashboardData,
  type Density,
  type PaletteKey,
} from "./data";
import {
  SubdomainMatrix,
  APIHeatmap,
  RecipeQualityInspector,
  CosmicYieldEconomy,
  PractitionerGeo,
  ErrorGroups,
  ResourceUsage,
  DatabaseStorage,
} from "./extras";
import { KPIStrip, MasterLineHero } from "./hero";
import { EconomyIntegrityPanel, RecentSignupsPanel } from "./integrity";
import { OperationsControlPlane } from "./OperationsControlPlane";
import {
  ServiceMatrix,
  LiveEventStream,
  IncidentsPanel,
  ElementalTraffic,
  PractitionersCohort,
  EngineHealth,
  CatalogState,
  CommercePanel,
  LivingEconomyPanel,
  CommensalPulse,
  DeploysPanel,
  FeatureFlagsPanel,
  AuditLogPanel,
  ModerationQueue,
  SecurityPanel,
} from "./panels";
import { AdminShell, ArchitectCard } from "./shell";
import { AstronomicalEngine, SEMSDistribution, SkyConditions } from "./sky";

function shortSha(): string {
  return (
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
    process.env.NEXT_PUBLIC_BUILD_ID ??
    "local"
  );
}

interface DashboardProps {
  data: AdminDashboardData;
}

export function Dashboard({ data }: DashboardProps) {
  const [palette, setPalette] = React.useState<PaletteKey>("violet");
  const [density, setDensity] = React.useState<Density>("comfortable");
  const [motion, setMotion] = React.useState(true);
  const [showGrid, setShowGrid] = React.useState(true);

  // Use real catalog / funnel data where available. All three stats-backed
  // cards gate on stats.live — a degraded stats query returns zeros, and a
  // zero rendered as a count would be a fabricated measurement.
  const statValue = (n: number) =>
    data.stats.live ? n.toLocaleString() : "—";
  const catalogCards = [
    {
      label: "Practitioners",
      value: statValue(data.stats.totalUsers),
      delta: data.stats.live ? `+${data.stats.newUsersToday} · 24h` : "—",
      icon: "diamond",
    },
    {
      label: "Recipes",
      value: statValue(data.stats.totalRecipes),
      delta: data.pageTelemetry.live
        ? `${data.pageTelemetry.customRecipes.toLocaleString()} custom`
        : "—",
      icon: "bookmark",
    },
    {
      label: "Ingredients",
      value: statValue(data.stats.totalIngredients),
      delta: data.semsDistribution.live
        ? `${data.semsDistribution.recipeCount.toLocaleString()} ESMS-scored`
        : "—",
      icon: "ring",
    },
    {
      label: "Cuisines",
      // A zero with pageTelemetry degraded is absence, not a measured count.
      value:
        data.pageTelemetry.cuisines === 0 && !data.pageTelemetry.live
          ? "—"
          : data.pageTelemetry.cuisines.toLocaleString(),
      delta: data.pageTelemetry.live ? "canonical catalog" : "—",
      icon: "triangle-up-bar",
    },
  ];

  // Acquisition funnel from real cohort counts. Landing-page traffic isn't
  // instrumented, so the funnel starts at the first measured stage (signup)
  // rather than a fabricated top, and every later stage is a real DB count.
  const cohortFunnel = data.practitionerCohorts.funnel;
  const funnelTop = cohortFunnel.signup || 1;
  const realFunnel = [
    {
      stage: "Signup · Google",
      count: cohortFunnel.signup,
      pct: cohortFunnel.signup / funnelTop,
    },
    {
      stage: "Onboarding · complete",
      count: cohortFunnel.onboarded,
      pct: cohortFunnel.onboarded / funnelTop,
    },
    {
      stage: "Active · 24h",
      count: cohortFunnel.active,
      pct: cohortFunnel.active / funnelTop,
    },
    {
      stage: "First cook log",
      count: cohortFunnel.firstCook,
      pct: cohortFunnel.firstCook / funnelTop,
    },
    {
      stage: "Paid · Pro",
      count: cohortFunnel.paidPro,
      pct: cohortFunnel.paidPro / funnelTop,
    },
  ];

  return (
    <div
      className={`dashboard-root ${motion ? "" : "motion-off"}`}
      data-palette={palette}
    >
      {/* Style overrides driven by the palette state. Set via inline style
          on root so component children inherit through CSS custom props. */}
      <style>
        {`
          .dashboard-root {
            --accent: ${PALETTES[palette].accent};
            --accent-2: ${PALETTES[palette].accent2};
            --accent-soft: color-mix(in oklch, ${PALETTES[palette].accent}, transparent 70%);
            --accent-glow: color-mix(in oklch, ${PALETTES[palette].accent}, transparent 80%);
          }
        `}
      </style>

      <AdminShell
        density={density}
        showGrid={showGrid}
        user={data.user}
        pulse={data.pulse}
        data={data}
      >
        <section id="overview" style={{ scrollMarginTop: 70 }}>
          <MasterLineHero
            greeting={`Good ${data.skyConditions.planetaryHour.planet} hour, ${data.user.name.split(" ")[0]}`}
            data={data}
          />
        </section>
        <KPIStrip data={data} />
        <AdminSessionPromptPanel theme="dark" defaultExpanded={false} />
        <OperationsControlPlane data={data} />
        <SkyConditions data={data.skyConditions} />

        <div
          id="platform-telemetry"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "320px 1.4fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <ArchitectCard user={data.user} recentAlerts={data.recentAlerts} />
          <ServiceMatrix systemStatus={data.systemStatus} />
          <LiveEventStream liveActivity={data.liveActivity} />
        </div>

        <section id="agents" style={{ scrollMarginTop: 70 }}>
          <AgentFeedControlRoom
            lastFeedEmit={data.planetaryIntegration.lastFeedEmit}
            paBackend={data.planetaryIntegration.endpoints.paBackend}
          />
        </section>

        <div
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <SEMSDistribution data={data.semsDistribution} />
          <AstronomicalEngine
            live={data.skyConditions.live}
            pageTelemetry={data.pageTelemetry}
          />
        </div>

        <div
          id="practitioners"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.4fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <ElementalTraffic cohorts={data.practitionerCohorts} />
          <PractitionersCohort
            realFunnel={realFunnel}
            funnelLive={data.practitionerCohorts.live}
            retention={data.cohortRetention}
          />
          <IncidentsPanel recentAlerts={data.recentAlerts} />
        </div>

        <div
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <RecentSignupsPanel
            users={data.recentUsers}
            live={data.recentUsersLive}
          />
          <PractitionerGeo data={data.practitionerGeo} />
        </div>

        <div
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.3fr",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <SubdomainMatrix
            pageTelemetry={data.pageTelemetry}
            routeHeatmap={data.routeHeatmap}
          />
          <APIHeatmap
            db={data.dbObservability}
            routeHeatmap={data.routeHeatmap}
          />
        </div>

        <div
          id="engine"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <EngineHealth enginePerformance={data.enginePerformance} />
          <RecipeQualityInspector trending={data.catalogTrending} />
        </div>

        <div
          id="catalog"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <CatalogState
            realCards={catalogCards}
            trending={data.catalogTrending}
          />
          <CommensalPulse pageTelemetry={data.pageTelemetry} />
        </div>

        <div
          id="commerce"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.15fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <CommercePanel commerceSummary={data.commerce} />
          <LivingEconomyPanel {...(data.livingEconomy !== undefined ? { data: data.livingEconomy } : {})} />
        </div>

        <div
          id="economy"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1.25fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <CosmicYieldEconomy data={data.cosmicYield} />
          <EconomyIntegrityPanel
            integrity={data.economyIntegrity}
            cosmicYield={data.cosmicYield}
          />
        </div>

        <div
          id="infrastructure"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <DatabaseStorage data={data.dbObservability} />
          <ErrorGroups errorGroups={data.errorGroups} />
          <ResourceUsage data={data.resourceUsage} />
        </div>

        <div
          id="trust"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <ModerationQueue />
          <SecurityPanel security={data.security} />
        </div>

        <div
          id="delivery"
          className="dash-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 12,
            marginBottom: 12,
            scrollMarginTop: 70,
          }}
        >
          <DeploysPanel data={data.deploys} />
          <FeatureFlagsPanel data={data.featureFlags} />
          <AuditLogPanel data={data.auditEvents} />
        </div>

        <footer
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "10px 12px",
            border: "1px solid var(--line)",
            borderRadius: 10,
            background: "rgba(255,255,255,0.012)",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <span
              className="t-mono"
              style={{ fontSize: 9.5, color: "var(--fg-mute)" }}
            >
              alchm.kitchen · admin · agentic.alchm.kitchen
            </span>
            <span
              className="t-mono"
              style={{ fontSize: 9.5, color: "var(--fg-mute)" }}
            >
              region · {process.env.NEXT_PUBLIC_VERCEL_REGION ?? "—"}
            </span>
            <span
              className="t-mono"
              style={{ fontSize: 9.5, color: "var(--fg-mute)" }}
            >
              build · #{shortSha()}
            </span>
            {data.meta.mockedFields.length > 0 && (
              <span
                className="t-mono"
                style={{ fontSize: 9.5, color: "var(--el-fire)" }}
              >
                mocked: {data.meta.mockedFields.join(", ")}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <span
              className="t-mono"
              style={{
                fontSize: 9.5,
                color: data.skyConditions.planetaryHour.live
                  ? "var(--accent)"
                  : "var(--fg-mute)",
              }}
            >
              ● {data.skyConditions.planetaryHour.planet.toLowerCase()} hour
              {" · "}
              {data.skyConditions.live
                ? new Date(data.skyConditions.generatedAt)
                    .toISOString()
                    .slice(11, 16)
                : "—"}{" "}
              UTC
            </span>
            <span
              className="t-mono"
              style={{
                fontSize: 9.5,
                color: data.skyConditions.live
                  ? "var(--el-earth)"
                  : "var(--fg-mute)",
              }}
            >
              {data.skyConditions.live
                ? "● ephemeris · live"
                : "○ ephemeris · degraded"}
            </span>
            <span
              className="t-mono"
              style={{
                fontSize: 9.5,
                // UNKNOWN is absence-of-telemetry, not an incident — it must
                // not inherit the incident red (nor the nominal green).
                color:
                  data.pulse.state === "NOMINAL"
                    ? "var(--el-earth)"
                    : data.pulse.state === "DEGRADED"
                      ? "var(--el-fire)"
                      : data.pulse.state === "UNKNOWN"
                        ? "var(--text-dim, #8b8b95)"
                        : "#FF5252",
              }}
            >
              {data.pulse.state === "NOMINAL" ? "● " : "○ "}
              systems · {data.pulse.state.toLowerCase()}
            </span>
          </div>
        </footer>
      </AdminShell>

      {/* Floating tweaks bar (replaces the prototype's full Tweaks panel) */}
      <TweaksBar
        palette={palette}
        density={density}
        motion={motion}
        showGrid={showGrid}
        onPalette={setPalette}
        onDensity={setDensity}
        onMotion={setMotion}
        onGrid={setShowGrid}
      />
    </div>
  );
}

interface TweaksBarProps {
  palette: PaletteKey;
  density: Density;
  motion: boolean;
  showGrid: boolean;
  onPalette: (p: PaletteKey) => void;
  onDensity: (d: Density) => void;
  onMotion: (v: boolean) => void;
  onGrid: (v: boolean) => void;
}

function TweaksBar({
  palette,
  density,
  motion,
  showGrid,
  onPalette,
  onDensity,
  onMotion,
  onGrid,
}: TweaksBarProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        right: 16,
        zIndex: 50,
        fontFamily: "var(--f-mono)",
      }}
    >
      {open && (
        <div
          className="panel-glow"
          style={{
            marginBottom: 8,
            padding: 12,
            minWidth: 240,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            background: "rgba(7, 6, 11, 0.95)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div>
            <div className="t-tag" style={{ marginBottom: 6 }}>
              PALETTE
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {(Object.keys(PALETTES) as PaletteKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`btn ${palette === k ? "" : "btn-ghost"}`}
                  onClick={() => onPalette(k)}
                  style={{ padding: "4px 8px", fontSize: 8.5 }}
                >
                  {PALETTES[k].label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="t-tag" style={{ marginBottom: 6 }}>
              DENSITY
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <button
                type="button"
                className={`btn ${density === "comfortable" ? "" : "btn-ghost"}`}
                onClick={() => onDensity("comfortable")}
                style={{ padding: "4px 8px", fontSize: 8.5 }}
              >
                Air
              </button>
              <button
                type="button"
                className={`btn ${density === "compact" ? "" : "btn-ghost"}`}
                onClick={() => onDensity("compact")}
                style={{ padding: "4px 8px", fontSize: 8.5 }}
              >
                Dense
              </button>
            </div>
          </div>
          <div>
            <div className="t-tag" style={{ marginBottom: 6 }}>
              DISPLAY
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <button
                type="button"
                className={`btn ${motion ? "" : "btn-ghost"}`}
                onClick={() => onMotion(!motion)}
                style={{ padding: "4px 8px", fontSize: 8.5 }}
              >
                Motion · {motion ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                className={`btn ${showGrid ? "" : "btn-ghost"}`}
                onClick={() => onGrid(!showGrid)}
                style={{ padding: "4px 8px", fontSize: 8.5 }}
              >
                Grid · {showGrid ? "ON" : "OFF"}
              </button>
            </div>
          </div>
        </div>
      )}
      <button
        type="button"
        className="btn btn-primary"
        style={{ padding: "8px 14px", fontSize: 10 }}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        TWEAKS {open ? "▼" : "▲"}
      </button>
    </div>
  );
}
