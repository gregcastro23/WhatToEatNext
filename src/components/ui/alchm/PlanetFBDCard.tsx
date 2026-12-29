"use client";

/**
 * Spacious 3D Planet Free-Body Diagram Card.
 *
 * Separates orthogonal force subspaces along Z via `fbd3dProjection.ts` and
 * renders them through the interactive drag-to-orbit `PlanetFBDStageSvg`.
 * Backwards-compatible with `<PlanetFBDCard fbd={fbd} />`.
 */

import { useEffect, useMemo, useState, type JSX } from "react";
import type { FBDVector, PlanetFBD } from "@/calculations/planetaryFBD";
import {
  FBD_CAMERA_PRESETS,
  buildProjectedFBDScene,
  camerasMatch,
  vectorStratumLabel,
  zodiacGlyphForSign,
  type FBDCameraPresetId,
  type FBDCameraState,
  type FBDLayerFilter,
} from "./fbd3dProjection";
import { ESMS_GLYPHS, fbdVectorColor, formatFbdStat } from "./fbdStyleHelpers";
import { planetColor, planetGlyph } from "./planetColors";
import { PlanetFBDStageSvg } from "./PlanetFBDStageSvg";

export interface PlanetFBDCardProps {
  readonly fbd: PlanetFBD;
  readonly cardId?: string;
  readonly highlighted?: boolean;
  readonly syncedPreset?: FBDCameraPresetId;
  readonly syncedPresetSeq?: number;
  readonly syncedFilter?: FBDLayerFilter;
  readonly syncedFilterSeq?: number;
}

const PRESET_IDS: readonly FBDCameraPresetId[] = ["iso", "ecliptic", "strata"];

function FBDCardHeader({ fbd }: { readonly fbd: PlanetFBD }): JSX.Element {
  const color = planetColor(fbd.planet);
  const signGlyph = zodiacGlyphForSign(fbd.sign);
  const dignityColor = fbd.dignity.esmsScale > 0 ? "var(--accent-2)" : fbd.dignity.esmsScale < 0 ? "#ef6a5a" : "var(--fg-mute)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span
        aria-hidden="true"
        style={{
          width: 38,
          height: 38,
          borderRadius: "50%",
          flexShrink: 0,
          background: `radial-gradient(circle at 35% 30%, color-mix(in oklch, ${color}, white 30%), color-mix(in oklch, ${color}, black 65%))`,
          border: `1px solid color-mix(in oklch, ${color}, transparent 45%)`,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
          color: "#fff",
        }}
      >
        {planetGlyph(fbd.planet)}
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="t-mono" style={{ fontSize: 12.5, letterSpacing: "0.14em", color: "var(--fg)", fontWeight: 600 }}>
          {fbd.planet.toUpperCase()}
          {fbd.isRetrograde && <span style={{ color: "#ef6a5a", marginLeft: 7 }}>℞ RETRO</span>}
        </div>
        <div className="t-mono" style={{ fontSize: 10.5, color: "var(--fg-mute)", letterSpacing: "0.08em", marginTop: 1 }}>
          {signGlyph} {fbd.sign.toUpperCase()} · {fbd.degree}°{String(fbd.minute).padStart(2, "0")}′ · {fbd.signElement.toUpperCase()}
        </div>
      </div>
      <span
        className="t-mono"
        title={`ESMS dignity multiplier ×${fbd.dignity.multiplier.toFixed(2)}`}
        style={{
          fontSize: 9,
          letterSpacing: "0.12em",
          padding: "4px 9px",
          borderRadius: 999,
          border: `1px solid color-mix(in oklch, ${dignityColor}, transparent 55%)`,
          background: `color-mix(in oklch, ${dignityColor}, transparent 88%)`,
          color: dignityColor,
          whiteSpace: "nowrap",
        }}
      >
        {fbd.dignity.type.toUpperCase()} ×{fbd.dignity.multiplier.toFixed(2)}
      </span>
    </div>
  );
}

interface ToolbarProps {
  readonly camera: FBDCameraState;
  readonly filter: FBDLayerFilter;
  readonly totalCount: number;
  readonly onPreset: (id: FBDCameraPresetId) => void;
  readonly onFilter: (f: FBDLayerFilter) => void;
}

function toolbarBtnClass(active: boolean): string {
  return [
    "t-mono rounded-md border px-2 py-1 text-[9px] uppercase tracking-[0.08em] transition-colors",
    "focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2",
    "[@media(pointer:coarse)]:min-h-[36px] [@media(pointer:coarse)]:px-2.5",
    active ? "border-amber-400/70 bg-amber-400/15 text-amber-200" : "border-white/15 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white",
  ].join(" ");
}

function FBDCardToolbar({ camera, filter, totalCount, onPreset, onFilter }: ToolbarProps): JSX.Element {
  const isCustom = !PRESET_IDS.some((id) => camerasMatch(camera, FBD_CAMERA_PRESETS[id].camera));
  const filters: ReadonlyArray<{ readonly id: FBDLayerFilter; readonly label: string }> = [
    { id: "all", label: `All (${totalCount})` },
    { id: "majors", label: "Majors" },
    { id: "alchemy", label: "Alchemy" },
  ];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <div role="group" aria-label="3D camera angle" style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        {PRESET_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={camerasMatch(camera, FBD_CAMERA_PRESETS[id].camera)} onClick={(): void => onPreset(id)} className={toolbarBtnClass(camerasMatch(camera, FBD_CAMERA_PRESETS[id].camera))}>
            {FBD_CAMERA_PRESETS[id].label}
          </button>
        ))}
        {isCustom && (
          <button type="button" onClick={(): void => onPreset("iso")} className={toolbarBtnClass(false)}>
            Reset
          </button>
        )}
      </div>
      <div role="group" aria-label="Force layer filter" style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        {filters.map((item) => (
          <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={(): void => onFilter(item.id)} className={toolbarBtnClass(filter === item.id)}>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function FBDReadoutPanel({ fbd, active }: { readonly fbd: PlanetFBD; readonly active: FBDVector | null }): JSX.Element {
  if (active) {
    const color = fbdVectorColor(active, fbd.signElement);
    return (
      <div className="t-mono rounded-lg border border-white/10 bg-white/[0.03]" style={{ minHeight: 50, padding: "9px 12px", fontSize: 10, lineHeight: 1.5, color: "var(--fg-dim)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <span style={{ color, fontWeight: 600 }}>{active.label}</span>
          <span style={{ fontSize: 8.5, padding: "1px 6px", borderRadius: 4, border: "1px solid var(--line)", color: "var(--fg-mute)" }}>
            {vectorStratumLabel(active)}
          </span>
        </div>
        <div style={{ marginTop: 2 }}>{active.detail}</div>
        {active.aspect && <div style={{ color: "var(--fg-mute)", fontSize: 9.5, marginTop: 2 }}>{active.aspect.description}</div>}
      </div>
    );
  }
  const chips: ReadonlyArray<{ readonly k: string; readonly v: string; readonly tone?: string }> = [
    { k: "RESULTANT", v: `${ESMS_GLYPHS[fbd.resultant.dominant] ?? ""} ${fbd.resultant.dominant.toUpperCase()}`, tone: "var(--accent)" },
    { k: "|R| MAG", v: fbd.resultant.magnitude.toFixed(2) },
    { k: "HARMONY", v: `${fbd.resultant.netHarmony >= 0 ? "+" : ""}${fbd.resultant.netHarmony.toFixed(2)}`, tone: fbd.resultant.netHarmony >= 0 ? "#4ecdc4" : "#ef6a5a" },
    { k: "PUSH", v: fbd.resultant.elementalPush.dominant.toUpperCase() },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {chips.map((c) => (
        <div key={c.k} className="t-mono rounded-lg border border-white/10 bg-white/[0.025]" style={{ padding: "7px 9px" }}>
          <div style={{ fontSize: 8, color: "var(--fg-mute)", letterSpacing: "0.1em" }}>{c.k}</div>
          <div style={{ fontSize: 10.5, color: c.tone ?? "var(--fg)", marginTop: 2, fontWeight: 600 }}>{c.v}</div>
        </div>
      ))}
    </div>
  );
}

function FBDTelemetryFooter({ fbd }: { readonly fbd: PlanetFBD }): JSX.Element {
  return (
    <div className="t-mono" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "6px 14px", fontSize: 9.5, letterSpacing: "0.06em", color: "var(--fg-mute)", borderTop: "1px solid var(--line)", paddingTop: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
        {Object.entries(fbd.esms).map(([key, value]) => (
          <span key={key} title={`${key} (planet contribution incl. aspect share)`}>
            <span style={{ color: "var(--accent)" }}>{ESMS_GLYPHS[key]}</span> {formatFbdStat(value)}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px", alignItems: "center" }}>
        <span title="charge Q = Matter + Substance">Q {formatFbdStat(fbd.physics.charge)}</span>
        <span title="momentum = daily motion × alchemical weight">p {fbd.physics.momentum === null ? "—" : formatFbdStat(fbd.physics.momentum)}</span>
        <span title="daily motion in arc-minutes/day">ω {fbd.physics.arcminutesPerDay === null ? "—" : `${fbd.physics.arcminutesPerDay.toFixed(1)}′/d`}</span>
        <span title="alchemical weight (orbital-period, log scale)">m {fbd.physics.alchmWeight.toFixed(2)}</span>
        {!fbd.kinematicsAvailable && (
          <span style={{ color: "var(--accent-2)", fontSize: 8.5, letterSpacing: "0.1em" }} title="stored chart carries no daily motions">
            STATIC CHART · MOTION N/A
          </span>
        )}
      </div>
    </div>
  );
}

export function PlanetFBDCard({ fbd, cardId, highlighted = false, syncedPreset, syncedPresetSeq, syncedFilter, syncedFilterSeq }: PlanetFBDCardProps): JSX.Element {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [camera, setCamera] = useState<FBDCameraState>(FBD_CAMERA_PRESETS.iso.camera);
  const [filter, setFilter] = useState<FBDLayerFilter>("all");

  useEffect((): void => {
    if (syncedPreset && syncedPresetSeq) setCamera(FBD_CAMERA_PRESETS[syncedPreset].camera);
  }, [syncedPreset, syncedPresetSeq]);

  useEffect((): void => {
    if (syncedFilter && syncedFilterSeq) {
      setFilter(syncedFilter);
      setActiveId(null);
    }
  }, [syncedFilter, syncedFilterSeq]);

  const scene = useMemo(() => buildProjectedFBDScene(fbd, camera, filter), [fbd, camera, filter]);
  const active = fbd.vectors.find((v) => v.id === activeId) ?? null;

  return (
    <article
      id={cardId}
      className="alchm-panel"
      style={{
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        scrollMarginTop: 92,
        borderColor: highlighted ? "var(--accent-2)" : undefined,
        boxShadow: highlighted ? "0 0 0 1px color-mix(in oklch, var(--accent-2), transparent 30%), 0 12px 36px rgba(245, 158, 11, 0.14)" : undefined,
      }}
    >
      <FBDCardHeader fbd={fbd} />
      <FBDCardToolbar camera={camera} filter={filter} totalCount={fbd.vectors.length} onPreset={(id): void => setCamera(FBD_CAMERA_PRESETS[id].camera)} onFilter={(next): void => { setFilter(next); setActiveId(null); }} />
      <PlanetFBDStageSvg fbd={fbd} scene={scene} camera={camera} activeId={activeId} onSelectVector={setActiveId} onCameraChange={setCamera} />
      <FBDReadoutPanel fbd={fbd} active={active} />
      <FBDTelemetryFooter fbd={fbd} />
    </article>
  );
}

export default PlanetFBDCard;
