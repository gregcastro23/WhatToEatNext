/**
 * 3D scene assembly and screen-space pill callout de-crowding engine for
 * Planetary Free-Body Diagrams. Zero React or DOM imports.
 */

import type { FBDVector, PlanetFBD } from "@/calculations/planetaryFBD";
import {
  FBD_RESULTANT_BADGE,
  FBD_VIEWPORT,
  isMajorAspectType,
  isVectorVisibleInFilter,
  projectPoint3D,
  resultantToWorld3D,
  vectorStratumLabel,
  vectorToWorld3D,
  type FBDCameraState,
  type FBDLayerFilter,
  type Point3D,
  type ProjectedPoint,
} from "./fbd3dMath";

export {
  FBD_CAMERA_PRESETS, FBD_RESULTANT_BADGE, FBD_VIEWPORT, camerasMatch, clampCameraState, isMajorAspectType,
  isVectorVisibleInFilter, projectPoint3D, resultantToWorld3D, vectorStratumLabel,
  vectorToWorld3D, zodiacGlyphForSign,
  type FBDCameraPresetId, type FBDCameraState, type FBDLayerFilter, type Point3D, type ProjectedPoint,
} from "./fbd3dMath";

export interface FBDLabelBox {
  readonly id: string;
  readonly tipX: number;
  readonly tipY: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly displaced: boolean;
}

export interface ProjectedFBDVector {
  readonly vector: FBDVector;
  readonly stratumLabel: string;
  readonly isMinorAspect: boolean;
  readonly worldTip: Point3D;
  readonly origin2d: ProjectedPoint;
  readonly base2d: ProjectedPoint;
  readonly tip2d: ProjectedPoint;
  readonly floor2d: ProjectedPoint;
  readonly dirAngleDeg: number;
  readonly labelBox: FBDLabelBox;
  readonly countdown: string | null;
}

export interface RingSegment3D {
  readonly a: ProjectedPoint;
  readonly b: ProjectedPoint;
  readonly depth: number;
}

export interface EclipticTick3D {
  readonly angleDeg: number;
  readonly inner: ProjectedPoint;
  readonly outer: ProjectedPoint;
  readonly major: boolean;
  readonly label: string | null;
}

export interface ProjectedFBDScene {
  readonly origin2d: ProjectedPoint;
  readonly backRingSegments: readonly RingSegment3D[];
  readonly frontRingSegments: readonly RingSegment3D[];
  readonly upperStratumRing: readonly RingSegment3D[];
  readonly lowerStratumRing: readonly RingSegment3D[];
  readonly focusArcSegments: readonly RingSegment3D[];
  readonly eclipticTicks: readonly EclipticTick3D[];
  readonly zAxisBottom: ProjectedPoint;
  readonly zAxisTop: ProjectedPoint;
  readonly aheadMarker: ProjectedPoint;
  readonly oppositeMarker: ProjectedPoint;
  readonly backVectors: readonly ProjectedFBDVector[];
  readonly frontVectors: readonly ProjectedFBDVector[];
  readonly resultantWorld: Point3D;
  readonly resultantTip: ProjectedPoint;
  readonly resultantFloor: ProjectedPoint;
  readonly resultantAngleDeg: number;
  readonly resultantLabelPos: { readonly x: number; readonly y: number };
}

export interface LabelSeed {
  readonly id: string;
  readonly tipX: number;
  readonly tipY: number;
  readonly label: string;
  readonly hasCountdown: boolean;
}

interface MutableBox {
  readonly id: string;
  readonly tipX: number;
  readonly tipY: number;
  readonly seedX: number;
  readonly seedY: number;
  x: number;
  y: number;
  readonly width: number;
  readonly height: number;
}

function clampBoxInside(box: MutableBox): void {
  const minX = 8 + box.width / 2;
  const maxX = FBD_VIEWPORT.width - 8 - box.width / 2;
  const minY = 10 + box.height / 2;
  const maxY = FBD_VIEWPORT.height - 14 - box.height / 2;
  box.x = Math.min(maxX, Math.max(minX, box.x));
  box.y = Math.min(maxY, Math.max(minY, box.y));
}

function repelPair(a: MutableBox, b: MutableBox, padX = 7, padY = 6): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ox = (a.width + b.width) / 2 + padX - Math.abs(dx);
  const oy = (a.height + b.height) / 2 + padY - Math.abs(dy);
  if (ox <= 0 || oy <= 0) return;
  if (oy <= ox) {
    const dir = dy === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dy);
    a.y -= dir * oy * 0.54;
    b.y += dir * oy * 0.54;
  } else {
    const dir = dx === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dx);
    a.x -= dir * ox * 0.54;
    b.x += dir * ox * 0.54;
  }
}

function repelObstacle(box: MutableBox, ox: number, oy: number, hw: number, hh: number): void {
  const dx = box.x - ox;
  const dy = box.y - oy;
  const overlapX = box.width / 2 + hw - Math.abs(dx);
  const overlapY = box.height / 2 + hh - Math.abs(dy);
  if (overlapX <= 0 || overlapY <= 0) return;
  if (overlapY <= overlapX) box.y += (dy === 0 ? -1 : Math.sign(dy)) * overlapY;
  else box.x += (dx === 0 ? 1 : Math.sign(dx)) * overlapX;
}

interface ObstacleBox { readonly x: number; readonly y: number; readonly halfW: number; readonly halfH: number; }

function stepCollisionIteration(boxes: readonly MutableBox[], obstacles: readonly ObstacleBox[], settleOnly: boolean): void {
  for (const a of boxes) {
    if (!settleOnly) { a.x += (a.seedX - a.x) * 0.03; a.y += (a.seedY - a.y) * 0.03; }
    for (const obs of obstacles) repelObstacle(a, obs.x, obs.y, obs.halfW, obs.halfH);
    clampBoxInside(a);
  }
  const pad = settleOnly ? 2 : 5;
  for (let i = 0; i < boxes.length; i += 1) {
    const a = boxes[i];
    if (!a) continue;
    for (let j = i + 1; j < boxes.length; j += 1) {
      const b = boxes[j];
      if (!b) continue;
      repelPair(a, b, pad, pad);
      for (const obs of obstacles) { repelObstacle(a, obs.x, obs.y, obs.halfW, obs.halfH); repelObstacle(b, obs.x, obs.y, obs.halfW, obs.halfH); }
      clampBoxInside(a);
      clampBoxInside(b);
    }
  }
}

export function resolveLabelCollisions(seeds: readonly LabelSeed[], obstacles: readonly ObstacleBox[]): FBDLabelBox[] {
  const boxes: MutableBox[] = seeds.map((s) => {
    const dx = s.tipX - FBD_VIEWPORT.cx;
    const dy = s.tipY - FBD_VIEWPORT.cy;
    const dist = Math.hypot(dx, dy) || 1;
    const targetR = Math.max(dist + 34, 128);
    const seedX = FBD_VIEWPORT.cx + (dx / dist) * targetR;
    const seedY = FBD_VIEWPORT.cy + (dy / dist) * (targetR * 0.88);
    const width = Math.min(118, Math.max(s.hasCountdown ? 78 : 52, s.label.length * 5.8 + 14));
    const height = s.hasCountdown ? 24 : 16;
    const box: MutableBox = { id: s.id, tipX: s.tipX, tipY: s.tipY, seedX, seedY, x: seedX, y: seedY, width, height };
    clampBoxInside(box);
    return box;
  });
  for (let iter = 0; iter < 120; iter += 1) stepCollisionIteration(boxes, obstacles, iter >= 48);
  return boxes.map((b) => ({
    id: b.id, tipX: b.tipX, tipY: b.tipY, x: b.x, y: b.y, width: b.width, height: b.height,
    displaced: Math.hypot(b.x - b.tipX, b.y - b.tipY) > 16,
  }));
}

function buildRingSegments(radius: number, z: number, count: number, startDeg: number, spanDeg: number, camera: FBDCameraState): RingSegment3D[] {
  const segs: RingSegment3D[] = [];
  for (let i = 0; i < count; i += 1) {
    const aRad = ((startDeg + (spanDeg * i) / count) * Math.PI) / 180;
    const bRad = ((startDeg + (spanDeg * (i + 1)) / count) * Math.PI) / 180;
    const a = projectPoint3D({ x: radius * Math.cos(aRad), y: radius * Math.sin(aRad), z }, camera);
    const b = projectPoint3D({ x: radius * Math.cos(bRad), y: radius * Math.sin(bRad), z }, camera);
    segs.push({ a, b, depth: (a.depth + b.depth) / 2 });
  }
  return segs;
}

function buildEclipticTicks(camera: FBDCameraState): EclipticTick3D[] {
  const ticks: EclipticTick3D[] = [];
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 90 === 0;
    const innerR = major ? 0.91 : 0.95;
    ticks.push({
      angleDeg: deg,
      inner: projectPoint3D({ x: innerR * Math.cos(rad), y: innerR * Math.sin(rad), z: 0 }, camera),
      outer: projectPoint3D({ x: Math.cos(rad), y: Math.sin(rad), z: 0 }, camera),
      major,
      label: major ? `${deg}°` : null,
    });
  }
  return ticks;
}

function buildProjectedVectors(
  fbd: PlanetFBD,
  camera: FBDCameraState,
  filter: FBDLayerFilter,
  origin2d: ProjectedPoint,
  resultantLabelPos: { readonly x: number; readonly y: number },
  axisTop: ProjectedPoint,
  axisBottom: ProjectedPoint,
): ProjectedFBDVector[] {
  const rawItems = fbd.vectors
    .filter((v) => isVectorVisibleInFilter(v, filter))
    .map((vector) => {
      const worldTip = vectorToWorld3D(vector);
      const baseR = 0.17 / (Math.hypot(worldTip.x, worldTip.y, worldTip.z) || 1);
      const base2d = projectPoint3D({ x: worldTip.x * baseR, y: worldTip.y * baseR, z: worldTip.z * baseR }, camera);
      const tip2d = projectPoint3D(worldTip, camera);
      const floor2d = projectPoint3D({ x: worldTip.x, y: worldTip.y, z: 0 }, camera);
      const kin = vector.kind === "aspect" ? (vector.aspect?.kinematics ?? null) : null;
      const countdown = kin && kin.state !== "stationary" ? `${kin.state} · ${kin.daysToExact.toFixed(1)}d` : null;
      return { vector, worldTip, base2d, tip2d, floor2d, countdown };
    });
  const boxes = resolveLabelCollisions(
    rawItems.map((it) => ({ id: it.vector.id, tipX: it.tip2d.x, tipY: it.tip2d.y, label: it.vector.label, hasCountdown: it.countdown !== null })),
    [
      { x: origin2d.x, y: origin2d.y, halfW: 26, halfH: 26 },
      { x: resultantLabelPos.x, y: resultantLabelPos.y, halfW: FBD_RESULTANT_BADGE.halfW + 3, halfH: FBD_RESULTANT_BADGE.halfH + 3 },
      { x: axisTop.x, y: axisTop.y - 8, halfW: 38, halfH: 8 },
      { x: axisBottom.x, y: axisBottom.y + 10, halfW: 38, halfH: 8 },
    ],
  );
  const boxMap = new Map<string, FBDLabelBox>(boxes.map((b) => [b.id, b]));
  return rawItems.map((it) => ({
    vector: it.vector,
    stratumLabel: vectorStratumLabel(it.vector),
    isMinorAspect: it.vector.kind === "aspect" && Boolean(it.vector.aspect && !isMajorAspectType(it.vector.aspect.type)),
    worldTip: it.worldTip,
    origin2d,
    base2d: it.base2d,
    tip2d: it.tip2d,
    floor2d: it.floor2d,
    dirAngleDeg: (Math.atan2(-(it.tip2d.y - it.base2d.y), it.tip2d.x - it.base2d.x) * 180) / Math.PI,
    labelBox: boxMap.get(it.vector.id) ?? { id: it.vector.id, tipX: it.tip2d.x, tipY: it.tip2d.y, x: it.tip2d.x, y: it.tip2d.y, width: 60, height: 16, displaced: false },
    countdown: it.countdown,
  }));
}

export function buildProjectedFBDScene(fbd: PlanetFBD, camera: FBDCameraState, filter: FBDLayerFilter): ProjectedFBDScene {
  const origin2d = projectPoint3D({ x: 0, y: 0, z: 0 }, camera);
  const ring = buildRingSegments(1.0, 0, 72, 0, 360, camera);
  const resultantWorld = resultantToWorld3D(fbd);
  const resultantTip = projectPoint3D(resultantWorld, camera);
  const resultantFloor = projectPoint3D({ x: resultantWorld.x, y: resultantWorld.y, z: 0 }, camera);
  const rdx = resultantTip.x - origin2d.x;
  const rdy = resultantTip.y - origin2d.y;
  const rdist = Math.hypot(rdx, rdy) || 1;
  const resultantLabelPos = {
    x: Math.min(FBD_VIEWPORT.width - 54, Math.max(54, resultantTip.x + (rdx / rdist) * 20)),
    y: Math.min(FBD_VIEWPORT.height - 22, Math.max(20, resultantTip.y + (rdy / rdist) * 16)),
  };
  const zAxisBottom = projectPoint3D({ x: 0, y: 0, z: -0.88 }, camera);
  const zAxisTop = projectPoint3D({ x: 0, y: 0, z: 0.88 }, camera);
  const allVectors = buildProjectedVectors(fbd, camera, filter, origin2d, resultantLabelPos, zAxisTop, zAxisBottom);
  return {
    origin2d, backRingSegments: ring.filter((s) => s.depth < 0), frontRingSegments: ring.filter((s) => s.depth >= 0),
    upperStratumRing: buildRingSegments(0.65, 0.45, 40, 0, 360, camera), lowerStratumRing: buildRingSegments(0.65, -0.45, 40, 0, 360, camera),
    focusArcSegments: buildRingSegments(1.0, 0, 12, -20, 40, camera), eclipticTicks: buildEclipticTicks(camera),
    zAxisBottom, zAxisTop, aheadMarker: projectPoint3D({ x: 1.12, y: 0, z: 0 }, camera), oppositeMarker: projectPoint3D({ x: -1.12, y: 0, z: 0 }, camera),
    backVectors: allVectors.filter((v) => v.tip2d.depth < 0).sort((a, b) => a.tip2d.depth - b.tip2d.depth),
    frontVectors: allVectors.filter((v) => v.tip2d.depth >= 0).sort((a, b) => a.tip2d.depth - b.tip2d.depth),
    resultantWorld, resultantTip, resultantFloor,
    resultantAngleDeg: (Math.atan2(-(resultantTip.y - origin2d.y), resultantTip.x - origin2d.x) * 180) / Math.PI,
    resultantLabelPos,
  };
}
