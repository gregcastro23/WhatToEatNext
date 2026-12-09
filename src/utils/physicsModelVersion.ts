/**
 * Unified Alchm Physics Model version identifier and pure resolver
 * (Decision 20 — `docs/physics/UNIFIED_PHYSICS_MODEL.md`).
 *
 * Stored database rows with `physics_model_version IS NULL` (or omitted JSONB
 * `physicsVersion`) represent immutable legacy `v1` computations. Rows stamped
 * `"esms-v2.0"` opt into the Unified Physics Track B engine.
 */

export type PhysicsModelVersion = "v1" | "esms-v2.0";

export const PHYSICS_MODEL_VERSIONS: readonly PhysicsModelVersion[] = [
  "v1",
  "esms-v2.0",
];

export function isPhysicsModelVersion(raw: unknown): raw is PhysicsModelVersion {
  return raw === "v1" || raw === "esms-v2.0";
}

/**
 * Resolves a nullable database `physics_model_version` column or JSONB
 * `physicsVersion` string into a canonical `PhysicsModelVersion`.
 * Maps `null`, `undefined`, and unknown strings to `"v1"` so legacy records
 * remain immutable by default.
 */
export function resolvePhysicsModelVersion(
  raw?: string | null,
): PhysicsModelVersion {
  return raw === "esms-v2.0" ? "esms-v2.0" : "v1";
}
