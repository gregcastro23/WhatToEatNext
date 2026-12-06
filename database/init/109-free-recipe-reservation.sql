-- Today's free recipe is held for one request before it is generated, so
-- parallel requests cannot each have it. Delivery counts the recipe and clears
-- the hold; a failure clears it; a crashed request's hold expires.

ALTER TABLE user_daily_limits
    ADD COLUMN IF NOT EXISTS free_reserved_by TEXT,
    ADD COLUMN IF NOT EXISTS free_reserved_until TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN user_daily_limits.free_reserved_by IS
    'Operation key or request token holding the free recipe while it is generated';
COMMENT ON COLUMN user_daily_limits.free_reserved_until IS
    'When that hold lapses';
