"use client";

/**
 * Pure 3D-projected Vector SVG fallback for the Planetary Force Observatory.
 * Used automatically in jsdom / non-WebGL environments or when toggled by user.
 */

import type { PlanetFBD } from "@/calculations/planetaryFBD";
import { projectPoint3D, type FBDCameraState, type Point3D } from "./fbd3dProjection";
import { planetColor, planetGlyph } from "./planetColors";
import type { JSX } from "react";

interface FallbackArch {
  readonly key: string;
  readonly p1: string;
  readonly p2: string;
  readonly a: Point3D;
  readonly mid: Point3D;
  readonly b: Point3D;
  readonly polarity: "harmonious" | "challenging" | "neutral";
  readonly isMajor: boolean;
}

const VP = { cx: 340, cy: 196, scale: 145 } as const;

function buildFallbackCoords(fbds: readonly PlanetFBD[]): Map<string, Point3D> {
  const sorted = [...fbds].sort((a, b) => a.exactLongitude - b.exactLongitude);
  const map = new Map<string, Point3D>();
  let stagger = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    const fbd = sorted[i];
    if (!fbd) continue;
    const prev = i > 0 ? sorted[i - 1] : null;
    stagger = prev && Math.abs(fbd.exactLongitude - prev.exactLongitude) < 7 ? stagger + 1 : 0;
    const r = 1.0 + (stagger === 0 ? 0 : stagger % 2 === 1 ? 0.08 : -0.08);
    const rad = (fbd.exactLongitude * Math.PI) / 180;
    map.set(fbd.planet, { x: r * Math.cos(rad), y: r * Math.sin(rad), z: 0 });
  }
  return map;
}

function buildFallbackArches(fbds: readonly PlanetFBD[], coords: Map<string, Point3D>): FallbackArch[] {
  const seen = new Set<string>();
  const out: FallbackArch[] = [];
  for (const fbd of fbds) {
    const a = coords.get(fbd.planet);
    if (!a) continue;
    for (const v of fbd.vectors) {
      if (v.kind !== "aspect" || !v.aspect) continue;
      const other = v.aspect.otherPlanet;
      const b = coords.get(other);
      if (!b) continue;
      const key = `${[fbd.planet, other].sort().join("|")}|${v.aspect.type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const isMajor = ["conjunction", "opposition", "trine", "square", "sextile"].includes(v.aspect.type);
      const dir = v.polarity === "challenging" ? -1 : 1;
      const span = Math.hypot(a.x - b.x, a.y - b.y);
      out.push({ key, p1: fbd.planet, p2: other, a, b, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: dir * Math.min(0.68, Math.max(0.18, span * 0.34)) }, polarity: v.polarity, isMajor });
    }
  }
  return out;
}

export interface ObservatoryFallbackProps {
  readonly fbds: readonly PlanetFBD[];
  readonly camera: FBDCameraState;
  readonly showMajors: boolean;
  readonly showMinors: boolean;
  readonly showSpires: boolean;
  readonly selectedPlanet: string | null;
  readonly onSelectPlanet: (planet: string | null) => void;
}

export function PlanetaryEcosystemFallbackSvg({ fbds, camera, showMajors, showMinors, showSpires, selectedPlanet, onSelectPlanet }: ObservatoryFallbackProps): JSX.Element {
  const coords = buildFallbackCoords(fbds);
  const arches = buildFallbackArches(fbds, coords).filter((ar) => (ar.isMajor ? showMajors : showMinors));
  const ringPts = Array.from({ length: 65 }, (_, i) => {
    const rad = (i * 360 * Math.PI) / (64 * 180);
    const p = projectPoint3D({ x: Math.cos(rad), y: Math.sin(rad), z: 0 }, camera, VP);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 680 392" className="h-full w-full" role="img" aria-label="3D Vector Planetary Force Observatory">
      <polyline points={ringPts} fill="none" stroke="rgba(160,150,190,0.45)" strokeWidth={1.4} />
      {arches.map((ar) => {
        const pA = projectPoint3D(ar.a, camera, VP);
        const pM = projectPoint3D(ar.mid, camera, VP);
        const pB = projectPoint3D(ar.b, camera, VP);
        const matches = !selectedPlanet || selectedPlanet === ar.p1 || selectedPlanet === ar.p2;
        const stroke = ar.polarity === "harmonious" ? "#4ecdc4" : ar.polarity === "challenging" ? "#ef6a5a" : "#9b94a8";
        return <path key={ar.key} d={`M ${pA.x} ${pA.y} Q ${pM.x} ${pM.y} ${pB.x} ${pB.y}`} fill="none" stroke={stroke} strokeWidth={ar.isMajor ? 1.8 : 0.9} opacity={matches ? (ar.isMajor ? 0.72 : 0.34) : 0.08} />;
      })}
      {fbds.map((fbd) => {
        const c = coords.get(fbd.planet);
        if (!c) return null;
        const base = projectPoint3D(c, camera, VP);
        const spireDir = fbd.resultant.netHarmony >= -0.05 ? 1 : -1;
        const top = projectPoint3D({ x: c.x, y: c.y, z: spireDir * (0.18 + fbd.resultant.normalized * 0.34) }, camera, VP);
        const isSel = selectedPlanet === fbd.planet;
        const color = planetColor(fbd.planet);
        return (
          <g key={fbd.planet} role="button" tabIndex={0} aria-label={`Focus ${fbd.planet}`} style={{ cursor: "pointer" }} onClick={(): void => onSelectPlanet(isSel ? null : fbd.planet)} onKeyDown={(e): void => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelectPlanet(isSel ? null : fbd.planet); } }}>
            {showSpires && <line x1={base.x} y1={base.y} x2={top.x} y2={top.y} stroke="var(--accent)" strokeWidth={isSel ? 2.8 : 1.8} opacity={isSel || !selectedPlanet ? 0.85 : 0.18} />}
            <circle cx={base.x} cy={base.y} r={isSel ? 13 : 10} fill="#100d18" stroke={color} strokeWidth={isSel ? 2.2 : 1.4} opacity={isSel || !selectedPlanet ? 1 : 0.45} />
            <text x={base.x} y={base.y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={isSel ? 12 : 10} fill={color} style={{ userSelect: "none" }}>{planetGlyph(fbd.planet)}</text>
          </g>
        );
      })}
    </svg>
  );
}
