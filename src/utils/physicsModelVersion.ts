/**
 * Unified Alchm Physics Model version identifier and pure resolver
 * (Decision 20 — `docs/physics/UNIFIED_PHYSICS_MODEL.md`).
 *
 * `esms-v2.0` is the sole canonical engine across the Alchm ecosystem.
 * Legacy `NULL`, omitted, `"v1"`, or unrecognized strings resolve unconditionally
 * to `"esms-v2.0"`.
 */

export const CANONICAL_PHYSICS_MODEL_VERSION = "esms-v2.0" as const;

export type PhysicsModelVersion = typeof CANONICAL_PHYSICS_MODEL_VERSION;

export const PHYSICS_MODEL_VERSIONS: readonly PhysicsModelVersion[] = [
  CANONICAL_PHYSICS_MODEL_VERSION,
];

export function isPhysicsModelVersion(raw: unknown): raw is PhysicsModelVersion {
  return raw === CANONICAL_PHYSICS_MODEL_VERSION;
}

/**
 * Resolves any database `physics_model_version` column or JSONB `physicsVersion`
 * string into the canonical `PhysicsModelVersion` (`"esms-v2.0"`).
 */
export function resolvePhysicsModelVersion(
  _raw?: string | null,
): PhysicsModelVersion {
  return CANONICAL_PHYSICS_MODEL_VERSION;
}
