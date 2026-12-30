/**
 * Core 3D coordinate math, spatial strata definitions, and camera projection
 * helpers for Planetary Free-Body Diagrams. Zero React or DOM imports.
 */

import type { FBDVector, PlanetFBD } from "@/calculations/planetaryFBD";
import type { AspectType } from "@/types/alchemy";

export type FBDCameraPresetId = "iso" | "ecliptic" | "strata";
export type FBDLayerFilter = "all" | "majors" | "alchemy";

export interface FBDCameraState {
  readonly yawDeg: number;
  readonly pitchDeg: number;
  readonly zoom: number;
}

export interface Point3D {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ProjectedPoint {
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly scale: number;
}

export const FBD_VIEWPORT = {
  width: 480,
  height: 390,
  cx: 240,
  cy: 196,
  scale: 98,
} as const;

export const FBD_RESULTANT_BADGE = {
  width: 84,
  height: 18,
  halfW: 42,
  halfH: 9,
} as const;

export const FBD_CAMERA_PRESETS: Record<
  FBDCameraPresetId,
  { readonly label: string; readonly camera: FBDCameraState }
> = {
  iso: { label: "3D Iso", camera: { yawDeg: -28, pitchDeg: 34, zoom: 1 } },
  ecliptic: { label: "Top", camera: { yawDeg: 0, pitchDeg: 82, zoom: 0.98 } },
  strata: { label: "Strata", camera: { yawDeg: -18, pitchDeg: 15, zoom: 1.02 } },
};

const MAJOR_ASPECTS: ReadonlySet<AspectType> = new Set<AspectType>([
  "conjunction",
  "opposition",
  "trine",
  "square",
  "sextile",
]);

const ZODIAC_GLYPHS: Record<string, string> = {
  aries: "♈",
  taurus: "♉",
  gemini: "♊",
  cancer: "♋",
  leo: "♌",
  virgo: "♍",
  libra: "♎",
  scorpio: "♏",
  sagittarius: "♐",
  capricorn: "♑",
  aquarius: "♒",
  pisces: "♓",
};

export function zodiacGlyphForSign(sign: string): string {
  return ZODIAC_GLYPHS[sign.toLowerCase()] ?? sign.charAt(0).toUpperCase();
}

export function isMajorAspectType(type: AspectType): boolean {
  return MAJOR_ASPECTS.has(type);
}

export function isVectorVisibleInFilter(vector: FBDVector, filter: FBDLayerFilter): boolean {
  if (filter === "all") return true;
  if (filter === "alchemy") return vector.kind !== "aspect";
  if (vector.kind === "momentum") return true;
  if (vector.kind !== "aspect" || !vector.aspect) return false;
  return isMajorAspectType(vector.aspect.type);
}

export function clampCameraState(next: FBDCameraState): FBDCameraState {
  const yaw = ((((next.yawDeg + 180) % 360) + 360) % 360) - 180;
  const pitch = Math.min(88, Math.max(-10, next.pitchDeg));
  const zoom = Math.min(1.45, Math.max(0.75, next.zoom));
  return {
    yawDeg: Math.round(yaw * 10) / 10,
    pitchDeg: Math.round(pitch * 10) / 10,
    zoom: Math.round(zoom * 100) / 100,
  };
}

export function camerasMatch(a: FBDCameraState, b: FBDCameraState): boolean {
  return (
    Math.abs(a.yawDeg - b.yawDeg) < 0.6 &&
    Math.abs(a.pitchDeg - b.pitchDeg) < 0.6 &&
    Math.abs(a.zoom - b.zoom) < 0.02
  );
}

export function vectorStratumLabel(vector: FBDVector): string {
  if (vector.kind === "sign") return "UPPER +Z · SIGN";
  if (vector.kind === "sect") return "LOWER -Z · SECT";
  if (vector.kind === "dignity") {
    return vector.polarity === "harmonious" ? "AXIAL +Z · LIFT" : "AXIAL -Z · DRAG";
  }
  if (vector.kind === "momentum") return "ECLIPTIC Z=0 · MOTION";
  const isMajor = vector.aspect ? isMajorAspectType(vector.aspect.type) : true;
  return isMajor ? "ECLIPTIC Z≈0 · MAJOR" : "OFF-PLANE · MINOR";
}

export function vectorToWorld3D(vector: FBDVector): Point3D {
  const r = 0.28 + vector.normalized * 0.72;
  const rad = (vector.angleDeg * Math.PI) / 180;
  const bx = r * Math.cos(rad);
  const by = r * Math.sin(rad);
  if (vector.kind === "sign") {
    return { x: bx * 0.88, y: by * 0.88, z: 0.5 * (0.65 + 0.35 * vector.normalized) };
  }
  if (vector.kind === "sect") {
    return { x: bx * 0.88, y: by * 0.88, z: -0.5 * (0.65 + 0.35 * vector.normalized) };
  }
  if (vector.kind === "dignity") {
    const sign = vector.polarity === "harmonious" ? 0.8 : -0.8;
    return { x: bx * 0.42, y: by * 0.42, z: sign * (0.6 + 0.4 * vector.normalized) };
  }
  if (vector.kind === "momentum") return { x: bx, y: by, z: 0 };
  const isMajor = vector.aspect ? isMajorAspectType(vector.aspect.type) : true;
  const zOffset = isMajor ? 0.05 : 0.22;
  const wz = vector.polarity === "harmonious" ? zOffset : vector.polarity === "challenging" ? -zOffset : 0;
  return { x: bx, y: by, z: wz };
}

export function resultantToWorld3D(fbd: PlanetFBD): Point3D {
  const r = 0.32 + fbd.resultant.normalized * 0.74;
  const rad = (fbd.resultant.angleDeg * Math.PI) / 180;
  const harmony = fbd.resultant.netHarmony;
  const rawZ = Math.abs(harmony) < 0.08 ? 0.32 : harmony * 0.34;
  return {
    x: r * Math.cos(rad),
    y: r * Math.sin(rad),
    z: Math.max(-0.68, Math.min(0.68, rawZ)),
  };
}

export function projectPoint3D(
  pt: Point3D,
  camera: FBDCameraState,
  viewport: { readonly cx: number; readonly cy: number; readonly scale: number } = FBD_VIEWPORT,
): ProjectedPoint {
  const yaw = (camera.yawDeg * Math.PI) / 180;
  const pitch = (camera.pitchDeg * Math.PI) / 180;
  const x1 = pt.x * Math.cos(yaw) - pt.y * Math.sin(yaw);
  const y1 = pt.x * Math.sin(yaw) + pt.y * Math.cos(yaw);
  const sy = pt.z * Math.cos(pitch) + y1 * Math.sin(pitch);
  const depth = -y1 * Math.cos(pitch) + pt.z * Math.sin(pitch);
  const persp = 4.2 / (4.2 - depth);
  const unit = viewport.scale * camera.zoom * persp;
  return { x: viewport.cx + x1 * unit, y: viewport.cy - sy * unit, depth, scale: persp };
}
