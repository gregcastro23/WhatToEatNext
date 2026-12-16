import * as THREE from "three";
import { FABRICATION_WALKTHROUGHS, type FabricationWalkthrough } from "@/data/butcher/fabricationWalkthroughs";
import { applyCarcassColorMode, createCarcassRig, disposeCarcassRig, setCarcassExplodeFactor } from "@/lib/butcher/stage/carcassAvatar3d";
import { getFinishedPieceAnchor, stepFabricationMotion } from "@/lib/butcher/stage/fabricationMotion";

function showStep(rig: THREE.Group, sequence: FabricationWalkthrough, index: number): void {
  const cutIds = sequence.steps.map((step) => step.cutId);
  applyCarcassColorMode(rig, {
    mode: "anatomical", selectedCutId: cutIds[index] ?? cutIds.at(-1) ?? "", hoveredCutId: null, targetCutId: null,
    fabrication: { cutIds, completedCutIds: cutIds.slice(0, index), activePlane: sequence.steps[index]?.cutPlane ?? null },
  });
}

function part(rig: THREE.Group, name: string): THREE.Object3D {
  const object = rig.getObjectByName(name);
  if (!object) throw new Error(`Missing rig part ${name}`);
  return object;
}

describe("3D fabrication motion", () => {
  it.each(FABRICATION_WALKTHROUGHS)("builds a visible mesh intersection for each $name step", (sequence) => {
    const rig = createCarcassRig(sequence.speciesId);
    try {
      for (const [index, step] of sequence.steps.entries()) {
        showStep(rig, sequence, index);
        const line = part(rig, "FabricationCutLine");
        expect(line).toBeInstanceOf(THREE.InstancedMesh);
        if (line instanceof THREE.InstancedMesh) expect(line.count).toBeGreaterThan(8);
        expect(line.parent?.name).toBe(`CutGroup_${step.cutId}`);
      }
    } finally {
      disposeCarcassRig(rig);
    }
  });

  it("moves pieces progressively to separate slots and restores coordinates when stepping back or exiting", () => {
    const sequence = FABRICATION_WALKTHROUGHS[0];
    const rig = createCarcassRig(sequence.speciesId);
    const first = part(rig, "CutGroup_tenderloin-filet");
    const second = part(rig, "CutGroup_ny-strip");
    const point = (object: THREE.Object3D): THREE.Vector3 => object.getWorldPosition(new THREE.Vector3());
    try {
      setCarcassExplodeFactor(rig, 0.14);
      const mounted = point(first);
      showStep(rig, sequence, 0);
      showStep(rig, sequence, 1);
      expect(point(first)).toEqual(mounted);
      stepFabricationMotion(rig, 0.28, false);
      const anchor = new THREE.Vector3();
      expect(getFinishedPieceAnchor(rig, sequence.steps[0].cutId, anchor)).toBe(false);
      const traveling = point(first);
      expect(traveling.z).toBeGreaterThan(mounted.z);

      showStep(rig, sequence, 0);
      expect(point(first)).toEqual(traveling);
      stepFabricationMotion(rig, 1, false);
      expect(point(first)).toEqual(mounted);

      showStep(rig, sequence, 1);
      stepFabricationMotion(rig, 1, false);
      const landed = point(first);
      const board = part(rig, "FabricationBoard");
      expect(landed.z).toBeCloseTo(board.position.z);
      expect(landed.z).toBeGreaterThan(traveling.z);
      expect(getFinishedPieceAnchor(rig, sequence.steps[0].cutId, anchor)).toBe(true);
      expect(anchor.x).toBeCloseTo(landed.x);
      expect(anchor.y).toBeGreaterThan(landed.y);
      expect(anchor.z).toBeCloseTo(landed.z);
      showStep(rig, sequence, 2);
      stepFabricationMotion(rig, 0, true);
      expect(point(first)).toEqual(landed);
      expect(point(second).z).toBeCloseTo(board.position.z);
      expect(point(second).x).toBeGreaterThan(landed.x);
      expect(rig.getObjectByName("FabricationCutLine")).toBeUndefined();

      applyCarcassColorMode(rig, { mode: "anatomical", selectedCutId: "tenderloin-filet", hoveredCutId: null, targetCutId: null });
      expect(point(first)).toEqual(mounted);
      expect(first.rotation.y).toBe(0);
      expect(rig.getObjectByName("FabricationBoard")).toBeUndefined();
    } finally {
      disposeCarcassRig(rig);
    }
  });
});
