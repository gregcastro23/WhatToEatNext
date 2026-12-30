"use client";

/**
 * Interactive 3D perspective-projected SVG stage for one planet's free-body
 * diagram. Supports drag-to-orbit pointer controls (touchAction: pan-y so
 * vertical page scrolling stays natural on phones), keyboard orbiting,
 * painter's-algorithm depth sorting around the lit central planet sphere,
 * vertical drop-stems onto the ecliptic floor, and de-crowded callout pills.
 */

import { useEffect, useId, useRef, type JSX, type PointerEvent } from "react";
import type { PlanetFBD } from "@/calculations/planetaryFBD";
import {
  FBD_CAMERA_PRESETS,
  FBD_RESULTANT_BADGE,
  FBD_VIEWPORT,
  clampCameraState,
  type FBDCameraState,
  type ProjectedFBDScene,
  type ProjectedFBDVector,
  type RingSegment3D,
} from "./fbd3dProjection";
import { ESMS_GLYPHS, fbdVectorColor } from "./fbdStyleHelpers";
import { planetColor, planetGlyph } from "./planetColors";

interface Arrowhead3DProps {
  readonly x: number;
  readonly y: number;
  readonly angleDeg: number;
  readonly color: string;
  readonly open?: boolean;
  readonly size?: number;
}

function Arrowhead3D({ x, y, angleDeg, color, open = false, size = 7 }: Arrowhead3DProps): JSX.Element {
  const rad = (angleDeg * Math.PI) / 180;
  const bx = Math.cos(rad);
  const by = -Math.sin(rad);
  const sx = -by;
  const sy = bx;
  const p1 = `${x - bx * size + sx * size * 0.56},${y - by * size + sy * size * 0.56}`;
  const p2 = `${x - bx * size - sx * size * 0.56},${y - by * size - sy * size * 0.56}`;
  return <polygon points={`${x},${y} ${p1} ${p2}`} fill={open ? "none" : color} stroke={color} strokeWidth={open ? 1.2 : 0} />;
}

function RingSegments({ segs, stroke, width, opacity, dash }: { readonly segs: readonly RingSegment3D[]; readonly stroke: string; readonly width: number; readonly opacity: number; readonly dash?: string }): JSX.Element {
  return (
    <g>
      {segs.map((s, idx) => (
        <line key={idx} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={stroke} strokeWidth={width} opacity={opacity} strokeDasharray={dash} />
      ))}
    </g>
  );
}

function VectorArrow3D({ item, signElement, activeId, onSelect }: { readonly item: ProjectedFBDVector; readonly signElement: string; readonly activeId: string | null; readonly onSelect: (id: string | null) => void }): JSX.Element {
  const color = fbdVectorColor(item.vector, signElement);
  const isActive = activeId === item.vector.id;
  const dimmed = activeId !== null && !isActive;
  const applying = item.vector.aspect?.kinematics?.applying === true;
  const separating = item.vector.aspect?.kinematics?.state === "separating";
  const depthAlpha = Math.max(0.55, Math.min(1, 0.78 + item.tip2d.depth * 0.28));
  const hasElevation = Math.abs(item.worldTip.z) > 0.04;
  return (
    <g
      opacity={dimmed ? 0.28 : isActive ? 1 : depthAlpha}
      style={{ cursor: "pointer" }}
      onMouseEnter={(): void => onSelect(item.vector.id)}
      onMouseLeave={(): void => onSelect(isActive ? null : activeId)}
      onClick={(): void => onSelect(isActive ? null : item.vector.id)}
    >
      {hasElevation && (
        <>
          <line x1={item.tip2d.x} y1={item.tip2d.y} x2={item.floor2d.x} y2={item.floor2d.y} stroke={color} strokeWidth={0.9} strokeDasharray="2,2.5" opacity={0.48} />
          <circle cx={item.floor2d.x} cy={item.floor2d.y} r={2} fill={color} opacity={0.42} />
        </>
      )}
      <line
        x1={item.base2d.x}
        y1={item.base2d.y}
        x2={item.tip2d.x}
        y2={item.tip2d.y}
        stroke={color}
        strokeWidth={isActive ? 2.6 : item.isMinorAspect ? 1.25 : 1.75}
        strokeDasharray={item.vector.kind === "momentum" ? "4,3" : item.isMinorAspect ? "3,2" : undefined}
      />
      <Arrowhead3D
        x={applying ? item.base2d.x : item.tip2d.x}
        y={applying ? item.base2d.y : item.tip2d.y}
        angleDeg={applying ? item.dirAngleDeg + 180 : item.dirAngleDeg}
        color={color}
        open={separating}
        size={isActive ? 8.5 : 7}
      />
    </g>
  );
}

function LabelPill3D({ item, signElement, activeId, onSelect }: { readonly item: ProjectedFBDVector; readonly signElement: string; readonly activeId: string | null; readonly onSelect: (id: string | null) => void }): JSX.Element {
  const color = fbdVectorColor(item.vector, signElement);
  const { labelBox } = item;
  const isActive = activeId === item.vector.id;
  const dimmed = activeId !== null && !isActive;
  const halfW = labelBox.width / 2;
  const halfH = labelBox.height / 2;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${item.vector.label} (${item.stratumLabel}): ${item.vector.detail}`}
      opacity={dimmed ? 0.35 : 1}
      className="fbd-label-pill"
      style={{ cursor: "pointer" }}
      onMouseEnter={(): void => onSelect(item.vector.id)}
      onMouseLeave={(): void => onSelect(isActive ? null : activeId)}
      onFocus={(): void => onSelect(item.vector.id)}
      onBlur={(): void => onSelect(isActive ? null : activeId)}
      onClick={(): void => onSelect(isActive ? null : item.vector.id)}
      onKeyDown={(e): void => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(isActive ? null : item.vector.id);
        }
      }}
    >
      {labelBox.displaced && <line x1={labelBox.tipX} y1={labelBox.tipY} x2={labelBox.x} y2={labelBox.y} stroke={color} strokeWidth={0.75} opacity={0.55} />}
      <rect
        x={labelBox.x - halfW}
        y={labelBox.y - halfH}
        width={labelBox.width}
        height={labelBox.height}
        rx={4}
        fill={isActive ? "rgba(28, 22, 42, 0.96)" : "rgba(12, 11, 18, 0.88)"}
        stroke={color}
        strokeWidth={isActive ? 1.4 : 0.75}
        strokeOpacity={isActive ? 1 : 0.55}
      />
      <text x={labelBox.x} y={item.countdown ? labelBox.y - 4.2 : labelBox.y} textAnchor="middle" dominantBaseline="central" fontSize={7.2} fill={color} style={{ fontFamily: "var(--f-mono)", letterSpacing: "0.04em", userSelect: "none" }}>
        {item.vector.label}
      </text>
      {item.countdown && (
        <text x={labelBox.x} y={labelBox.y + 5.6} textAnchor="middle" dominantBaseline="central" fontSize={5.8} fill="var(--fg-dim)" opacity={0.8} style={{ fontFamily: "var(--f-mono)", userSelect: "none" }}>
          {item.countdown}
        </text>
      )}
    </g>
  );
}

function ResultantVector3D({ fbd, scene, glowId }: { readonly fbd: PlanetFBD; readonly scene: ProjectedFBDScene; readonly glowId: string }): JSX.Element {
  return (
    <g>
      <line x1={scene.origin2d.x} y1={scene.origin2d.y} x2={scene.resultantFloor.x} y2={scene.resultantFloor.y} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3,3" opacity={0.45} />
      <line x1={scene.resultantFloor.x} y1={scene.resultantFloor.y} x2={scene.resultantTip.x} y2={scene.resultantTip.y} stroke="var(--accent)" strokeWidth={1.1} strokeDasharray="2,2" opacity={0.62} />
      <circle cx={scene.resultantFloor.x} cy={scene.resultantFloor.y} r={2.6} fill="var(--accent)" opacity={0.55} />
      <line x1={scene.origin2d.x} y1={scene.origin2d.y} x2={scene.resultantTip.x} y2={scene.resultantTip.y} stroke="var(--accent)" strokeWidth={3.2} strokeLinecap="round" filter={`url(#${glowId})`} />
      <Arrowhead3D x={scene.resultantTip.x} y={scene.resultantTip.y} angleDeg={scene.resultantAngleDeg} color="var(--accent)" size={9.5} />
      <rect x={scene.resultantLabelPos.x - FBD_RESULTANT_BADGE.halfW} y={scene.resultantLabelPos.y - FBD_RESULTANT_BADGE.halfH} width={FBD_RESULTANT_BADGE.width} height={FBD_RESULTANT_BADGE.height} rx={FBD_RESULTANT_BADGE.halfH} fill="rgba(22, 16, 36, 0.94)" stroke="var(--accent)" strokeWidth={1.1} />
      <text x={scene.resultantLabelPos.x} y={scene.resultantLabelPos.y} textAnchor="middle" dominantBaseline="central" fontSize={7.8} fill="var(--accent)" style={{ fontFamily: "var(--f-mono)", letterSpacing: "0.08em", fontWeight: 700, userSelect: "none" }}>
        {ESMS_GLYPHS[fbd.resultant.dominant]} {fbd.resultant.dominant.toUpperCase()}
      </text>
    </g>
  );
}

function PlanetSphere3D({ fbd, origin, sphereGradId }: { readonly fbd: PlanetFBD; readonly origin: { readonly x: number; readonly y: number }; readonly sphereGradId: string }): JSX.Element {
  const color = planetColor(fbd.planet);
  return (
    <g>
      <circle cx={origin.x} cy={origin.y} r={19} fill="none" stroke={color} strokeWidth={0.7} opacity={0.32} />
      <circle cx={origin.x} cy={origin.y} r={15.5} fill={`url(#${sphereGradId})`} stroke={color} strokeWidth={1.3} />
      <text x={origin.x} y={origin.y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={14} fill="#ffffff" style={{ userSelect: "none" }}>
        {planetGlyph(fbd.planet)}
      </text>
    </g>
  );
}

export interface PlanetFBDStageSvgProps {
  readonly fbd: PlanetFBD;
  readonly scene: ProjectedFBDScene;
  readonly camera: FBDCameraState;
  readonly activeId: string | null;
  readonly onSelectVector: (id: string | null) => void;
  readonly onCameraChange: (next: FBDCameraState) => void;
}

export function PlanetFBDStageSvg({ fbd, scene, camera, activeId, onSelectVector, onCameraChange }: PlanetFBDStageSvgProps): JSX.Element {
  const uid = useId().replace(/:/g, "");
  const sphereGradId = `fbd-sphere-${uid}`;
  const glowId = `fbd-glow-${uid}`;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  const onCameraChangeRef = useRef(onCameraChange);
  onCameraChangeRef.current = onCameraChange;
  const color = planetColor(fbd.planet);
  const allVectors = [...scene.backVectors, ...scene.frontVectors];

  useEffect((): (() => void) => {
    const el = stageRef.current;
    if (!el) return (): void => undefined;
    const onKey = (e: KeyboardEvent): void => {
      if (e.target !== el) return;
      const cur = cameraRef.current;
      const delta: Record<string, FBDCameraState> = {
        ArrowLeft: { ...cur, yawDeg: cur.yawDeg - 8 },
        ArrowRight: { ...cur, yawDeg: cur.yawDeg + 8 },
        ArrowUp: { ...cur, pitchDeg: cur.pitchDeg + 6 },
        ArrowDown: { ...cur, pitchDeg: cur.pitchDeg - 6 },
        "+": { ...cur, zoom: cur.zoom + 0.1 },
        "=": { ...cur, zoom: cur.zoom + 0.1 },
        "-": { ...cur, zoom: cur.zoom - 0.1 },
        "0": FBD_CAMERA_PRESETS.iso.camera,
      };
      const next = delta[e.key];
      if (!next) return;
      e.preventDefault();
      onCameraChangeRef.current(clampCameraState(next));
    };
    el.addEventListener("keydown", onKey);
    return (): void => el.removeEventListener("keydown", onKey);
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>): void => {
    dragRef.current = { active: true, x: e.clientX, y: e.clientY, yaw: camera.yawDeg, pitch: camera.pitchDeg };
  };
  const handlePointerMove = (e: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;
    if (!drag?.active) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 3) return;
    onCameraChange(clampCameraState({ yawDeg: drag.yaw + dx * 0.45, pitchDeg: drag.pitch + (e.pointerType === "touch" ? 0 : dy * 0.35), zoom: camera.zoom }));
  };
  const handlePointerEnd = (): void => { dragRef.current = null; };

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="application"
      aria-roledescription="3D orbit stage"
      aria-label={`Interactive 3D free-body diagram for ${fbd.planet}. Drag or use arrow keys to orbit; plus or minus to zoom; 0 to reset.`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="rounded-xl border border-white/10 bg-[#08070d]/90 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
      style={{ position: "relative", touchAction: "pan-y", cursor: "grab", overflow: "hidden" }}
    >
      <svg viewBox={`0 0 ${FBD_VIEWPORT.width} ${FBD_VIEWPORT.height}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <defs>
          <radialGradient id={sphereGradId} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="28%" stopColor={color} stopOpacity="0.95" />
            <stop offset="100%" stopColor="#120f1c" stopOpacity="1" />
          </radialGradient>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <line x1={scene.zAxisBottom.x} y1={scene.zAxisBottom.y} x2={scene.zAxisTop.x} y2={scene.zAxisTop.y} stroke="var(--line)" strokeWidth={1} strokeDasharray="3,3" />
        <text x={scene.zAxisTop.x} y={scene.zAxisTop.y - 8} textAnchor="middle" fontSize={6.5} fill="var(--fg-mute)" style={{ fontFamily: "var(--f-mono)", letterSpacing: "0.08em" }}>+Z SIGN / LIFT</text>
        <text x={scene.zAxisBottom.x} y={scene.zAxisBottom.y + 10} textAnchor="middle" fontSize={6.5} fill="var(--fg-mute)" style={{ fontFamily: "var(--f-mono)", letterSpacing: "0.08em" }}>−Z SECT / DRAG</text>

        <RingSegments segs={scene.upperStratumRing} stroke="var(--accent-2)" width={0.6} opacity={0.18} dash="2,4" />
        <RingSegments segs={scene.lowerStratumRing} stroke="#4ecdc4" width={0.6} opacity={0.18} dash="2,4" />
        <RingSegments segs={scene.backRingSegments} stroke="var(--fg-mute)" width={0.95} opacity={0.28} />
        {scene.backVectors.map((item) => <VectorArrow3D key={item.vector.id} item={item} signElement={fbd.signElement} activeId={activeId} onSelect={onSelectVector} />)}

        <PlanetSphere3D fbd={fbd} origin={scene.origin2d} sphereGradId={sphereGradId} />

        <RingSegments segs={scene.frontRingSegments} stroke="var(--fg-dim)" width={1.15} opacity={0.5} />
        <RingSegments segs={scene.focusArcSegments} stroke="var(--accent-2)" width={2} opacity={0.72} />
        {scene.eclipticTicks.map((t) => (
          <line key={t.angleDeg} x1={t.inner.x} y1={t.inner.y} x2={t.outer.x} y2={t.outer.y} stroke={t.major ? "var(--fg-dim)" : "var(--fg-mute)"} strokeWidth={t.major ? 1.1 : 0.65} opacity={t.major ? 0.62 : 0.32} />
        ))}
        <text x={scene.aheadMarker.x} y={scene.aheadMarker.y} textAnchor="middle" dominantBaseline="central" fontSize={6.4} fill="var(--accent-2)" style={{ fontFamily: "var(--f-mono)" }}>0°</text>
        <text x={scene.oppositeMarker.x} y={scene.oppositeMarker.y} textAnchor="middle" dominantBaseline="central" fontSize={6.4} fill="var(--fg-mute)" style={{ fontFamily: "var(--f-mono)" }}>180°</text>

        {scene.frontVectors.map((item) => <VectorArrow3D key={item.vector.id} item={item} signElement={fbd.signElement} activeId={activeId} onSelect={onSelectVector} />)}
        <ResultantVector3D fbd={fbd} scene={scene} glowId={glowId} />
        {allVectors.map((item) => <LabelPill3D key={`lbl-${item.vector.id}`} item={item} signElement={fbd.signElement} activeId={activeId} onSelect={onSelectVector} />)}
      </svg>
      <div className="t-mono pointer-events-none" style={{ position: "absolute", right: 10, bottom: 7, fontSize: 6.5, color: "var(--fg-mute)", letterSpacing: "0.08em", opacity: 0.72 }}>
        YAW {camera.yawDeg.toFixed(0)}° · PITCH {camera.pitchDeg.toFixed(0)}° · DRAG TO ORBIT
      </div>
    </div>
  );
}
