/**
 * Browser-safe, zero-Node-dependency secret redaction utility.
 *
 * Mirrors and extends Alchm Crucible's fsWalk sanitizer for runtime telemetry,
 * URL query parameters, build manifests, and composed admin session prompts.
 * Zero external dependencies, zero type assertions.
 *
 * @file src/lib/security/sanitizeSecretsText.ts
 */

export interface SanitizeSecretsResult {
  readonly text: string;
  readonly scrubbedCount: number;
}

const REDACTED = "[REDACTED]";

const CREDENTIAL_PREFIX_RE =
  /\b(?:apikey_[A-Za-z0-9_]{16,}|sk-ant-[A-Za-z0-9_-]{8,}|sk-proj-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|whsec_[A-Za-z0-9_-]{12,}|rk_live_[A-Za-z0-9]{16,}|sk_live_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,})\b/g;

const JWT_RE =
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;

const AUTH_HEADER_RE =
  /\b(Authorization\s*:\s*(?:Bearer|Basic)\s+)(?!\[REDACTED\])[^\s"',;]+/gi;

const STANDALONE_BEARER_RE =
  /\b(Bearer\s+)(?!\[REDACTED\])[A-Za-z0-9._~+/-]{8,}=*/gi;

const URL_QUERY_SECRET_RE =
  /([?&](?:api[-_]?key|token|access[-_]?token|refresh[-_]?token|id[-_]?token|auth|secret|password|sig|signature|key|jwt)=)(?!\[REDACTED\])[^&#\s"']+/gi;

const ENV_OR_KV_SECRET_RE =
  /\b((?:[A-Z0-9_]*?(?:SECRET|TOKEN|API_KEY|PRIVATE_KEY|PASSWORD|DATABASE_URL|DATABASE_PUBLIC_URL|REDIS_URL|WEBHOOK_SECRET)|api[-_]?key|secret|token|password|client[-_]?secret)\s*[:=]\s*["']?)(?!\[REDACTED\])([^\s"',;]{6,})(["']?)/gi;

const HIGH_ENTROPY_RE =
  /(?<![/A-Za-z0-9_.-])[A-Za-z0-9+/_-]{40,}={0,2}(?![/A-Za-z0-9_.-])/g;

const GIT_SHA_RE = /^[0-9a-f]{40}$/;
const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
const SOLANA_PUBKEY_RE = /^[1-9A-HJ-NP-Za-km-z]{43,44}$/;
const PURE_IDENTIFIER_RE = /^[A-Za-z_]+$/;
const SNAKE_ID_RE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+){2,}$/;

function shouldPreserveHighEntropy(token: string): boolean {
  if (GIT_SHA_RE.test(token)) return true;
  if (SHA256_HEX_RE.test(token)) return true;
  if (SOLANA_PUBKEY_RE.test(token)) return true;
  if (PURE_IDENTIFIER_RE.test(token)) return true;
  if (SNAKE_ID_RE.test(token)) return true;
  return token.includes("://") || token.includes("/");
}

function replaceCounted(
  input: string,
  pattern: RegExp,
  replacer: (...args: string[]) => string,
): SanitizeSecretsResult {
  let count = 0;
  const text = input.replace(pattern, (...rawArgs: string[]): string => {
    const replacement = replacer(...rawArgs);
    if (replacement !== rawArgs[0]) {
      count += 1;
    }
    return replacement;
  });
  return { text, scrubbedCount: count };
}

function scrubHighEntropy(input: string): SanitizeSecretsResult {
  return replaceCounted(input, HIGH_ENTROPY_RE, (match: string): string =>
    shouldPreserveHighEntropy(match) ? match : REDACTED,
  );
}

/**
 * Scrubs API keys, JWTs, Bearer/Basic headers, URL secret query params,
 * `.env`-style assignments, and high-entropy tokens while preserving Git SHAs,
 * SHA-256 seals, Solana pubkeys, and pure code identifiers.
 */
export function sanitizeSecretsText(
  value: string,
  maxLength = 16_000,
): SanitizeSecretsResult {
  let current = value;
  let scrubbedCount = 0;

  const apply = (
    pattern: RegExp,
    replacer: (...args: string[]) => string,
  ): void => {
    const res = replaceCounted(current, pattern, replacer);
    current = res.text;
    scrubbedCount += res.scrubbedCount;
  };

  apply(CREDENTIAL_PREFIX_RE, (): string => REDACTED);
  apply(JWT_RE, (): string => REDACTED);
  apply(AUTH_HEADER_RE, (_m: string, prefix: string): string => `${prefix}${REDACTED}`);
  apply(STANDALONE_BEARER_RE, (_m: string, prefix: string): string => `${prefix}${REDACTED}`);
  apply(URL_QUERY_SECRET_RE, (_m: string, prefix: string): string => `${prefix}${REDACTED}`);
  apply(
    ENV_OR_KV_SECRET_RE,
    (_m: string, prefix: string, _val: string, suffix: string): string =>
      `${prefix}${REDACTED}${suffix}`,
  );

  const entropy = scrubHighEntropy(current);
  current = entropy.text;
  scrubbedCount += entropy.scrubbedCount;

  const trimmed = current.trim();
  const capped = trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
  return { text: capped, scrubbedCount };
}

/** Convenience wrapper returning only the scrubbed string. */
export function sanitizeSecrets(value: string, maxLength = 4_000): string {
  return sanitizeSecretsText(value, maxLength).text;
}

/**
 * Strips URL userinfo credentials, omits same-origin host when running in a
 * browser, and scrubs secret query parameters for safe telemetry recording.
 */
export function sanitizeUrlForTelemetry(rawUrl: string): SanitizeSecretsResult {
  let candidate: string;
  let extraScrubbed = 0;

  try {
    const base =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://alchm.invalid";
    const parsed = new URL(rawUrl, base);
    if (parsed.username !== "" || parsed.password !== "") {
      parsed.username = "";
      parsed.password = "";
      extraScrubbed += 1;
    }
    const isSameOrigin = parsed.origin === base;
    candidate = isSameOrigin
      ? `${parsed.pathname}${parsed.search}`
      : `${parsed.origin}${parsed.pathname}${parsed.search}`;
  } catch {
    candidate = rawUrl.replace(/\/\/[^/\s@]+@/, "//");
    if (candidate !== rawUrl) {
      extraScrubbed += 1;
    }
  }

  const scrubbed = sanitizeSecretsText(candidate, 512);
  return {
    text: scrubbed.text,
    scrubbedCount: scrubbed.scrubbedCount + extraScrubbed,
  };
}
