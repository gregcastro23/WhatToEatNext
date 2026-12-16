"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import * as THREE from "three";
import { BUTCHER_CAMERA_FRAMINGS } from "@/lib/butcher/stage/cameraFramings";
import { createCarcassRig, disposeCarcassRig, getCutWorldPosition } from "@/lib/butcher/stage/carcassAvatar3d";
import { getFabricationCamera } from "@/lib/butcher/stage/fabricationMotion";
import { type DragState, type StageMutableRefs, mountButcherWebGLStage, syncCarcassRigOverlay } from "./stageLoop";
import { useStagePointerHandlers, type StagePointerHandlers } from "./stagePointerInteractions";
import type { ButcherStageProps } from "./stageTypes";

/**
 * React hook owning WebGL capability probing, camera refs, zoom/focus controls,
 * lifecycle effects, and pointer orbit/knife-slicing interactions.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/useStageRuntime.ts
 */

export const STAGE_3D_MIN_ZOOM = 0.6;
export const STAGE_3D_MAX_ZOOM = 2.5;

export interface ButcherStageRuntime {
  readonly webglSupported: boolean;
  readonly forceSvg: boolean;
  readonly setForceSvg: Dispatch<SetStateAction<boolean>>;
  readonly motionPaused: boolean;
  readonly setMotionPaused: Dispatch<SetStateAction<boolean>>;
  readonly zoomScale: number;
  readonly focusCut: boolean;
  readonly canResetView: boolean;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly toggleFocusCut: () => void;
  readonly resetView: () => void;
  readonly wrapRef: RefObject<HTMLDivElement | null>;
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly boardLabelsRef: RefObject<HTMLDivElement | null>;
  readonly pointerHandlers: StagePointerHandlers;
}

export function clampStage3dZoom(next: number): number {
  if (!Number.isFinite(next)) return 1;
  return Math.round(Math.min(STAGE_3D_MAX_ZOOM, Math.max(STAGE_3D_MIN_ZOOM, next)) * 100) / 100;
}

export function canCreateWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return false;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2", { alpha: true, antialias: true }) ?? probe.getContext("webgl", { alpha: true, antialias: true });
    return gl !== null;
  } catch {
    return false;
  }
}

function initialReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const INITIAL_DRAG: DragState = { active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, movedPx: 0, slicingDrag: false };
const DEFAULT_PITCH = 0.08;
const FOCUS_ZOOM = 1.65;
const DEFAULT_VIEW = { zoomScale: 1, focusCut: false };

interface StageRefsBundle extends StageMutableRefs {
  readonly wrapRef: RefObject<HTMLDivElement | null>;
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly boardLabelsRef: RefObject<HTMLDivElement | null>;
  readonly zoomScaleRef: { current: number };
}

function useStageCameraRefs(props: ButcherStageProps, motionPaused: boolean, zoomScale: number): StageRefsBundle {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardLabelsRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<THREE.Group | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const pausedRef = useRef(motionPaused);
  pausedRef.current = motionPaused;
  const zoomScaleRef = useRef<number>(zoomScale);
  zoomScaleRef.current = zoomScale;

  const base = BUTCHER_CAMERA_FRAMINGS["whole-carcass"];
  const camFromPos = useRef(new THREE.Vector3(...base.pos));
  const camToPos = useRef(new THREE.Vector3(...base.pos));
  const camCurrPos = useRef(new THREE.Vector3(...base.pos));
  const camFromLook = useRef(new THREE.Vector3(...base.lookAt));
  const camToLook = useRef(new THREE.Vector3(...base.lookAt));
  const camCurrLook = useRef(new THREE.Vector3(...base.lookAt));
  const camFromFov = useRef<number>(base.fov);
  const camToFov = useRef<number>(base.fov);
  const camTransElapsed = useRef<number>(0.48);
  const orbitYawRef = useRef<number>(0);
  const orbitPitchRef = useRef<number>(DEFAULT_PITCH);
  const pointerXRef = useRef<number>(0);
  const pointerYRef = useRef<number>(0);
  const dragStateRef = useRef<DragState>({ ...INITIAL_DRAG });

  return {
    wrapRef, canvasRef, boardLabelsRef, rigRef, sceneRef, cameraRef, propsRef, pausedRef, zoomScaleRef,
    camFromPos, camToPos, camCurrPos, camFromLook, camToLook, camCurrLook,
    camFromFov, camToFov, camTransElapsed, orbitYawRef, orbitPitchRef, pointerXRef, pointerYRef, dragStateRef,
  };
}

function useStageRigAndCameraSync(props: ButcherStageProps, refs: StageRefsBundle, forceSvg: boolean, webglSupported: boolean, motionPaused: boolean, focusCut: boolean): void {
  useEffect(() => {
    const scene = refs.sceneRef.current;
    if (!scene || forceSvg || !webglSupported) return;
    if (refs.rigRef.current) { scene.remove(refs.rigRef.current); disposeCarcassRig(refs.rigRef.current); refs.rigRef.current = null; }
    const nextRig = createCarcassRig(props.speciesId);
    syncCarcassRigOverlay(nextRig, refs.propsRef.current);
    scene.add(nextRig);
    refs.rigRef.current = nextRig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.speciesId, forceSvg, webglSupported]);

  useEffect(() => {
    if (refs.rigRef.current) syncCarcassRigOverlay(refs.rigRef.current, props);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.explodeFactor, props.colorMode, props.selectedCutId, props.hoveredCutId, props.targetCutId, props.fabrication, props.showSlicePlane, props.sliceAngleDeg, props.showBoneLandmarks]);

  useEffect(() => {
    if (forceSvg || !webglSupported) return;
    const rig = refs.rigRef.current;
    const block = rig && props.fabrication && !focusCut ? getFabricationCamera(rig) : undefined;
    const spec = block ?? BUTCHER_CAMERA_FRAMINGS[props.framing];
    const aimCut = !block && (props.framing === "butcher-block-slice" || focusCut);
    const look = (aimCut && rig ? getCutWorldPosition(rig, props.selectedCutId) : null) ?? spec.lookAt;
    refs.camFromPos.current.copy(refs.camCurrPos.current);
    refs.camFromLook.current.copy(refs.camCurrLook.current);
    refs.camFromFov.current = refs.cameraRef.current ? refs.cameraRef.current.fov : refs.camToFov.current;
    refs.camToPos.current.set(look[0] + spec.pos[0] - spec.lookAt[0], look[1] + spec.pos[1] - spec.lookAt[1], look[2] + spec.pos[2] - spec.lookAt[2]);
    refs.camToLook.current.set(look[0], look[1], look[2]);
    refs.camToFov.current = spec.fov;
    refs.camTransElapsed.current = motionPaused ? 0.48 : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.framing, motionPaused, props.selectedCutId, props.speciesId, props.fabrication, focusCut, props.explodeFactor, forceSvg, webglSupported]);
}

function useCanvasWheelZoom(canvasRef: RefObject<HTMLCanvasElement | null>, enabled: boolean, focusCut: boolean, zoomScale: number, stepZoom: (increment: number) => void): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return undefined;
    const onWheel = (e: WheelEvent): void => {
      const engaged = document.activeElement === canvas || e.ctrlKey || e.metaKey || focusCut || Math.abs(zoomScale - 1) > 0.02;
      if (!engaged || e.deltaY === 0) return;
      e.preventDefault();
      stepZoom(e.deltaY < 0 ? 0.14 : -0.14);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return (): void => canvas.removeEventListener("wheel", onWheel);
  }, [canvasRef, enabled, focusCut, zoomScale, stepZoom]);
}

interface StageView extends Pick<ButcherStageRuntime, "zoomScale" | "focusCut" | "canResetView" | "zoomIn" | "zoomOut" | "toggleFocusCut"> {
  readonly stepZoom: (increment: number) => void;
  readonly zoomTo: (scale: number) => void;
  readonly focusOnCut: () => void;
  readonly onManualOrbit: () => void;
  readonly reset: () => void;
}

function useStageView(guiding: boolean): StageView {
  const [view, setView] = useState(DEFAULT_VIEW);
  const [orbited, setOrbited] = useState(false);
  const [previousGuiding, setPreviousGuiding] = useState(guiding);
  if (guiding !== previousGuiding) {
    setPreviousGuiding(guiding);
    setView(DEFAULT_VIEW);
    setOrbited(false);
  }
  const stepZoom = useCallback((increment: number): void =>
    setView((prev) => ({ ...prev, zoomScale: clampStage3dZoom(prev.zoomScale + increment) })), []);
  const zoomTo = (scale: number): void =>
    setView((prev) => ({ ...prev, zoomScale: clampStage3dZoom(scale) }));
  const zoomIn = (): void => stepZoom(0.25);
  const zoomOut = (): void => stepZoom(-0.25);
  const focusOnCut = (): void =>
    setView((prev) => ({ focusCut: true, zoomScale: Math.max(FOCUS_ZOOM, prev.zoomScale) }));
  const toggleFocusCut = (): void =>
    setView((prev) => (prev.focusCut ? DEFAULT_VIEW : { focusCut: true, zoomScale: Math.max(FOCUS_ZOOM, prev.zoomScale) }));
  const reset = (): void => {
    setView(DEFAULT_VIEW);
    setOrbited(false);
  };
  const canResetView = orbited || view.focusCut || Math.abs(view.zoomScale - 1) > 0.01;
  return { ...view, canResetView, stepZoom, zoomTo, zoomIn, zoomOut, focusOnCut, toggleFocusCut, reset, onManualOrbit: () => setOrbited(true) };
}

export function useButcherStageRuntime(props: ButcherStageProps): ButcherStageRuntime {
  const [webglSupported] = useState<boolean>(canCreateWebGL);
  const [forceSvg, setForceSvg] = useState<boolean>(false);
  const [motionPaused, setMotionPaused] = useState<boolean>(initialReducedMotion);
  const guiding = props.fabrication !== undefined;
  const { zoomScale, focusCut, canResetView, stepZoom, zoomTo, zoomIn, zoomOut, focusOnCut, toggleFocusCut, reset, onManualOrbit } = useStageView(guiding);
  const refs = useStageCameraRefs(props, motionPaused, zoomScale);
  const { orbitPitchRef, orbitYawRef, pointerXRef, pointerYRef } = refs;
  const resetOrbit = useCallback((): void => {
    orbitYawRef.current = 0;
    orbitPitchRef.current = DEFAULT_PITCH;
    pointerXRef.current = 0;
    pointerYRef.current = 0;
  }, [orbitPitchRef, orbitYawRef, pointerXRef, pointerYRef]);

  useEffect(() => { if (guiding) resetOrbit(); }, [guiding, resetOrbit]);
  useEffect(() => {
    if (!webglSupported || forceSvg || !refs.canvasRef.current || !refs.wrapRef.current) return undefined;
    return mountButcherWebGLStage(refs.canvasRef.current, refs.wrapRef.current, refs, () => setForceSvg(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglSupported, forceSvg]);

  const resetView = (): void => {
    reset();
    resetOrbit();
  };
  useStageRigAndCameraSync(props, refs, forceSvg, webglSupported, motionPaused, focusCut);
  useCanvasWheelZoom(refs.canvasRef, webglSupported && !forceSvg, focusCut, zoomScale, stepZoom);

  const pointerHandlers = useStagePointerHandlers(props, refs, { zoomIn, zoomOut, zoomTo, toggleFocusCut, resetView, focusOnCut, onManualOrbit });

  return {
    webglSupported, forceSvg, setForceSvg, motionPaused, setMotionPaused,
    zoomScale, focusCut, canResetView, zoomIn, zoomOut, toggleFocusCut, resetView,
    wrapRef: refs.wrapRef, canvasRef: refs.canvasRef, boardLabelsRef: refs.boardLabelsRef, pointerHandlers,
  };
}
