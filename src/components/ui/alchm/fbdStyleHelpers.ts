/**
 * Shared color and glyph lookup helpers for 3D Planetary Free-Body Diagrams.
 */

import type { FBDVector } from "@/calculations/planetaryFBD";

export const ESMS_GLYPHS: Record<string, string> = {
  Spirit: "🜀",
  Essence: "🜁",
  Matter: "🜃",
  Substance: "🜄",
};

export const ELEMENT_VAR: Record<string, string> = {
  Fire: "var(--el-fire)",
  Water: "var(--el-water)",
  Earth: "var(--el-earth)",
  Air: "var(--el-air)",
};

const POLARITY_COLORS: Record<FBDVector["polarity"], string> = {
  harmonious: "#4ecdc4",
  challenging: "#ef6a5a",
  neutral: "var(--fg-dim)",
};

export function fbdVectorColor(vector: FBDVector, signElement: string): string {
  if (vector.kind === "sign") return ELEMENT_VAR[signElement] ?? "var(--fg-dim)";
  if (vector.kind === "sect") return ELEMENT_VAR[vector.source] ?? "var(--fg-dim)";
  if (vector.kind === "dignity") {
    return vector.polarity === "harmonious" ? "var(--accent-2)" : "#ef6a5a";
  }
  if (vector.kind === "momentum") return "var(--accent)";
  return POLARITY_COLORS[vector.polarity];
}

export function formatFbdStat(value: number): string {
  return Math.abs(value) < 10 ? value.toFixed(2) : value.toFixed(1);
}

export const FBD_FOCUS_RING_CSS =
  "2px solid var(--accent-2)";
