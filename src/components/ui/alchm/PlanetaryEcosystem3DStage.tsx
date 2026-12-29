"use client";

/**
 * Single-canvas Three.js 3D Planetary Force Observatory.
 * Renders all 10 planets on the 3D ecliptic torus with +Y teal harmonious
 * aspect arches, -Y ember challenging aspect arches, and violet ESMS spires.
 * Automatically degrades to `PlanetaryEcosystemFallbackSvg` when WebGL is
 * unavailable or toggled off, and disposes all GPU resources on unmount.
 */

import { useEffect, useRef, useState, type JSX, type PointerEvent, type WheelEvent } from "react";
import * as THREE from "three";
import type { PlanetFBD } from "@/calculations/planetaryFBD";
import { PlanetaryEcosystemFallbackSvg } from "./PlanetaryEcosystemFallbackSvg";
import { createEcosystemSceneRig, disposeEcosystemSceneRig, pickPlanetAtNdc, releaseEcosystemRenderer, syncEcosystemRigVisibility, type EcosystemSceneRig } from "./planetaryEcosystemScene";
import { planetColor, planetGlyph } from "./planetColors";
import type { FBDCameraState } from "./fbd3dProjection";

type ObsPresetId = "obs" | "top" | "vault";
const OBS_PRESETS: Record<ObsPresetId, { readonly label: string; readonly yaw: number; readonly pitch: number; readonly dist: number }> = {
  obs: { label: "Observatory 3D", yaw: -0.52, pitch: 0.48, dist: 12.6 },
  top: { label: "Top Ecliptic", yaw: 0, pitch: 1.44, dist: 13.8 },
  vault: { label: "Side Vault", yaw: -0.22, pitch: 0.14, dist: 12.2 },
};

function canCreateWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2") ?? document.createElement("canvas").getContext("webgl");
    return gl !== null;
  } catch { return false; }
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function chipCls(active: boolean): string {
  return ["t-mono rounded-md border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2", active ? "border-amber-400/70 bg-amber-400/15 text-amber-200" : "border-white/15 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white"].join(" ");
}

export interface PlanetaryEcosystem3DStageProps {
  readonly fbds: readonly PlanetFBD[];
  readonly selectedPlanet: string | null;
  readonly onSelectPlanet: (planet: string | null) => void;
  readonly onJumpToCard: (planet: string) => void;
}

export function PlanetaryEcosystem3DStage({ fbds, selectedPlanet, onSelectPlanet, onJumpToCard }: PlanetaryEcosystem3DStageProps): JSX.Element {
  const [webglOk, setWebglOk] = useState(false);
  const [forceVector, setForceVector] = useState(false);
  const [orbiting, setOrbiting] = useState(true);
  const [showMajors, setShowMajors] = useState(true);
  const [showMinors, setShowMinors] = useState(true);
  const [showSpires, setShowSpires] = useState(true);
  const [preset, setPreset] = useState<ObsPresetId>("obs");
  const [fallbackCam, setFallbackCam] = useState<FBDCameraState>({ yawDeg: -28, pitchDeg: 32, zoom: 1 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rigRef = useRef<EcosystemSceneRig | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const stateRef = useRef({ yaw: OBS_PRESETS.obs.yaw, pitch: OBS_PRESETS.obs.pitch, dist: OBS_PRESETS.obs.dist, orbiting: true, dragging: false });
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: number } | null>(null);

  useEffect((): void => {
    setWebglOk(canCreateWebGL());
    if (prefersReducedMotion()) setOrbiting(false);
  }, []);

  useEffect((): void => { stateRef.current.orbiting = orbiting; }, [orbiting]);

  useEffect((): void => {
    if (rigRef.current) syncEcosystemRigVisibility(rigRef.current, { showMajors, showMinors, showSpires, selectedPlanet });
  }, [showMajors, showMinors, showSpires, selectedPlanet]);

  useEffect((): (() => void) => {
    const canvas = canvasRef.current;
    if (!webglOk || forceVector || !canvas) return (): void => undefined;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const key = new THREE.DirectionalLight(0xffe7c2, 1.15);
    key.position.set(8, 12, 10);
    scene.add(key);
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    camRef.current = camera;
    const rig = createEcosystemSceneRig(fbds);
    rigRef.current = rig;
    syncEcosystemRigVisibility(rig, { showMajors, showMinors, showSpires, selectedPlanet });
    scene.add(rig.root);

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const onLost = (e: Event): void => { e.preventDefault(); setForceVector(true); };
    canvas.addEventListener("webglcontextlost", onLost);

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (stateRef.current.orbiting && !stateRef.current.dragging) stateRef.current.yaw += dt * 0.11;
      const { yaw, pitch, dist } = stateRef.current;
      camera.position.set(dist * Math.cos(pitch) * Math.sin(yaw), dist * Math.sin(pitch), dist * Math.cos(pitch) * Math.cos(yaw));
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return (): void => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      disposeEcosystemSceneRig(rig);
      rigRef.current = null;
      camRef.current = null;
      releaseEcosystemRenderer(renderer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglOk, forceVector, fbds]);

  const applyPreset = (id: ObsPresetId): void => {
    setPreset(id);
    stateRef.current = { ...stateRef.current, yaw: OBS_PRESETS[id].yaw, pitch: OBS_PRESETS[id].pitch, dist: OBS_PRESETS[id].dist };
    setFallbackCam({ yawDeg: (OBS_PRESETS[id].yaw * 180) / Math.PI, pitchDeg: (OBS_PRESETS[id].pitch * 180) / Math.PI, zoom: 1 });
  };
  const onDown = (e: PointerEvent<HTMLDivElement>): void => {
    stateRef.current.dragging = true;
    dragRef.current = { x: e.clientX, y: e.clientY, yaw: stateRef.current.yaw, pitch: stateRef.current.pitch, moved: 0 };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved = Math.hypot(dx, dy);
    stateRef.current.yaw = d.yaw - dx * 0.007;
    stateRef.current.pitch = Math.max(-0.4, Math.min(1.48, d.pitch + dy * 0.006));
    if (!webglOk || forceVector) setFallbackCam((prev) => ({ yawDeg: (stateRef.current.yaw * 180) / Math.PI, pitchDeg: (stateRef.current.pitch * 180) / Math.PI, zoom: prev.zoom }));
  };
  const onUp = (e: PointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current;
    stateRef.current.dragging = false;
    dragRef.current = null;
    if (!d || d.moved > 6 || !canvasRef.current || !camRef.current || !rigRef.current || forceVector || !webglOk) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const hit = pickPlanetAtNdc(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1, camRef.current, rigRef.current);
    if (hit) onSelectPlanet(hit === selectedPlanet ? null : hit);
  };
  const onWheel = (e: WheelEvent<HTMLDivElement>): void => {
    stateRef.current.dist = Math.max(7.2, Math.min(20, stateRef.current.dist + e.deltaY * 0.01));
  };

  return (
    <div className="alchm-panel" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <div className="t-tag">3D PLANETARY FORCE OBSERVATORY</div>
          <p className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)", marginTop: 2 }}>
            +Y Teal Harmony Vault · −Y Ember Tension Vault · Violet ESMS Spires
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {(["obs", "top", "vault"] as const).map((id) => <button key={id} type="button" aria-pressed={preset === id} onClick={(): void => applyPreset(id)} className={chipCls(preset === id)}>{OBS_PRESETS[id].label}</button>)}
          <button type="button" aria-pressed={orbiting} onClick={(): void => setOrbiting((v) => !v)} className={chipCls(orbiting)}>{orbiting ? "Pause Orbit" : "Auto-Orbit"}</button>
          {webglOk && <button type="button" aria-pressed={forceVector} onClick={(): void => setForceVector((v) => !v)} className={chipCls(forceVector)}>{forceVector ? "WebGL 3D" : "Vector 3D"}</button>}
        </div>
      </div>

      <div style={{ position: "relative", height: 390, borderRadius: 12, overflow: "hidden", border: "1px solid var(--line)", background: "radial-gradient(circle at 50% 45%, rgba(62,48,96,0.28), rgba(8,7,14,0.96))", cursor: "grab", touchAction: "pan-y" }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
        {webglOk && !forceVector ? <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} aria-label="Interactive 3D WebGL Planetary Force Observatory" /> : <PlanetaryEcosystemFallbackSvg fbds={fbds} camera={fallbackCam} showMajors={showMajors} showMinors={showMinors} showSpires={showSpires} selectedPlanet={selectedPlanet} onSelectPlanet={onSelectPlanet} />}
        <div className="t-mono pointer-events-none" style={{ position: "absolute", left: 12, bottom: 10, fontSize: 9, color: "var(--fg-mute)", letterSpacing: "0.08em" }}>
          {webglOk && !forceVector ? "WEBGL 3D · DRAG TO ORBIT · SCROLL TO ZOOM · CLICK PLANET" : "VECTOR 3D · DRAG TO ORBIT · CLICK PLANET"}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          <button type="button" aria-pressed={showMajors} onClick={(): void => setShowMajors((v) => !v)} className={chipCls(showMajors)}>Major Arches</button>
          <button type="button" aria-pressed={showMinors} onClick={(): void => setShowMinors((v) => !v)} className={chipCls(showMinors)}>Minor Arches</button>
          <button type="button" aria-pressed={showSpires} onClick={(): void => setShowSpires((v) => !v)} className={chipCls(showSpires)}>ESMS Spires</button>
        </div>
        {selectedPlanet && (
          <button type="button" onClick={(): void => onJumpToCard(selectedPlanet)} className={chipCls(true)}>
            Jump to {selectedPlanet} 3D Card ↓
          </button>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <button type="button" aria-pressed={selectedPlanet === null} onClick={(): void => onSelectPlanet(null)} className={chipCls(selectedPlanet === null)}>All Sky</button>
        {fbds.map((f) => (
          <button key={f.planet} type="button" aria-pressed={selectedPlanet === f.planet} onClick={(): void => onSelectPlanet(selectedPlanet === f.planet ? null : f.planet)} className={chipCls(selectedPlanet === f.planet)} style={{ color: selectedPlanet === f.planet ? undefined : planetColor(f.planet) }}>
            {planetGlyph(f.planet)} {f.planet}
          </button>
        ))}
      </div>
    </div>
  );
}

export default PlanetaryEcosystem3DStage;
