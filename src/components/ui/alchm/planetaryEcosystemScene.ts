/**
 * Pure Three.js scene rig builder for the single-canvas 3D Planetary Force
 * Observatory. Uses explicit numeric sRGB hex colors (never CSS var/oklch)
 * and deterministic geometry/material disposal for 16 GB Apple Silicon safety.
 */

import * as THREE from "three";
import type { PlanetFBD } from "@/calculations/planetaryFBD";
import { isMajorAspectType } from "./fbd3dProjection";

export const PLANET_HEX_3D: Record<string, number> = {
  Sun: 0xf59e0b,
  Moon: 0xd6cfe8,
  Mercury: 0xfcd34d,
  Venus: 0xf4a29e,
  Mars: 0xef6a5a,
  Jupiter: 0xe6a856,
  Saturn: 0x9b94a8,
  Uranus: 0x4fd1c5,
  Neptune: 0x6b7ff5,
  Pluto: 0xc05fa6,
};

export const ECLIPTIC_RING_RADIUS = 5.2;

export interface EcosystemArchInfo {
  readonly planet1: string;
  readonly planet2: string;
  readonly isMajor: boolean;
  readonly polarity: "harmonious" | "challenging" | "neutral";
  readonly strength: number;
  readonly type: string;
}

export interface EcosystemSceneRig {
  readonly root: THREE.Group;
  readonly planetMeshes: Map<string, THREE.Mesh>;
  readonly planetPositions: Map<string, THREE.Vector3>;
  readonly majorArches: THREE.Group;
  readonly minorArches: THREE.Group;
  readonly spires: THREE.Group;
  readonly archInfos: readonly EcosystemArchInfo[];
  readonly disposables: Array<{ dispose: () => void }>;
}

export function planetWorldCoords(fbds: readonly PlanetFBD[]): Map<string, THREE.Vector3> {
  const sorted = [...fbds].sort((a, b) => a.exactLongitude - b.exactLongitude);
  const map = new Map<string, THREE.Vector3>();
  let staggerStep = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    const fbd = sorted[i];
    if (!fbd) continue;
    const prev = i > 0 ? sorted[i - 1] : null;
    const nearPrev = prev ? Math.abs(fbd.exactLongitude - prev.exactLongitude) < 7 : false;
    staggerStep = nearPrev ? staggerStep + 1 : 0;
    const offset = staggerStep === 0 ? 0 : staggerStep % 2 === 1 ? 0.34 : -0.34;
    const rad = (fbd.exactLongitude * Math.PI) / 180;
    const r = ECLIPTIC_RING_RADIUS + offset;
    map.set(fbd.planet, new THREE.Vector3(r * Math.cos(rad), 0, -r * Math.sin(rad)));
  }
  return map;
}

function buildRingAndSpokes(root: THREE.Group, disposables: Array<{ dispose: () => void }>): void {
  const torusGeo = new THREE.TorusGeometry(ECLIPTIC_RING_RADIUS, 0.032, 12, 96);
  const torusMat = new THREE.MeshBasicMaterial({ color: 0x6f688a, transparent: true, opacity: 0.45 });
  const torus = new THREE.Mesh(torusGeo, torusMat);
  torus.rotation.x = Math.PI / 2;
  root.add(torus);
  disposables.push(torusGeo, torusMat);

  const innerGeo = new THREE.TorusGeometry(ECLIPTIC_RING_RADIUS * 0.56, 0.015, 8, 72);
  const innerMat = new THREE.MeshBasicMaterial({ color: 0x45405c, transparent: true, opacity: 0.28 });
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.rotation.x = Math.PI / 2;
  root.add(inner);
  disposables.push(innerGeo, innerMat);

  for (let i = 0; i < 12; i += 1) {
    const rad = (i * 30 * Math.PI) / 180;
    const pts = [new THREE.Vector3(ECLIPTIC_RING_RADIUS * 0.56 * Math.cos(rad), 0, -ECLIPTIC_RING_RADIUS * 0.56 * Math.sin(rad)), new THREE.Vector3(ECLIPTIC_RING_RADIUS * Math.cos(rad), 0, -ECLIPTIC_RING_RADIUS * Math.sin(rad))];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x565070, transparent: true, opacity: 0.22 });
    root.add(new THREE.Line(lineGeo, lineMat));
    disposables.push(lineGeo, lineMat);
  }
}

function addPlanetNode(
  fbd: PlanetFBD,
  pos: THREE.Vector3,
  root: THREE.Group,
  spires: THREE.Group,
  planetMeshes: Map<string, THREE.Mesh>,
  disposables: Array<{ dispose: () => void }>,
): void {
  const hex = PLANET_HEX_3D[fbd.planet] ?? 0xd6cfe8;
  const radius = fbd.planet === "Sun" ? 0.34 : fbd.planet === "Moon" || fbd.planet === "Jupiter" ? 0.28 : 0.22;
  const sphereGeo = new THREE.SphereGeometry(radius, 24, 18);
  const sphereMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.2 });
  const mesh = new THREE.Mesh(sphereGeo, sphereMat);
  mesh.position.copy(pos);
  mesh.userData = { planet: fbd.planet };
  root.add(mesh);
  planetMeshes.set(fbd.planet, mesh);
  disposables.push(sphereGeo, sphereMat);

  if (fbd.isRetrograde) {
    const haloGeo = new THREE.TorusGeometry(radius + 0.14, 0.022, 8, 32);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xef6a5a, transparent: true, opacity: 0.78 });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.copy(pos);
    root.add(halo);
    disposables.push(haloGeo, haloMat);
  }

  const spireLen = 0.65 + fbd.resultant.normalized * 1.45;
  const dir = fbd.resultant.netHarmony >= -0.05 ? 1 : -1;
  const cylGeo = new THREE.CylinderGeometry(0.032, 0.032, spireLen, 10);
  const coneGeo = new THREE.ConeGeometry(0.095, 0.24, 12);
  const spireMat = new THREE.MeshBasicMaterial({ color: 0xb89cff, transparent: true, opacity: 0.85 });
  const cyl = new THREE.Mesh(cylGeo, spireMat);
  cyl.position.set(pos.x, dir * (spireLen / 2 + radius * 0.6), pos.z);
  const cone = new THREE.Mesh(coneGeo, spireMat);
  cone.position.set(pos.x, dir * (spireLen + radius * 0.6 + 0.12), pos.z);
  if (dir < 0) cone.rotation.x = Math.PI;
  cyl.userData = { planet: fbd.planet };
  cone.userData = { planet: fbd.planet };
  spires.add(cyl, cone);
  disposables.push(cylGeo, coneGeo, spireMat);
}

function buildAspectArches(
  fbds: readonly PlanetFBD[],
  positions: Map<string, THREE.Vector3>,
  majorArches: THREE.Group,
  minorArches: THREE.Group,
  disposables: Array<{ dispose: () => void }>,
): EcosystemArchInfo[] {
  const seen = new Set<string>();
  const infos: EcosystemArchInfo[] = [];
  for (const fbd of fbds) {
    const p1 = positions.get(fbd.planet);
    if (!p1) continue;
    for (const v of fbd.vectors) {
      if (v.kind !== "aspect" || !v.aspect) continue;
      const other = v.aspect.otherPlanet;
      const p2 = positions.get(other);
      if (!p2) continue;
      const key = `${[fbd.planet, other].sort().join("|")}|${v.aspect.type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const isMajor = isMajorAspectType(v.aspect.type);
      const dir = v.polarity === "challenging" ? -1 : 1;
      const span = p1.distanceTo(p2);
      const apexY = dir * Math.min(3.4, Math.max(0.85, span * 0.34));
      const mid = new THREE.Vector3((p1.x + p2.x) / 2, apexY, (p1.z + p2.z) / 2);
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const tubeRadius = isMajor ? 0.02 + v.aspect.strength * 0.048 : 0.012 + v.aspect.strength * 0.022;
      const tubeGeo = new THREE.TubeGeometry(curve, 24, tubeRadius, 8, false);
      const hex = v.polarity === "harmonious" ? 0x4ecdc4 : v.polarity === "challenging" ? 0xef6a5a : 0x9b94a8;
      const tubeMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: isMajor ? 0.72 : 0.36 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.userData = { planet1: fbd.planet, planet2: other };
      (isMajor ? majorArches : minorArches).add(tube);
      disposables.push(tubeGeo, tubeMat);
      infos.push({ planet1: fbd.planet, planet2: other, isMajor, polarity: v.polarity, strength: v.aspect.strength, type: v.aspect.type });
    }
  }
  return infos;
}

export function createEcosystemSceneRig(fbds: readonly PlanetFBD[]): EcosystemSceneRig {
  const root = new THREE.Group();
  const majorArches = new THREE.Group();
  const minorArches = new THREE.Group();
  const spires = new THREE.Group();
  const planetMeshes = new Map<string, THREE.Mesh>();
  const disposables: Array<{ dispose: () => void }> = [];
  const planetPositions = planetWorldCoords(fbds);

  buildRingAndSpokes(root, disposables);
  for (const fbd of fbds) {
    const pos = planetPositions.get(fbd.planet);
    if (pos) addPlanetNode(fbd, pos, root, spires, planetMeshes, disposables);
  }
  const archInfos = buildAspectArches(fbds, planetPositions, majorArches, minorArches, disposables);
  root.add(majorArches, minorArches, spires);

  return { root, planetMeshes, planetPositions, majorArches, minorArches, spires, archInfos, disposables };
}

export function syncEcosystemRigVisibility(
  rig: EcosystemSceneRig,
  opts: { readonly showMajors: boolean; readonly showMinors: boolean; readonly showSpires: boolean; readonly selectedPlanet: string | null },
): void {
  rig.majorArches.visible = opts.showMajors;
  rig.minorArches.visible = opts.showMinors;
  rig.spires.visible = opts.showSpires;
  const applyGroupFocus = (group: THREE.Group, baseOpacity: number): void => {
    for (const child of group.children) {
      if (!(child instanceof THREE.Mesh) || !(child.material instanceof THREE.MeshBasicMaterial)) continue;
      const p1 = typeof child.userData["planet1"] === "string" ? child.userData["planet1"] : null;
      const p2 = typeof child.userData["planet2"] === "string" ? child.userData["planet2"] : null;
      const p = typeof child.userData["planet"] === "string" ? child.userData["planet"] : null;
      const matches = !opts.selectedPlanet || opts.selectedPlanet === p || opts.selectedPlanet === p1 || opts.selectedPlanet === p2;
      child.material.opacity = matches ? baseOpacity : 0.08;
    }
  };
  applyGroupFocus(rig.majorArches, 0.78);
  applyGroupFocus(rig.minorArches, 0.38);
  applyGroupFocus(rig.spires, 0.85);
  rig.planetMeshes.forEach((mesh, name) => {
    const isSel = opts.selectedPlanet === name;
    mesh.scale.setScalar(isSel ? 1.32 : opts.selectedPlanet ? 0.84 : 1);
  });
}

export function pickPlanetAtNdc(ndcX: number, ndcY: number, camera: THREE.PerspectiveCamera, rig: EcosystemSceneRig): string | null {
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
  const [first] = raycaster.intersectObjects(Array.from(rig.planetMeshes.values()), false);
  if (!first) return null;
  const name: unknown = first.object.userData["planet"];
  return typeof name === "string" ? name : null;
}

export function disposeEcosystemSceneRig(rig: EcosystemSceneRig): void {
  for (const item of rig.disposables) item.dispose();
  rig.disposables.length = 0;
}

export function releaseEcosystemRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.dispose();
  try {
    renderer.forceContextLoss();
  } catch {
    // Headless or software renderers may not expose loseContext.
  }
}
