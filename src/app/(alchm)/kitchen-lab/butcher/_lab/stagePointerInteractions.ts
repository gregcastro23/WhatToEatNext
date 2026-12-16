"use client";

import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { Raycaster, Vector2 } from "three";
import { pickCutAtClientPoint, type StageMutableRefs } from "./stageLoop";
import type { ButcherStageProps } from "./stageTypes";

export interface StagePointerHandlers {
  readonly onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerUp: (e: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerCancel: (e: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerLeave: (e: PointerEvent<HTMLCanvasElement>) => void;
  readonly onDoubleClick: (e: MouseEvent<HTMLCanvasElement>) => void;
  readonly onKeyDown: (e: KeyboardEvent<HTMLCanvasElement>) => void;
}

interface StagePointerRefs extends Pick<StageMutableRefs,
  "cameraRef" | "rigRef" | "dragStateRef" | "orbitYawRef" | "orbitPitchRef" | "pointerXRef" | "pointerYRef"> {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly zoomScaleRef: { current: number };
}

interface StageInteractionActions {
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly zoomTo: (zoom: number) => void;
  readonly toggleFocusCut: () => void;
  readonly resetView: () => void;
  readonly focusOnCut: () => void;
  readonly onManualOrbit: () => void;
}

type PointerPoint = Pick<PointerEvent<HTMLCanvasElement>, "clientX" | "clientY">;
interface StageGesture {
  readonly touches: Map<number, PointerPoint>;
  pointerId: number | null;
  pinched: boolean;
  pinchStart: { readonly distance: number; readonly zoom: number } | null;
}

function twoTouchDistance(gesture: StageGesture): number | null {
  if (gesture.touches.size !== 2) return null;
  const [a, b] = gesture.touches.values();
  return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : null;
}

function beginTouch(gesture: StageGesture, e: PointerEvent<HTMLCanvasElement>, zoom: number): void {
  gesture.touches.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
  if (gesture.touches.size < 2) return;
  const distance = twoTouchDistance(gesture);
  gesture.pinched = true;
  gesture.pinchStart = distance ? { distance, zoom } : null;
}

function moveTouch(gesture: StageGesture, e: PointerEvent<HTMLCanvasElement>, zoom: number, zoomTo: StageInteractionActions["zoomTo"]): boolean {
  if (!gesture.touches.has(e.pointerId)) return true;
  gesture.touches.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
  if (!gesture.pinched) return false;

  const distance = twoTouchDistance(gesture);
  if (distance === null || distance === 0) return true;
  const start = gesture.pinchStart;
  if (start) zoomTo(start.zoom * distance / start.distance);
  else gesture.pinchStart = { distance, zoom };
  return true;
}

function orbitVertically(refs: StagePointerRefs, delta: number): void {
  refs.orbitPitchRef.current = Math.min(0.65, Math.max(-0.35, refs.orbitPitchRef.current + delta));
}

function dragCamera(e: PointerEvent<HTMLCanvasElement>, props: ButcherStageProps, refs: StagePointerRefs, onManualOrbit: () => void): void {
  const drag = refs.dragStateRef.current;
  const dx = e.clientX - drag.lastX;
  const dy = e.clientY - drag.lastY;
  drag.lastX = e.clientX;
  drag.lastY = e.clientY;
  drag.movedPx += Math.hypot(dx, dy);
  if (drag.slicingDrag) {
    props.onSliceAngleChange(Math.min(90, Math.max(0, Math.round(props.sliceAngleDeg + dx * 0.4))));
    return;
  }
  if (dx === 0 && dy === 0) return;
  refs.orbitYawRef.current += dx * 0.008;
  orbitVertically(refs, dy * 0.005);
  onManualOrbit();
}

function handleCameraKey(e: KeyboardEvent<HTMLCanvasElement>, props: ButcherStageProps, refs: StagePointerRefs, actions: StageInteractionActions): void {
  const { key } = e;
  if (key === "+" || key === "=") { e.preventDefault(); actions.zoomIn(); return; }
  if (key === "-" || key === "_") { e.preventDefault(); actions.zoomOut(); return; }
  if (key === "0") { e.preventDefault(); actions.resetView(); return; }
  if (key.toLowerCase() === "f") { e.preventDefault(); actions.toggleFocusCut(); return; }
  if (key === "ArrowLeft" || key === "ArrowRight") {
    e.preventDefault();
    const direction = key === "ArrowLeft" ? -1 : 1;
    if (props.showSlicePlane && e.shiftKey) {
      props.onSliceAngleChange(Math.min(90, Math.max(0, props.sliceAngleDeg + direction * 5)));
    } else {
      refs.orbitYawRef.current += direction * 0.14;
      actions.onManualOrbit();
    }
  }
  if (key === "ArrowUp" || key === "ArrowDown") {
    e.preventDefault();
    orbitVertically(refs, key === "ArrowUp" ? 0.08 : -0.08);
    actions.onManualOrbit();
  }
}

function setParallax(e: PointerEvent<HTMLCanvasElement>, refs: StagePointerRefs): void {
  const rect = e.currentTarget.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  refs.pointerXRef.current = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  refs.pointerYRef.current = ((e.clientY - rect.top) / rect.height) * 2 - 1;
}

function finishPointer(gesture: StageGesture, e: PointerEvent<HTMLCanvasElement>, refs: StagePointerRefs): boolean {
  const wasPinch = gesture.pinched;
  if (gesture.touches.delete(e.pointerId)) {
    const distance = twoTouchDistance(gesture);
    gesture.pinchStart = distance ? { distance, zoom: refs.zoomScaleRef.current } : null;
    if (gesture.touches.size === 0) gesture.pinched = false;
  }
  if (gesture.pointerId !== e.pointerId) return false;
  gesture.pointerId = null;
  refs.dragStateRef.current.active = false;
  return !wasPinch && refs.dragStateRef.current.movedPx < 6;
}

export function useStagePointerHandlers(props: ButcherStageProps, refs: StagePointerRefs, actions: StageInteractionActions): StagePointerHandlers {
  const gestureRef = useRef<StageGesture>({ touches: new Map(), pointerId: null, pinched: false, pinchStart: null });
  const raycasterRef = useRef(new Raycaster());
  const ndcVecRef = useRef(new Vector2());
  const pick = (x: number, y: number): string | null =>
    pickCutAtClientPoint({
      canvas: refs.canvasRef.current, camera: refs.cameraRef.current, rig: refs.rigRef.current,
      ndcVec: ndcVecRef.current, raycaster: raycasterRef.current, cutIds: props.fabrication?.cutIds,
    }, x, y);
  const cancel = (e: PointerEvent<HTMLCanvasElement>): void => {
    finishPointer(gestureRef.current, e, refs);
    refs.pointerXRef.current = 0;
    refs.pointerYRef.current = 0;
    if (props.hoveredCutId !== null) props.onHoverCut(null);
  };

  return {
    onPointerDown: (e): void => {
      const gesture = gestureRef.current;
      if (e.pointerType === "touch") beginTouch(gesture, e, refs.zoomScaleRef.current);
      if (e.button !== 0 || gesture.pinched || gesture.pointerId !== null) return;
      gesture.pointerId = e.pointerId;
      refs.dragStateRef.current = { active: true, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, movedPx: 0, slicingDrag: props.showSlicePlane && e.shiftKey };
    },
    onPointerMove: (e): void => {
      const gesture = gestureRef.current;
      if (e.pointerType === "touch" && moveTouch(gesture, e, refs.zoomScaleRef.current, actions.zoomTo)) return;
      if (e.pointerType !== "touch") setParallax(e, refs);
      if (gesture.pointerId === e.pointerId) { dragCamera(e, props, refs, actions.onManualOrbit); return; }
      const hovered = pick(e.clientX, e.clientY);
      if (hovered !== props.hoveredCutId) props.onHoverCut(hovered);
    },
    onPointerUp: (e): void => {
      if (!finishPointer(gestureRef.current, e, refs)) return;
      const picked = pick(e.clientX, e.clientY);
      if (picked) props.onSelectCut(picked);
    },
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onDoubleClick: (e): void => {
      const picked = pick(e.clientX, e.clientY);
      if (picked) props.onSelectCut(picked);
      if (!picked || !props.fabrication?.completedCutIds.includes(picked)) actions.focusOnCut();
    },
    onKeyDown: (e): void => handleCameraKey(e, props, refs, actions),
  };
}
