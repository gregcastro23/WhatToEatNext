import { Vector3, type Camera, type Group } from "three";
import { getFinishedPieceAnchor } from "@/lib/butcher/stage/fabricationMotion";

const point = new Vector3();

/** Keeps the hit targets aligned with the displayed frame without rendering React on every tick. */
export function positionFabricationLabels(layer: HTMLDivElement, rig: Group, camera: Camera): void {
  for (const element of layer.children) {
    if (!(element instanceof HTMLButtonElement)) continue;
    const cutId = element.dataset.boardCut;
    const landed = cutId !== undefined && getFinishedPieceAnchor(rig, cutId, point);
    if (landed) point.project(camera);
    const visible = landed && Math.abs(point.x) <= 1 && point.y > -1 && point.y < 0.86 && Math.abs(point.z) <= 1;
    element.toggleAttribute("data-projected", visible);
    if (!visible) continue;
    element.style.left = `${((point.x + 1) * 50).toFixed(2)}%`;
    element.style.top = `${((1 - point.y) * 50).toFixed(2)}%`;
  }
}
