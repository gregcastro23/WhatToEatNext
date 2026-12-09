import {
  PHYSICS_MODEL_VERSIONS,
  isPhysicsModelVersion,
  resolvePhysicsModelVersion,
} from "../physicsModelVersion";

describe("physicsModelVersion (Decision 20)", () => {
  it("exposes the canonical ordered version list", () => {
    expect(PHYSICS_MODEL_VERSIONS).toEqual(["v1", "esms-v2.0"]);
  });

  it("narrows strict wire/JSONB PhysicsModelVersion literals", () => {
    expect(isPhysicsModelVersion("v1")).toBe(true);
    expect(isPhysicsModelVersion("esms-v2.0")).toBe(true);
    expect(isPhysicsModelVersion(null)).toBe(false);
    expect(isPhysicsModelVersion(undefined)).toBe(false);
    expect(isPhysicsModelVersion("")).toBe(false);
    expect(isPhysicsModelVersion("v2")).toBe(false);
    expect(isPhysicsModelVersion(2)).toBe(false);
  });

  it("maps null, omitted, and unknown strings to immutable v1 while preserving esms-v2.0", () => {
    expect(resolvePhysicsModelVersion()).toBe("v1");
    expect(resolvePhysicsModelVersion(undefined)).toBe("v1");
    expect(resolvePhysicsModelVersion(null)).toBe("v1");
    expect(resolvePhysicsModelVersion("")).toBe("v1");
    expect(resolvePhysicsModelVersion("v1")).toBe("v1");
    expect(resolvePhysicsModelVersion("v1.0")).toBe("v1");
    expect(resolvePhysicsModelVersion("unknown-future")).toBe("v1");
    expect(resolvePhysicsModelVersion("esms-v2.0")).toBe("esms-v2.0");
  });
});
