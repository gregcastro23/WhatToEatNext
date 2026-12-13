/**
 * launchReadinessService — presence-only configuration readiness for the
 * revenue, alerting, and on-chain subsystems that ship alongside the core app.
 * Collapses env vars to booleans only (`Boolean(process.env.X)`) and checks the
 * live restaurant settlement backlog.
 *
 * @file src/services/launchReadinessService.ts
 */

import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { isRpcUrl } from "@/lib/rpcUrl";

/** A single env-driven config check. `ok` is the only value that leaves here. */
export interface ReadinessCheck {
  /** Human label, e.g. "Stripe secret key". */
  label: string;
  /** The env var backing it, e.g. "STRIPE_SECRET_KEY" — name only, no value. */
  source: string;
  /** Whether the var is configured (secrets) or enabled (flags). */
  ok: boolean;
  /**
   * "flag"   → must equal "true" to count as ok (feature toggles),
   * "secret" → server-only credential, present when non-empty,
   * "config" → non-secret setting (price id, chain, country), present when set.
   */
  kind: "flag" | "secret" | "config";
  /** true for NEXT_PUBLIC_* vars — resolved at build time, not runtime. */
  isPublic: boolean;
}

export type ReadinessStatus = "READY" | "PARTIAL" | "OFF";

export interface SubsystemReadiness {
  key: string;
  label: string;
  description: string;
  status: ReadinessStatus;
  configured: number;
  total: number;
  checks: ReadinessCheck[];
}

export interface SettlementBacklog {
  /** Orders awaiting settlement (debited, transfer unconfirmed). */
  pending: number;
  /** Age of the oldest pending order in hours — a count alone hides a
   *  6-day-old stuck payout. Null when nothing is pending. */
  oldestPendingAgeHours: number | null;
  /** false when restaurant_order_intents is absent or the query failed. */
  live: boolean;
}

export interface LaunchReadinessReport {
  subsystems: SubsystemReadiness[];
  settlement: SettlementBacklog;
  /** Count of subsystems fully READY. */
  readyCount: number;
  generatedAt: string;
}

// ── env helpers ─────────────────────────────────────────────────────────────
// Both collapse the value to a boolean immediately — a secret's contents never
// escape this module.
const isSet = (name: string): boolean => Boolean(process.env[name]?.trim());
const isEnabled = (name: string): boolean =>
  process.env[name]?.trim().toLowerCase() === "true";
const isBareApiKey = (name: string): boolean => {
  const v = process.env[name]?.trim();
  return Boolean(v && !isRpcUrl(v));
};

function check(
  label: string,
  source: string,
  kind: ReadinessCheck["kind"],
): ReadinessCheck {
  return {
    label,
    source,
    kind,
    ok: kind === "flag" ? isEnabled(source) : isSet(source),
    isPublic: source.startsWith("NEXT_PUBLIC_"),
  };
}

/** rpcEndpoint — passes if ANY of `urlSources` holds an http(s) URL, or any
 * of `keySources` (e.g. `ALCHEMY_API_KEY`) holds a non-URL provider API key.
 * Presence alone is not enough: a bare key in a `*_RPC_URL` var fails every
 * RPC call, and a full URL in `ALCHEMY_API_KEY` is rejected by serverRpc.ts. */
function rpcEndpoint(
  label: string,
  urlSources: string[],
  keySources: string[] = [],
): ReadinessCheck {
  return {
    label,
    source: [...urlSources, ...keySources].join(" / "),
    kind: "config",
    ok:
      urlSources.some((s) => isRpcUrl(process.env[s])) ||
      keySources.some((s) => isBareApiKey(s)),
    isPublic: false,
  };
}

/** anySecret — passes when at least one of the listed secret env vars is set. */
function anySecret(label: string, sources: string[]): ReadinessCheck {
  return {
    label,
    source: sources.join(" / "),
    kind: "secret",
    ok: sources.some((s) => isSet(s)),
    isPublic: false,
  };
}

function subsystem(
  key: string,
  label: string,
  description: string,
  checks: ReadinessCheck[],
): SubsystemReadiness {
  const configured = checks.filter((c) => c.ok).length;
  const total = checks.length;
  const status: ReadinessStatus =
    configured === total ? "READY" : configured === 0 ? "OFF" : "PARTIAL";
  return { key, label, description, status, configured, total, checks };
}

async function getSettlementBacklog(): Promise<SettlementBacklog> {
  try {
    const result = await executeQuery<{
      count: string;
      oldest_hours: string | null;
    }>(
      `SELECT COUNT(*)::integer AS count,
              EXTRACT(EPOCH FROM (NOW() - MIN(created_at))) / 3600 AS oldest_hours
         FROM restaurant_order_intents
        WHERE status = 'settlement_pending'
           OR transfer_status = 'retry_required'`,
    );
    const [row] = result.rows;
    const pending = Number(row?.count ?? 0);
    return {
      pending,
      oldestPendingAgeHours:
        pending > 0 && row?.oldest_hours != null
          ? Math.round(Number(row.oldest_hours) * 10) / 10
          : null,
      live: true,
    };
  } catch (error) {
    _logger.warn("[launchReadiness] settlement backlog query failed:", error);
    return { pending: 0, oldestPendingAgeHours: null, live: false };
  }
}

/**
 * Build the readiness report. Config checks are synchronous env reads; only the
 * settlement backlog touches the database.
 */
export async function getLaunchReadiness(): Promise<LaunchReadinessReport> {
  const subsystems: SubsystemReadiness[] = [
    subsystem(
      "stripe-pro",
      "Stripe · Pro subscriptions",
      "Recurring Pro-tier billing + webhook reconciliation.",
      [
        check("Secret key", "STRIPE_SECRET_KEY", "secret"),
        check("Webhook signing secret", "STRIPE_WEBHOOK_SECRET", "secret"),
        check("Publishable key", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "config"),
        check("Pro price id", "NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID", "config"),
      ],
    ),
    subsystem(
      "restaurant-esms",
      "Restaurant · crypto-food payments",
      "Pay a restaurant bill in ESMS; Stripe transfer settles the fiat leg.",
      [
        check("Payments enabled", "NEXT_PUBLIC_ESMS_RESTAURANT_PAYMENTS_ENABLED", "flag"),
        check("Stripe crypto rail enabled", "NEXT_PUBLIC_STRIPE_RESTAURANT_CRYPTO_ENABLED", "flag"),
        check("Connect country", "STRIPE_RESTAURANT_CONNECT_COUNTRY", "config"),
        check("Order price id", "STRIPE_RESTAURANT_ORDER_PRICE_ID", "config"),
        check("Cents-per-token rate", "NEXT_PUBLIC_ESMS_RESTAURANT_CENTS_PER_TOKEN", "config"),
      ],
    ),
    subsystem(
      "onchain-esms",
      "Base · ESMS economy",
      "Soulbound ESMS balances mirrored on Base.",
      [
        check("On-chain enabled", "NEXT_PUBLIC_ESMS_ONCHAIN_ENABLED", "flag"),
        check("Chain", "NEXT_PUBLIC_ESMS_CHAIN", "config"),
        check("Token contract", "ESMS_CONTRACT_ADDRESS", "config"),
        rpcEndpoint(
          "RPC endpoint",
          ["BASE_RPC_URL", "BASE_SEPOLIA_RPC_URL"],
          ["ALCHEMY_API_KEY"],
        ),
        check("Minter key", "MINTER_PRIVATE_KEY", "secret"),
      ],
    ),
    subsystem(
      "esms-spl-mirror",
      "Solana · ESMS SPL mirror",
      "Token-2022 mints of the four coins, deployed from AlchmAgentsSolana. " +
        "The price ticker links them only when this whole gate is green.",
      [
        check("Mirror enabled", "NEXT_PUBLIC_ESMS_SPL_ENABLED", "flag"),
        check("Cluster", "NEXT_PUBLIC_ESMS_SPL_CLUSTER", "config"),
        check("Spirit mint", "NEXT_PUBLIC_ESMS_SPL_MINT_SPIRIT", "config"),
        check("Essence mint", "NEXT_PUBLIC_ESMS_SPL_MINT_ESSENCE", "config"),
        check("Matter mint", "NEXT_PUBLIC_ESMS_SPL_MINT_MATTER", "config"),
        check("Substance mint", "NEXT_PUBLIC_ESMS_SPL_MINT_SUBSTANCE", "config"),
      ],
    ),
    subsystem(
      "recipe-nft",
      "Recipe NFT · Minting on Base",
      "Spend ESMS to mint a recipe as an on-chain NFT.",
      [
        check("Minting enabled", "NEXT_PUBLIC_RECIPE_NFT_ENABLED", "flag"),
        check("Chain", "NEXT_PUBLIC_RECIPE_NFT_CHAIN", "config"),
        check("Recipe registry", "NEXT_PUBLIC_RECIPE_REGISTRY_ADDRESS", "config"),
        check("Rights registry", "NEXT_PUBLIC_RIGHTS_REGISTRY_ADDRESS", "config"),
        check("Rights id", "NEXT_PUBLIC_ALCHM_RIGHTS_ID", "config"),
        check("Recipe minter key", "RECIPE_MINTER_PRIVATE_KEY", "secret"),
      ],
    ),
    subsystem(
      "privy",
      "Privy · server wallets",
      "Embedded EVM wallets + social login for on-chain actions.",
      [
        check("App id", "NEXT_PUBLIC_PRIVY_APP_ID", "config"),
        check("App secret", "PRIVY_APP_SECRET", "secret"),
        check("Authorization key", "PRIVY_AUTHORIZATION_PRIVATE_KEY", "secret"),
        check("Minter wallet id", "PRIVY_MINTER_WALLET_ID", "config"),
        check("Redeemer wallet id", "PRIVY_REDEEMER_WALLET_ID", "config"),
      ],
    ),
    subsystem(
      "amazon-fresh",
      "Amazon · affiliate grocery sink",
      "Turns ingredient lists into affiliate Amazon Fresh carts.",
      [
        check("Associate tag", "NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG", "config"),
        check("PA-API access key", "AMAZON_PAAPI_ACCESS_KEY", "secret"),
        check("PA-API secret key", "AMAZON_PAAPI_SECRET_KEY", "secret"),
        check("PA-API partner tag", "AMAZON_PAAPI_PARTNER_TAG", "config"),
      ],
    ),
    subsystem(
      "agent-network",
      "Agents · cross-project sync",
      "Signed channel to the Planetary Agents backend.",
      [
        check("Internal API secret", "INTERNAL_API_SECRET", "secret"),
        check("ASOL webhook secret", "HOOK_SECRET_ASOL", "secret"),
      ],
    ),
    subsystem(
      "email",
      "Email · transactional",
      "Transit updates, meal-plan digests, bulletins.",
      [check("Resend API key", "RESEND_API_KEY", "secret")],
    ),
    // Alert *delivery* is the half of alerting that fails silently: the alert
    // still writes to `alert_events` and still renders in the dashboard when
    // no channel is configured, so a missing webhook looks exactly like a
    // delivered alert. Surfacing the config here puts the gap on the same
    // board an operator already checks before launch.
    subsystem(
      "alerting",
      "Alerting · delivery channels",
      "Where system-health alerts are actually sent.",
      [anySecret("Delivery channel", ["RESEND_API_KEY", "ALERT_SLACK_WEBHOOK_URL"])],
    ),
    subsystem(
      "auth-jwt",
      "Auth · JWT & session secrets",
      "HS256 bearer-JWT verification and Auth.js session signing.",
      [
        check("Auth secret", "AUTH_SECRET", "secret"),
        check("JWT secret", "JWT_SECRET", "secret"),
      ],
    ),
  ];

  const settlement = await getSettlementBacklog();

  return {
    subsystems,
    settlement,
    readyCount: subsystems.filter((s) => s.status === "READY").length,
    generatedAt: new Date().toISOString(),
  };
}
