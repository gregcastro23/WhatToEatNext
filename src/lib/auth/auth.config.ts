/**
 * NextAuth.js Edge-Compatible Configuration
 *
 * This file contains ONLY the auth configuration that is safe to import
 * from Edge Runtime contexts (e.g., Next.js middleware). It must NOT
 * import any Node.js-only modules (pg, jsonwebtoken, bcryptjs, etc.).
 *
 * Server-only callbacks (signIn, jwt with DB lookups) live in auth.ts,
 * which extends this config.
 *
 * @file src/lib/auth/auth.config.ts
 */

import Google from "next-auth/providers/google";
import { safeAppPath } from "../security/safeAppPath";
import { allowlistedRole } from "./adminEmails";
import {
  SESSION_MAX_AGE_SECONDS,
  evaluateSessionLifetime,
} from "./sessionLifetime";
import type { NextAuthConfig, Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import type { Provider } from "next-auth/providers";

/**
 * Resolve the auth secret. In preview/development environments where AUTH_SECRET
 * is not configured (e.g., dependabot PRs), use a placeholder to prevent
 * MissingSecret crashes. Auth features won't work, but the app won't 500.
 */
function getAuthSecret(): string | undefined {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }
  if (
    process.env.VERCEL_ENV === "preview" ||
    process.env.NODE_ENV === "development"
  ) {
    return `placeholder-secret-${process.env.VERCEL_GIT_COMMIT_SHA ?? "dev"}`;
  }
  return undefined;
}

interface AmazonProfile {
  user_id: string;
  name: string;
  email: string;
}

function buildProviders(): Provider[] {
  const googleConfig: { clientId?: string; clientSecret?: string } = {};
  if (process.env.AUTH_GOOGLE_ID) googleConfig.clientId = process.env.AUTH_GOOGLE_ID;
  if (process.env.AUTH_GOOGLE_SECRET) googleConfig.clientSecret = process.env.AUTH_GOOGLE_SECRET;

  const providers: Provider[] = [
    Google(googleConfig),
  ];

  if (process.env.AUTH_AMAZON_ID && process.env.AUTH_AMAZON_SECRET) {
    providers.push({
      id: "amazon",
      name: "Amazon",
      type: "oauth",
      clientId: process.env.AUTH_AMAZON_ID,
      clientSecret: process.env.AUTH_AMAZON_SECRET,
      authorization: {
        url: "https://www.amazon.com/ap/oa",
        params: { scope: "profile" },
      },
      token: "https://api.amazon.com/auth/o2/token",
      userinfo: "https://api.amazon.com/user/profile",
      profile(profile: AmazonProfile) {
        return {
          id: profile.user_id,
          name: profile.name,
          email: profile.email,
          image: null,
        };
      },
      style: { bg: "#FF9900", text: "#000" },
    });
  }

  return providers;
}

const authSecret = getAuthSecret();

export const authConfig = {
  ...(authSecret ? { secret: authSecret } : {}),
  trustHost: true,
  providers: buildProviders(),
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS, // 30 days - keep users logged in
    updateAge: 24 * 60 * 60, // Refresh JWT once per day
  },
  pages: {
    signIn: "/login",
    error: "/auth/error",
  },
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === "production" ? `__Secure-authjs.session-token` : `authjs.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        ...(process.env.NODE_ENV === "production" ? { domain: ".alchm.kitchen" } : {}),
      },
    },
    pkceCodeVerifier: {
      name: "authjs.pkce.code_verifier",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 900, // 15 minutes
      },
    },
  },
  callbacks: {
    /**
     * Custom redirect callback to support cross-subdomain SSO.
     * By default, NextAuth blocks redirects to origins other than baseUrl.
     * This allows redirects back to agents.alchm.kitchen or other subdomains,
     * over https. On this origin only a page of the app is allowed.
     */
    redirect({ url, baseUrl }): string {
      // Relative and same-origin callback URLs
      const path = safeAppPath(url, { origin: baseUrl });
      if (path !== null) return `${baseUrl}${path}`;

      // Callback URLs on another alchm.kitchen host (including subdomains)
      try {
        const target = new URL(url);
        const { hostname } = target;
        if (
          target.origin !== baseUrl &&
          target.protocol === "https:" &&
          (hostname.endsWith(".alchm.kitchen") || hostname === "alchm.kitchen")
        ) {
          // The parsed form, so the destination is exactly what was checked.
          return target.href;
        }
      } catch {
        // Fallback for invalid URLs
      }

      return baseUrl;
    },

    /**
     * Runs in middleware (currently Node.js runtime per src/middleware.ts).
     * The session object here is populated from the JWT cookie, which
     * was enriched by the jwt/session callbacks in auth.ts during sign-in.
     *
     * Server-only modules must still be dynamically imported so this file
     * stays loadable from any context that imports authConfig.
     */
    async authorized({ auth: session, request }): Promise<Response | boolean> {
      const { pathname } = request.nextUrl;

      // Protected routes requiring authentication.
      //
      // ⚠️ The chart routes are listed TWICE on purpose: once at their legacy
      // path and once under /celestial-lab. The legacy paths 307 to the new
      // ones, but a redirect is not a guarantee — it can be removed, and a
      // client-side transition can evaluate this against the pre-redirect URL.
      // Keeping both means neither the old nor the new path is ever the
      // unprotected one.
      //
      // ⚠️ Per-leaf, never `/celestial-lab` wholesale: /celestial-lab/mechanics
      // is the new home of the deliberately-public planetary surface. Gating
      // the whole lab would break it, and a signed-in developer would never
      // notice. Pinned by src/config/__tests__/middleware.matcher.test.ts.
      const isProtected =
        pathname.startsWith("/profile") ||
        pathname.startsWith("/onboarding") ||
        pathname.startsWith("/admin") ||
        pathname.startsWith("/birth-chart") ||
        pathname.startsWith("/current-chart") ||
        pathname.startsWith("/celestial-lab/standing-chart") ||
        pathname.startsWith("/celestial-lab/current-chart");

      // Not authenticated -> redirect to login for protected routes
      if (isProtected && !session?.user) {
        return Response.redirect(new URL("/login", request.nextUrl.origin));
      }

      if (session?.user) {
        const { user } = session;
        const onboardingComplete = user.onboardingComplete === true;
        const _isAdmin = user.role === "admin";

        // Soft session revocation: when AUTH_REVOCATION_CHECK=on, look up
        // the jti against the Redis/Postgres revocation store. If the
        // session has been revoked, redirect to /login.
        if (
          process.env.AUTH_REVOCATION_CHECK === "on" &&
          isProtected &&
          typeof user.sessionId === "string" &&
          user.sessionId.length > 0
        ) {
          const { isJtiRevoked } = await import("./sessionRevocation");
          if (await isJtiRevoked(user.sessionId)) {
            return Response.redirect(new URL("/login", request.nextUrl.origin));
          }
        }

        // Also check the short-lived cookie set after onboarding completes.
        const onboardingCookie = request.cookies.get("onboarding_completed")?.value === "1";

        // Authenticated but onboarding incomplete -> force /onboarding
        if (!onboardingComplete && !onboardingCookie && pathname.startsWith("/profile")) {
          const onboardingUrl = new URL("/onboarding", request.nextUrl.origin);
          const originalPath =
            request.nextUrl.pathname + request.nextUrl.search;
          onboardingUrl.searchParams.set("return", originalPath);
          return Response.redirect(onboardingUrl);
        }

        // Authenticated and onboarding complete -> skip onboarding page
        if ((onboardingComplete || onboardingCookie) && pathname.startsWith("/onboarding")) {
          return Response.redirect(
            new URL("/profile", request.nextUrl.origin),
          );
        }

        // Admin route protection
        if (pathname.startsWith("/admin") && user.role !== "admin") {
          return Response.redirect(
            new URL("/profile", request.nextUrl.origin),
          );
        }
      }

      return true;
    },

    /**
     * Maps JWT token fields to the session object.
     * This is edge-safe (no Node.js APIs) and is included here so
     * the middleware's authorized() callback can read custom fields.
     */
    session({ session, token }): Session {
      // Use DB-backed userId only. token.sub can be OAuth provider subject,
      // which causes UUID mismatches in DB-backed API routes.
      session.user.id = token.userId ?? "";
      session.user.email = token.email ?? "";
      session.user.name = token.name ?? "";
      session.user.image = token.picture ?? "";
      // A token may carry a role stored before the allow-list applied to it.
      session.user.role = allowlistedRole(token.role ?? "user", token.email);
      session.user.onboardingComplete =
        token.onboardingComplete ?? false;
      const sessId = token.deviceSessionId ?? token.sessionId;
      if (sessId) {
        session.user.sessionId = sessId;
      }
      if (typeof token.authTime === "number") {
        session.user.authTime = token.authTime;
      }
      return session;
    },

    /**
     * Edge-safe JWT callback for middleware.
     * Enforces the 30-day absolute session lifetime cap and bounded legacy migration.
     *
     * Note on minting: @auth/core's session() invokes callbacks.jwt({ token, trigger?, session })
     * with no user/account context; initial sign-in is handled by auth.ts handlers. The minting
     * branch (isInitialSignIn) is therefore unreachable at the edge, but is preserved defensively.
     */
    jwt({ token, user, account }): JWT | null {
      const isInitialSignIn = Boolean(user) || Boolean(account);
      const evaluation = evaluateSessionLifetime({
        tokenAuthTime: token.authTime,
        hasAuthTimeClaim: "authTime" in token,
        isInitialSignIn,
      });

      if (!evaluation.valid) {
        return null;
      }

      token.authTime = evaluation.authTime;
      return token;
    },
  },
} satisfies NextAuthConfig;
