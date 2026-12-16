import * as THREE from "three";
import type { FabricationCutPlane } from "@/data/butcher/fabricationWalkthroughs";
import { computePlaneSectionSegments } from "./crossSection";

const UP = new THREE.Vector3(0, 1, 0);

/** Draw the cut where the guide plane intersects the actual lofted cut mesh. */
export function createFabricationCutLine(surface: THREE.BufferGeometry, plane: FabricationCutPlane): THREE.InstancedMesh {
  const segments = computePlaneSectionSegments(surface, plane.normal, plane.offset);
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 5);
  const material = new THREE.MeshBasicMaterial({ color: "#8ffff3", transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const line = new THREE.InstancedMesh(geometry, material, segments.length / 6);
  line.name = "FabricationCutLine";
  line.renderOrder = 20;
  line.frustumCulled = false;

  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const segment = new THREE.Object3D();
  for (let index = 0; index < segments.length; index += 6) {
    start.fromArray(segments, index);
    end.fromArray(segments, index + 3);
    direction.subVectors(end, start);
    const length = direction.length();
    segment.position.lerpVectors(start, end, 0.5);
    segment.quaternion.setFromUnitVectors(UP, direction.normalize());
    segment.scale.set(0.0065, length + 0.007, 0.0065);
    segment.updateMatrix();
    line.setMatrixAt(index / 6, segment.matrix);
  }
  line.instanceMatrix.needsUpdate = true;
  return line;
}

export function disposeFabricationCutLine(line: THREE.InstancedMesh): void {
  line.removeFromParent();
  line.dispose();
  line.geometry.dispose();
  if (line.material instanceof THREE.Material) line.material.dispose();
}
