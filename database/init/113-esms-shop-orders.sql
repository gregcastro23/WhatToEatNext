-- ============================================================================
-- Migration 113: persisted nonced shop burn orders (esms_shop_orders)
-- ============================================================================
--
-- Closes the three #1161 shop burn/grant residuals without redeploying EsmsToken:
--   1. One-time items mint a 128-bit server nonce instead of hashing an empty
--      nonce, preventing deterministic orderId pre-redemption griefing and
--      rotating to a fresh order if an earlier orderId ever mismatched.
--   2. Each order snapshots wallet_address and the four ESMS cost axes when
--      issued, so a wallet re-link or price change between burn and grant
--      verifies against the exact payment terms that were authorized.
--   3. On-chain mismatch verdicts (and expired unredeemed orders) are stored on
--      the order row so hourly shopBurnHeal never wastes MAX_BURN_SEARCHES_PER_RUN
--      re-searching a known mismatch.

CREATE TABLE IF NOT EXISTS esms_shop_orders (
  order_id VARCHAR(66) PRIMARY KEY
    CHECK (order_id ~ '^0x[0-9a-f]{64}$'),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shop_item_id UUID NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  item_slug VARCHAR(100) NOT NULL,
  is_one_time BOOLEAN NOT NULL,
  nonce VARCHAR(64) NOT NULL,
  wallet_address VARCHAR(42) NOT NULL,
  cost_spirit DECIMAL(12, 4) NOT NULL DEFAULT 0,
  cost_essence DECIMAL(12, 4) NOT NULL DEFAULT 0,
  cost_matter DECIMAL(12, 4) NOT NULL DEFAULT 0,
  cost_substance DECIMAL(12, 4) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'granted', 'mismatch', 'expired')),
  tx_hash VARCHAR(66),
  redeemed_block BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_esms_shop_orders_user_item_nonce
  ON esms_shop_orders (user_id, shop_item_id, nonce);

CREATE UNIQUE INDEX IF NOT EXISTS uq_esms_shop_orders_one_time_open_terms
  ON esms_shop_orders (
    user_id,
    shop_item_id,
    lower(wallet_address),
    cost_spirit,
    cost_essence,
    cost_matter,
    cost_substance
  )
  WHERE is_one_time = true AND status = 'open';

CREATE INDEX IF NOT EXISTS idx_esms_shop_orders_user_item_status
  ON esms_shop_orders (user_id, shop_item_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_esms_shop_orders_open_heal
  ON esms_shop_orders (created_at ASC)
  WHERE status = 'open';
