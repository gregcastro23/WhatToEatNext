"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { SpeciesId } from "@/lib/butcher/types";
import type { ButcherStageProps } from "./stageTypes";

/**
 * 2D SVG zoom/pan camera math and pointer interaction handlers for `ButcherSvgStage`.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/svgStageCamera.ts
 */

export const SVG_MIN_ZOOM = 1;
export const SVG_MAX_ZOOM = 3;
const ORIGIN = { x: 0, y: 0 };
const DEFAULT_CAMERA = { zoom: SVG_MIN_ZOOM, focusCut: false, pan: ORIGIN };

export function parseSvgViewBox(raw: string): readonly [number, number, number, number] {
  const nums = raw.trim().split(/\s+/).map(Number);
  return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 640, nums[3] ?? 320];
}

export function computeZoomedViewBox(params: {
  readonly baseViewBox: string;
  readonly zoom: number;
  readonly focusTarget: { readonly x: number; readonly y: number } | null;
  readonly pan: { readonly x: number; readonly y: number };
}): string {
  const [bx, by, bw, bh] = parseSvgViewBox(params.baseViewBox);
  const z = Math.min(SVG_MAX_ZOOM, Math.max(SVG_MIN_ZOOM, params.zoom));
  if (z === SVG_MIN_ZOOM) return `${bx.toFixed(1)} ${by.toFixed(1)} ${bw.toFixed(1)} ${bh.toFixed(1)}`;
  const vw = bw / z;
  const vh = bh / z;
  const cx = (params.focusTarget?.x ?? bx + bw / 2) + params.pan.x;
  const cy = (params.focusTarget?.y ?? by + bh / 2) + params.pan.y;
  const minX = Math.min(bx + bw - vw + 32, Math.max(bx - 32, cx - vw / 2));
  const minY = Math.min(by + bh - vh + 24, Math.max(by - 24, cy - vh / 2));
  return `${minX.toFixed(1)} ${minY.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
}

function cutIdFromTarget(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest("[data-svg-cut]")?.getAttribute("data-svg-cut") ?? null;
}

export interface SvgCameraState {
  readonly zoom: number;
  readonly focusCut: boolean;
  readonly pan: { readonly x: number; readonly y: number };
  readonly canReset: boolean;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly toggleFocusCut: () => void;
  readonly focusOnCut: () => void;
  readonly resetView: () => void;
  readonly panBy: (dx: number, dy: number) => void;
}

export function useSvgStageCamera(speciesId: SpeciesId): SvgCameraState {
  const [view, setView] = useState(DEFAULT_CAMERA);
  useEffect(() => setView((prev) => ({ ...prev, pan: ORIGIN })), [speciesId]);
  const clampZoom = (next: number): number => Math.round(Math.min(SVG_MAX_ZOOM, Math.max(SVG_MIN_ZOOM, next)) * 100) / 100;
  const centeredOnCut = (zoom: number): typeof DEFAULT_CAMERA => ({ zoom: Math.max(1.8, zoom), focusCut: true, pan: ORIGIN });

  return {
    ...view,
    canReset: view.zoom > SVG_MIN_ZOOM,
    zoomIn: (): void => setView((prev) => ({ ...prev, zoom: clampZoom(prev.zoom + 0.4) })),
    zoomOut: (): void => setView((prev) => {
      const zoom = clampZoom(prev.zoom - 0.4);
      return zoom === SVG_MIN_ZOOM ? DEFAULT_CAMERA : { ...prev, zoom };
    }),
    focusOnCut: (): void => setView((prev) => centeredOnCut(prev.zoom)),
    toggleFocusCut: (): void => setView((prev) => (prev.focusCut ? DEFAULT_CAMERA : centeredOnCut(prev.zoom))),
    resetView: (): void => setView(DEFAULT_CAMERA),
    panBy: (dx: number, dy: number): void =>
      setView((prev) => ({ ...prev, pan: { x: prev.pan.x + dx, y: prev.pan.y + dy } })),
  };
}

interface SvgViewportHandlers {
  readonly onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerCancel: () => void;
  readonly onPointerLeave: () => void;
  readonly onDoubleClick: (e: MouseEvent<HTMLDivElement>) => void;
}

export function useSvgViewportHandlers(props: ButcherStageProps, baseViewBox: string, cam: SvgCameraState): SvgViewportHandlers {
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, movedPx: 0 });
  const cancel = (): void => {
    dragRef.current.active = false;
    if (props.hoveredCutId !== null) props.onHoverCut(null);
  };
  return {
    onPointerDown: (e): void => { dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, movedPx: 0 }; },
    onPointerMove: (e): void => {
      if (dragRef.current.active) {
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        dragRef.current.movedPx += Math.hypot(dx, dy);
        if (cam.zoom > 1.01 && dragRef.current.movedPx >= 4) {
          const rect = e.currentTarget.getBoundingClientRect();
          const [, , bw, bh] = parseSvgViewBox(baseViewBox);
          cam.panBy((-dx * (bw / cam.zoom)) / Math.max(1, rect.width), (-dy * (bh / cam.zoom)) / Math.max(1, rect.height));
        }
        return;
      }
      const hovered = cutIdFromTarget(e.target);
      if (hovered !== props.hoveredCutId) props.onHoverCut(hovered);
    },
    onPointerUp: (e): void => {
      const wasClick = dragRef.current.active && dragRef.current.movedPx < 6;
      dragRef.current.active = false;
      const picked = wasClick && cutIdFromTarget(e.target);
      if (picked) props.onSelectCut(picked);
    },
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onDoubleClick: (e): void => {
      const picked = cutIdFromTarget(e.target);
      if (picked) props.onSelectCut(picked);
      cam.focusOnCut();
    },
  };
}
