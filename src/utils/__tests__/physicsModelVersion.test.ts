import {
  CANONICAL_PHYSICS_MODEL_VERSION,
  PHYSICS_MODEL_VERSIONS,
  isPhysicsModelVersion,
  resolvePhysicsModelVersion,
} from "../physicsModelVersion";

describe("physicsModelVersion (Decision 20)", () => {
  it("exposes esms-v2.0 as the sole canonical version", () => {
    expect(CANONICAL_PHYSICS_MODEL_VERSION).toBe("esms-v2.0");
    expect(PHYSICS_MODEL_VERSIONS).toEqual(["esms-v2.0"]);
  });

  it("narrows strict wire/JSONB PhysicsModelVersion literals", () => {
    expect(isPhysicsModelVersion("esms-v2.0")).toBe(true);
    expect(isPhysicsModelVersion("v1")).toBe(false);
    expect(isPhysicsModelVersion(null)).toBe(false);
    expect(isPhysicsModelVersion(undefined)).toBe(false);
    expect(isPhysicsModelVersion("")).toBe(false);
    expect(isPhysicsModelVersion("v2")).toBe(false);
    expect(isPhysicsModelVersion(2)).toBe(false);
  });

  it("maps null, omitted, legacy v1, and unknown strings unconditionally to esms-v2.0", () => {
    expect(resolvePhysicsModelVersion()).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion(undefined)).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion(null)).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion("")).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion("v1")).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion("v1.0")).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion("unknown-future")).toBe("esms-v2.0");
    expect(resolvePhysicsModelVersion("esms-v2.0")).toBe("esms-v2.0");
  });
});
