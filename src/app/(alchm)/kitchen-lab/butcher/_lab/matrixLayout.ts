import {
  ATLAS_BOUNDS,
  QUADRANT_COLLAGEN_THRESHOLD_G,
  QUADRANT_FAT_THRESHOLD_G,
  type CutAtlasEntry,
  type CutQuadrantId,
} from "@/lib/butcher/science/cutAtlas";
import type { SpeciesId } from "@/lib/butcher/types";

/**
 * Pure projection, deterministic cluster de-collision, and edge-clamped callout
 * placement for `CutBiophysicalMap`.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/matrixLayout.ts
 */

export const MATRIX_PLOT = { w: 680, h: 360, padL: 52, padR: 24, padT: 24, padB: 40 } as const;
export const MATRIX_INNER_W = MATRIX_PLOT.w - MATRIX_PLOT.padL - MATRIX_PLOT.padR;
export const MATRIX_INNER_H = MATRIX_PLOT.h - MATRIX_PLOT.padT - MATRIX_PLOT.padB;
export const MATRIX_MAX_X = Math.ceil(ATLAS_BOUNDS.maxFat + 2);
export const MATRIX_MAX_Y = Number((ATLAS_BOUNDS.maxCol + 0.25).toFixed(2));

export const SPECIES_STROKE: Readonly<Record<SpeciesId, string>> = {
  beef: "#f87171",
  pork: "#fb923c",
  lamb: "#c084fc",
  poultry: "#facc15",
  finfish: "#38bdf8",
};

export interface PlottedMatrixNode {
  readonly id: string;
  readonly trueX: number;
  readonly trueY: number;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly displaced: boolean;
}

export function projectMatrixAnchor(entry: CutAtlasEntry): {
  readonly x: number;
  readonly y: number;
  readonly r: number;
} {
  const x = MATRIX_PLOT.padL + (entry.fatG / MATRIX_MAX_X) * MATRIX_INNER_W;
  const y = MATRIX_PLOT.padT + MATRIX_INNER_H - (entry.collagenG / MATRIX_MAX_Y) * MATRIX_INNER_H;
  const r = 4.6 + ((entry.usableYieldPct - 45) / 55) * 4.2;
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    r: Math.max(4.2, Math.min(9.2, Number(r.toFixed(1)))),
  };
}

interface MutableNode {
  readonly id: string;
  readonly trueX: number;
  readonly trueY: number;
  readonly r: number;
  x: number;
  y: number;
}

function clampInsidePlot(node: MutableNode): void {
  const minX = MATRIX_PLOT.padL + node.r + 2;
  const maxX = MATRIX_PLOT.w - MATRIX_PLOT.padR - node.r - 2;
  const minY = MATRIX_PLOT.padT + node.r + 2;
  const maxY = MATRIX_PLOT.h - MATRIX_PLOT.padB - node.r - 2;
  node.x = Math.min(maxX, Math.max(minX, node.x));
  node.y = Math.min(maxY, Math.max(minY, node.y));
}

function separatePair(a: MutableNode, b: MutableNode, pairIdx: number, zoomScale: number): void {
  const minSep = (a.r + b.r + 2.2) / zoomScale;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= minSep) return;

  const angle = ((pairIdx * 137.508) * Math.PI) / 180;
  const ux = dist > 0.05 ? dx / dist : Math.cos(angle);
  const uy = dist > 0.05 ? dy / dist : Math.sin(angle);
  const push = (minSep - dist) * 0.45;
  a.x -= ux * push;
  a.y -= uy * push;
  b.x += ux * push;
  b.y += uy * push;
}

/**
 * Deterministic relaxation pass so cuts sharing near-identical `(fatG, collagenG)`
 * coordinates fan cleanly apart instead of occluding one another.
 */
export function layoutMatrixNodes(
  entries: readonly CutAtlasEntry[],
  zoom: number,
): ReadonlyMap<string, PlottedMatrixNode> {
  const ordered = [...entries].sort((a, b) => a.primalOrder - b.primalOrder);
  const work: MutableNode[] = ordered.map((e) => {
    const pt = projectMatrixAnchor(e);
    return { id: e.cut.id, trueX: pt.x, trueY: pt.y, r: pt.r, x: pt.x, y: pt.y };
  });
  const zoomScale = Math.sqrt(Math.max(1, zoom));

  for (let pass = 0; pass < 16; pass += 1) {
    for (let i = 0; i < work.length; i += 1) {
      const a = work[i];
      if (!a) continue;
      for (let j = i + 1; j < work.length; j += 1) {
        const b = work[j];
        if (b) separatePair(a, b, i * 31 + j, zoomScale);
      }
    }
    for (const node of work) {
      node.x += (node.trueX - node.x) * 0.08;
      node.y += (node.trueY - node.y) * 0.08;
      clampInsidePlot(node);
    }
  }

  return new Map(
    work.map((n) => {
      const x = Number(n.x.toFixed(1));
      const y = Number(n.y.toFixed(1));
      return [
        n.id,
        { id: n.id, trueX: n.trueX, trueY: n.trueY, x, y, r: n.r, displaced: Math.hypot(x - n.trueX, y - n.trueY) > 2.4 },
      ];
    }),
  );
}

export function computeMatrixLabelBox(node: PlottedMatrixNode, label: string): {
  readonly cx: number;
  readonly cy: number;
  readonly width: number;
} {
  const width = Math.max(62, Math.min(206, Number((label.length * 5.7 + 14).toFixed(1))));
  const half = width / 2;
  const cx = Math.min(
    MATRIX_PLOT.w - MATRIX_PLOT.padR - half - 4,
    Math.max(MATRIX_PLOT.padL + half + 4, node.x),
  );
  const aboveY = node.y - node.r - 12;
  const cy = aboveY < MATRIX_PLOT.padT + 11 ? node.y + node.r + 13 : aboveY;
  return { cx: Number(cx.toFixed(1)), cy: Number(cy.toFixed(1)), width };
}

export function quadrantFocusCenter(q: CutQuadrantId): { readonly x: number; readonly y: number } {
  const splitX = MATRIX_PLOT.padL + (QUADRANT_FAT_THRESHOLD_G / MATRIX_MAX_X) * MATRIX_INNER_W;
  const splitY = MATRIX_PLOT.padT + MATRIX_INNER_H - (QUADRANT_COLLAGEN_THRESHOLD_G / MATRIX_MAX_Y) * MATRIX_INNER_H;
  const leftX = (MATRIX_PLOT.padL + splitX) / 2;
  const rightX = (splitX + MATRIX_PLOT.w - MATRIX_PLOT.padR) / 2;
  const topY = (MATRIX_PLOT.padT + splitY) / 2;
  const botY = (splitY + MATRIX_PLOT.h - MATRIX_PLOT.padB) / 2;
  if (q === "low-fat-low-collagen") return { x: leftX, y: botY };
  if (q === "high-fat-low-collagen") return { x: rightX, y: botY };
  if (q === "low-fat-high-collagen") return { x: leftX, y: topY };
  return { x: rightX, y: topY };
}

export function matrixViewBox(zoom: number, center: { readonly x: number; readonly y: number }): string {
  const z = Math.min(3.2, Math.max(1, zoom));
  const vw = MATRIX_PLOT.w / z;
  const vh = MATRIX_PLOT.h / z;
  const minX = Math.min(MATRIX_PLOT.w - vw + 16, Math.max(-16, center.x - vw / 2));
  const minY = Math.min(MATRIX_PLOT.h - vh + 16, Math.max(-16, center.y - vh / 2));
  return `${minX.toFixed(1)} ${minY.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
}
