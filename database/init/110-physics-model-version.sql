-- Unified Physics v2 (Decision 20): stamp stored alchemical constitutions and
-- user profiles with the physics model version they were computed under.
--
-- NULL is deliberate for existing rows (no backfill DEFAULT table rewrite):
--   * NULL        -> immutable legacy v1.x (ESMS_WAVE_FUNCTION_SPECIFICATION.md §3)
--   * 'esms-v2.0' -> Unified Physics Track B (docs/physics/UNIFIED_PHYSICS_MODEL.md)

ALTER TABLE alchemical_constitutions
    ADD COLUMN IF NOT EXISTS physics_model_version VARCHAR(16);

COMMENT ON COLUMN alchemical_constitutions.physics_model_version IS
    'Physics model version under which the stored ESMS balances and archetype were computed. NULL = immutable legacy v1.x; ''esms-v2.0'' = Unified Physics Track B.';

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS physics_model_version VARCHAR(16);

COMMENT ON COLUMN user_profiles.physics_model_version IS
    'Physics model version under which user_profiles.natal_chart and Monica quantities were computed. NULL = immutable legacy v1.x; ''esms-v2.0'' = Unified Physics Track B.';
