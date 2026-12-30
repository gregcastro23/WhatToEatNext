-- ============================================================================
-- Migration 114: persisted Vas Hermeticum vessel experiments & share permalinks
-- ============================================================================
--
-- Stores authenticated users' chart-stamped Vessel Experiment Sessions from
-- the front-page 5-act apparatus (#tonight-experiment) and Lab Book.
-- Supports optional real ESMS catalyst debit on ignition (idempotent ledger
-- key `vessel_exp_spend:<userId>:<id>`), server-verified completion yield
-- rewards (`vessel_experiment_completed`), and opt-in public permalink sharing.

CREATE TABLE IF NOT EXISTS vessel_experiments (
  id VARCHAR(48) PRIMARY KEY
    CHECK (id ~ '^[A-Za-z0-9_-]{6,48}$'),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  share_slug VARCHAR(32) NOT NULL UNIQUE
    CHECK (share_slug ~ '^[a-z0-9]{8,32}$'),
  is_public BOOLEAN NOT NULL DEFAULT false,
  title VARCHAR(120) NOT NULL,
  hypothesis VARCHAR(300) NOT NULL DEFAULT '',
  catalyst_axis VARCHAR(16) NOT NULL
    CHECK (catalyst_axis IN ('Spirit', 'Essence', 'Matter', 'Substance')),
  committed_esms_amount DECIMAL(10, 4) NOT NULL DEFAULT 0
    CHECK (committed_esms_amount >= 0 AND committed_esms_amount <= 100),
  esms_spent_axis VARCHAR(16)
    CHECK (esms_spent_axis IS NULL OR esms_spent_axis IN ('Spirit', 'Essence', 'Matter', 'Substance')),
  esms_spent_amount DECIMAL(10, 4) NOT NULL DEFAULT 0
    CHECK (esms_spent_amount >= 0),
  spend_txn_group_id UUID,
  completion_reward_axis VARCHAR(16)
    CHECK (completion_reward_axis IS NULL OR completion_reward_axis IN ('Spirit', 'Essence', 'Matter', 'Substance')),
  completion_reward_amount DECIMAL(10, 4) NOT NULL DEFAULT 0
    CHECK (completion_reward_amount >= 0),
  protocol_id VARCHAR(64) NOT NULL,
  vessel_id VARCHAR(64) NOT NULL,
  vessel_state JSONB NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('configuring', 'active', 'completed')),
  active_step_index INTEGER NOT NULL DEFAULT 0
    CHECK (active_step_index >= 0),
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  inception_chart JSONB,
  sensory_scores JSONB NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  ignited_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vessel_experiments_user_updated
  ON vessel_experiments (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_vessel_experiments_public_slug
  ON vessel_experiments (share_slug)
  WHERE is_public = true;
