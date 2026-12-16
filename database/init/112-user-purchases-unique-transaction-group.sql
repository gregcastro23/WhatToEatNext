-- ============================================================================
-- Migration 112: unique transaction_group_id on user_purchases
-- ============================================================================
--
-- Every shop grant (POST /api/economy/shop/purchase, the hourly shopBurnHeal
-- cron, and off-chain POST /api/economy/purchase) keys its user_purchases row
-- to the order's transaction_group_id. Without a unique index, two truly
-- concurrent grants for the same order can both pass WHERE NOT EXISTS under
-- READ COMMITTED isolation and insert two rows.
-- Production audit (2026-12-16): 1,575 rows, 1,575 distinct transaction_group_id.

CREATE UNIQUE INDEX IF NOT EXISTS uq_user_purchases_transaction_group
  ON user_purchases (transaction_group_id);
