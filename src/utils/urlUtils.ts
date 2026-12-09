/**
 * URL Utilities for alchm.kitchen
 */

import { ASSET_DOMAIN } from "@/constants";

const upgradeIngredientPngToWebp = (path: string): string => {
  if (
    (path.startsWith("ingredients/") || path.startsWith("/api/assets/ingredients/")) &&
    path.toLowerCase().endsWith(".png")
  ) {
    return `${path.slice(0, -4)}.webp`;
  }
  return path;
};

/**
 * Construct an asset URL (R2 bucket objects)
 */
export const getAssetUrl = (path: string | null | undefined): string | undefined => {
  if (!path) return undefined;

  // If it's already an absolute URL, return it
  if (path.startsWith("http")) return path;

  const normalized = upgradeIngredientPngToWebp(path);

  // If it's a relative path starting with common asset folders, prefix with ASSET_DOMAIN
  if (
    normalized.startsWith("ingredients/") ||
    normalized.startsWith("recipes/") ||
    normalized.startsWith("images/")
  ) {
    return `${ASSET_DOMAIN}/${normalized}`;
  }

  return normalized;
};

/**
 * Returns the base URL for API routes.
 */
export const getApiBaseUrl = (): string => {
  if (typeof window === "undefined") {
    // Server-side: use absolute URL from environment variables
    return (
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
      "http://localhost:3000"
    );
  }

  // Client-side: use relative URL if backend is proxied, or absolute if explicitly set
  return process.env.NEXT_PUBLIC_BACKEND_URL ?? "";
};

/**
 * Helper to construct an API URL
 */
export const getApiUrl = (path: string): string => {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  // If we have a baseUrl, use it. If not, return the relative path.
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
};

/**
 * Returns the absolute base URL of *this* Next.js app for server-side
 * self-fetches (Node `fetch` rejects relative paths). Prefer the
 * production alias over the deployment URL — Vercel's deployment URL
 * is gated by Deployment Protection and returns 401 to internal
 * fetches that do not carry the bypass header. The production alias
 * (e.g. `alchm.kitchen`) is not gated.
 *
 * Resolution order:
 *   1. NEXT_PUBLIC_SITE_URL / SITE_URL   — explicit override
 *   2. VERCEL_PROJECT_PRODUCTION_URL     — Vercel-managed production alias
 *   3. VERCEL_URL                        — deployment URL (last resort,
 *                                          may be Deployment-Protection-gated)
 *   4. http://localhost:${PORT||3000}    — local dev
 *
 * Browser callers should keep using relative `/api/...` paths instead.
 */
export const getSelfBaseUrl = (): string => {
  const explicit =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ??
    process.env.SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const productionAlias = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (productionAlias) {
    return `https://${productionAlias.replace(/^https?:\/\//, "")}`;
  }

  const deploymentUrl = process.env.VERCEL_URL?.trim();
  if (deploymentUrl) {
    return `https://${deploymentUrl.replace(/^https?:\/\//, "")}`;
  }

  const port = process.env.PORT ?? "3000";
  return `http://localhost:${port}`;
};

/**
 * Is `base` safe to commit into a PERMANENT public reference (an on-chain
 * `contentURI`/`metadataURI`)? False for localhost/loopback, and false for a
 * bare Vercel DEPLOYMENT URL that differs from the production alias — those are
 * Deployment-Protection-gated and return 401 to the public, so committing one
 * on-chain permanently points the token at a door that will never open.
 */
export const isPublicCommitmentBase = (base: string): boolean => {
  let host: string;
  try {
    host = new URL(base).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".localhost")) {
    return false;
  }
  const deployment = process.env.VERCEL_URL?.trim().replace(/^https?:\/\//, "").toLowerCase();
  const productionAlias = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
    .replace(/^https?:\/\//, "")
    .toLowerCase();
  if (deployment && host === deployment && host !== productionAlias) {
    return false;
  }
  return true;
};
