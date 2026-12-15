-- ============================================================================
-- Migration 111: unlock-restaurant-creator is a one-time purchase
-- ============================================================================
--
-- Its only reader, TokenGate (RecommendationsPanel) via GET
-- /api/economy/purchase, honours user_purchases only for one-time items.
-- Migration 17 seeded it repeatable (ON CONFLICT (slug) DO NOTHING), so the
-- gate never opened: not for a /shop burn, and not for TokenGate's own
-- off-chain purchase (POST /api/economy/purchase), which debits and records a
-- user_purchases row on every click. This aligns the row with its reader.
-- Once it runs, every existing purchase of the slug opens the gate, and the
-- item becomes sellable on /shop (isShopItemFulfillable). Idempotent.

UPDATE shop_items
SET is_one_time = true
WHERE slug = 'unlock-restaurant-creator'
  AND is_one_time IS DISTINCT FROM true;
