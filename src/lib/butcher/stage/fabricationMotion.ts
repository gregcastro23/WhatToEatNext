import * as THREE from "three";
import type { CarcassFabricationView, FabricationCutPlane } from "@/data/butcher/fabricationWalkthroughs";
import type { Vec3Tuple } from "@/lib/butcher/types";
import { BUTCHER_BLOCK_TOP_Y, type CutRigNode } from "./carcassNodes";
import { createFabricationCutLine, disposeFabricationCutLine } from "./fabricationCutLine";
import type { CameraFramingSpec } from "./cameraFramings";

const BOARD_Z = 1.02;
const BOARD_HEIGHT = 0.06;
const SLOT_SPACING = 0.92;
const MOVE_SECONDS = 0.74;

interface FabricationPiece {
  readonly node: CutRigNode;
  readonly slot: THREE.Vector3;
  readonly home: THREE.Vector3;
  readonly landingYaw: number;
  progress: number;
  finished: boolean;
}

interface FabricationMotion {
  readonly key: string;
  readonly board: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
  readonly pieces: readonly FabricationPiece[];
  cutLine: THREE.InstancedMesh | null;
  activeId: string | null;
  activePlane: FabricationCutPlane | null;
}

const motions = new WeakMap<THREE.Group, FabricationMotion>();

function setHome(destination: THREE.Vector3, node: CutRigNode, explode: number): void {
  const { restPosition, explodeVector } = node.cut.geometry3d;
  destination.set(
    restPosition[0] + explodeVector[0] * explode,
    restPosition[1] + explodeVector[1] * explode,
    restPosition[2] + explodeVector[2] * explode,
  );
}

function createBoard(centerX: number, count: number): FabricationMotion["board"] {
  const geometry = new THREE.BoxGeometry(count * SLOT_SPACING + 0.18, BOARD_HEIGHT, 0.91);
  const material = new THREE.MeshStandardMaterial({ color: "#8c5c36", roughness: 0.83 });
  const board = new THREE.Mesh(geometry, material);
  board.name = "FabricationBoard";
  board.position.set(centerX, BUTCHER_BLOCK_TOP_Y + BOARD_HEIGHT / 2, BOARD_Z);
  return board;
}

function createMotion(rig: THREE.Group, nodes: readonly CutRigNode[], key: string, completed: readonly string[]): FabricationMotion {
  const bounds = new THREE.Box3();
  const world = new THREE.Vector3();
  const center = nodes.reduce((sum, node) => sum + node.group.getWorldPosition(world).x, 0) / Math.max(1, nodes.length);
  const board = createBoard(THREE.MathUtils.clamp(center * 0.55, -0.62, 0.62), nodes.length);
  rig.add(board);

  const pieces = nodes.map((node, index) => {
    const slotX = board.position.x + (index - (nodes.length - 1) / 2) * SLOT_SPACING;
    const bottom = bounds.setFromObject(node.group).min.y - node.group.getWorldPosition(world).y;
    const slotY = BUTCHER_BLOCK_TOP_Y + BOARD_HEIGHT - bottom + 0.012;
    const finished = completed.includes(node.cut.id);
    return {
      node, slot: new THREE.Vector3(slotX, slotY, BOARD_Z), home: new THREE.Vector3(),
      landingYaw: index % 2 === 0 ? -0.15 : 0.15, progress: finished ? 1 : 0, finished,
    };
  });
  return { key, board, pieces, cutLine: null, activeId: null, activePlane: null };
}

function syncCutLine(motion: FabricationMotion, activeId: string | null, plane: FabricationCutPlane | null): void {
  if (activeId === motion.activeId && plane === motion.activePlane) return;
  if (motion.cutLine) disposeFabricationCutLine(motion.cutLine);
  motion.cutLine = null;
  motion.activeId = activeId;
  motion.activePlane = plane;
  const active = motion.pieces.find((piece) => piece.node.cut.id === activeId);
  if (active && plane) {
    motion.cutLine = createFabricationCutLine(active.node.mesh.geometry, plane);
    motion.cutLine.visible = active.progress === 0;
    active.node.group.add(motion.cutLine);
  }
}

function posePiece(piece: FabricationPiece): void {
  const { node, progress } = piece;
  const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
  const lift = progress > 0 && progress < 1 ? Math.sin(Math.PI * eased) * 0.33 : 0;
  // The carcass hierarchy uses translation-only primal groups. The slot is rig-local.
  const { parent } = node.group;
  node.group.position.copy(piece.home).lerp(piece.slot, eased);
  if (parent) node.group.position.addScaledVector(parent.position, -eased);
  node.group.position.y += lift;
  node.group.rotation.y = piece.landingYaw * eased;
}

export function syncFabricationMotion(
  rig: THREE.Group, nodes: ReadonlyMap<string, CutRigNode>, view: CarcassFabricationView | undefined, explode: number,
): void {
  const key = view?.cutIds.join(" ");
  let motion = motions.get(rig);
  if (motion && key !== motion.key) {
    disposeFabricationMotion(rig, explode);
    motion = undefined;
  }
  if (!view || !key) return;
  if (!motion) {
    const pieces = view.cutIds.flatMap((id) => { const node = nodes.get(id); return node ? [node] : []; });
    motion = createMotion(rig, pieces, key, view.completedCutIds);
    motions.set(rig, motion);
  }
  for (const piece of motion.pieces) {
    setHome(piece.home, piece.node, explode);
    piece.finished = view.completedCutIds.includes(piece.node.cut.id);
    posePiece(piece);
  }
  syncCutLine(motion, view.cutIds[view.completedCutIds.length] ?? null, view.activePlane);
}

export function stepFabricationMotion(rig: THREE.Group, dt: number, instant: boolean): void {
  const motion = motions.get(rig);
  if (!motion) return;
  for (const piece of motion.pieces) {
    const target = piece.finished ? 1 : 0;
    if (piece.progress === target) continue;
    const change = dt / MOVE_SECONDS;
    piece.progress = instant ? target : THREE.MathUtils.clamp(piece.progress + (piece.finished ? change : -change), 0, 1);
    posePiece(piece);
    if (motion.cutLine && piece.node.cut.id === motion.activeId) motion.cutLine.visible = piece.progress === 0;
  }
}

export function getFabricationCamera(rig: THREE.Group): CameraFramingSpec | undefined {
  const motion = motions.get(rig);
  if (!motion) return undefined;
  const centerX = motion.board.position.x;
  const lookAt: Vec3Tuple = [centerX, -0.31, 0.37];
  return { pos: [centerX, 1.15, 4.77], lookAt, fov: 32, label: "Fabrication block" };
}

export function getFinishedPieceAnchor(rig: THREE.Group, cutId: string, anchor: THREE.Vector3): boolean {
  const piece = motions.get(rig)?.pieces.find((item) => item.node.cut.id === cutId);
  if (!piece?.finished || piece.progress !== 1) return false;
  piece.node.group.getWorldPosition(anchor);
  anchor.y += 0.15;
  return true;
}

export function disposeFabricationMotion(rig: THREE.Group, restoreExplode?: number): void {
  const motion = motions.get(rig);
  if (!motion) return;
  if (motion.cutLine) disposeFabricationCutLine(motion.cutLine);
  motion.board.removeFromParent();
  motion.board.geometry.dispose();
  motion.board.material.dispose();
  for (const { node } of motion.pieces) {
    node.group.rotation.y = 0;
    if (restoreExplode !== undefined) setHome(node.group.position, node, restoreExplode);
  }
  motions.delete(rig);
}
