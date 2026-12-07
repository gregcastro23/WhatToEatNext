/**
 * JWT Validation Utility for Next.js API Routes
 * Validates authentication tokens from cookies or Authorization header.
 * Uses NextAuth session as primary auth and legacy JWT as fallback.
 *
 * @file src/lib/auth/validateRequest.ts
 */

import { jwtVerify, errors as JOSEerrors } from "jose";
import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/auth/adminEmails";
import { resolveAgentsBridgeUser } from "@/lib/auth/agentsBridge";
import { UserRole } from "@/lib/auth/roles";
import { applyRequestAuthOrigin } from "@/lib/auth/runtimeOrigin";
import { _logger } from "@/lib/logger";
import type { UserWithProfile } from "@/services/userDatabaseService";
import type { NextRequest } from "next/server";

type AuthResolver = typeof import("@/lib/auth/auth").auth;
type FullUserDatabase =
  typeof import("@/services/userDatabaseService").userDatabase;
type UserDatabaseResolver = Pick<
  FullUserDatabase,
  "getUserById" | "getUserByEmail"
> &
  Partial<Pick<FullUserDatabase, "isUserActiveById" | "createUser">>;

type AuthLoader = () => Promise<AuthResolver | null>;
type UserDatabaseLoader = () => Promise<UserDatabaseResolver | null>;

// Dynamic import for auth to avoid pulling in Node.js deps at bundle time
// This allows edge routes to use validateRequest when auth callbacks aren't needed
const defaultAuthLoader: AuthLoader = async () => {
  try {
    const { auth } = await import("@/lib/auth/auth");
    return auth;
  } catch {
    return null;
  }
};

// Dynamic import for userDatabase to support edge runtime
// Edge routes will gracefully skip DB lookups
const defaultUserDatabaseLoader: UserDatabaseLoader = async () => {
  try {
    const { userDatabase } = await import("@/services/userDatabaseService");
    return userDatabase;
  } catch {
    return null;
  }
};

let authLoader: AuthLoader = defaultAuthLoader;
let userDatabaseLoader: UserDatabaseLoader = defaultUserDatabaseLoader;

export function __setValidateRequestTestLoaders(loaders: {
  authLoader?: AuthLoader;
  userDatabaseLoader?: UserDatabaseLoader;
}): void {
  if (loaders.authLoader) {
    ({ authLoader } = loaders);
  }
  if (loaders.userDatabaseLoader) {
    ({ userDatabaseLoader } = loaders);
  }
}

export function __resetValidateRequestTestLoaders(): void {
  authLoader = defaultAuthLoader;
  userDatabaseLoader = defaultUserDatabaseLoader;
  _jwtSecret = null;
}

const getAuth = () => authLoader();
const getUserDatabase = () => userDatabaseLoader();

/** Thrown when `JWT_SECRET` is unset or empty at token verification time. */
export class JwtSecretMissingError extends Error {
  constructor() {
    super("JWT_SECRET environment variable is not set");
    this.name = "JwtSecretMissingError";
  }
}

// JWT Secret - lazy initialization
let _jwtSecret: Uint8Array | null = null;
function getJWTSecret(): Uint8Array {
  if (_jwtSecret) return _jwtSecret;
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    _logger.error(
      "[validateRequest] JWT_SECRET environment variable is not set; refusing bearer JWT verification.",
    );
    throw new JwtSecretMissingError();
  }
  // jose expects a Uint8Array for the secret
  _jwtSecret = new TextEncoder().encode(secret);
  return _jwtSecret;
}

/**
 * Token payload structure
 */
export interface TokenPayload {
  userId: string;
  email: string;
  roles: string[];
  scopes: string[];
  iat: number;
  exp: number;
  iss: string;
}

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  user?: TokenPayload;
  error?: string;
  statusCode?: number;
}

/**
 * Extract JWT token from request
 */
export function extractToken(request: NextRequest): string | null {
  // Check Authorization header first
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  // Check cookies
  const cookieToken =
    request.cookies.get("accessToken")?.value ??
    request.cookies.get("auth_token")?.value;
  if (cookieToken) {
    return cookieToken;
  }

  return null;
}

/**
 * Validate JWT token and return user payload
 */
function parseTokenPayload(raw: unknown): TokenPayload | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const userId = "userId" in raw ? raw.userId : undefined;
  const email = "email" in raw ? raw.email : undefined;
  const roles = "roles" in raw ? raw.roles : undefined;
  const scopes = "scopes" in raw ? raw.scopes : undefined;
  const iat = "iat" in raw ? raw.iat : undefined;
  const exp = "exp" in raw ? raw.exp : undefined;
  const iss = "iss" in raw ? raw.iss : undefined;
  if (typeof userId !== "string" || typeof email !== "string") return null;
  return {
    userId,
    email,
    roles: Array.isArray(roles)
      ? roles.filter((r): r is string => typeof r === "string")
      : [],
    scopes: Array.isArray(scopes)
      ? scopes.filter((s): s is string => typeof s === "string")
      : [],
    iat: typeof iat === "number" ? iat : 0,
    exp: typeof exp === "number" ? exp : 0,
    iss: typeof iss === "string" ? iss : "",
  };
}

export async function validateToken(token: string): Promise<ValidationResult> {
  let decoded: TokenPayload;
  try {
    // Validate using legacy JWT
    const { payload } = await jwtVerify(token, getJWTSecret(), {
      algorithms: ["HS256"],
    });
    const parsed = parseTokenPayload(payload);
    if (!parsed) {
      return {
        valid: false,
        error: "Invalid token payload",
        statusCode: 401,
      };
    }
    decoded = parsed;
  } catch (error) {
    if (error instanceof JwtSecretMissingError) {
      return {
        valid: false,
        error: "Authentication service misconfigured",
        statusCode: 503,
      };
    }
    if (error instanceof JOSEerrors.JWTExpired) {
      return {
        valid: false,
        error: "Token has expired",
        statusCode: 401,
      };
    }
    if (
      error instanceof JOSEerrors.JWSInvalid ||
      error instanceof JOSEerrors.JWTInvalid
    ) {
      return {
        valid: false,
        error: "Invalid token",
        statusCode: 401,
      };
    }
    return {
      valid: false,
      error: "Token validation failed",
      statusCode: 401,
    };
  }

  // Verify user still exists and is active (skipped on edge runtime)
  const userDatabase = await getUserDatabase();
  if (userDatabase) {
    let active: boolean | null;
    try {
      if (typeof userDatabase.isUserActiveById === "function") {
        active = await userDatabase.isUserActiveById(decoded.userId);
      } else {
        const user = await userDatabase.getUserById(decoded.userId);
        active = user ? user.isActive : null;
      }
    } catch (error) {
      _logger.error(
        `[validateToken] Database availability check failed for user ${decoded.userId}:`,
        error,
      );
      return {
        valid: false,
        error: "Authentication service temporarily unavailable",
        statusCode: 503,
      };
    }

    if (!active) {
      return {
        valid: false,
        error: "User account is inactive or deleted",
        statusCode: 401,
      };
    }
  }
  // On edge runtime, skip DB check and trust the JWT

  return {
    valid: true,
    user: decoded,
  };
}

/** The admin role counts only for an allowlisted email, whatever a session or token claims. */
function allowlistedRoles(roles: string[], email: string | null | undefined): string[] {
  return isAdminEmail(email) ? roles : roles.filter((role) => role !== "admin");
}

/**
 * Validate request and return user or error response.
 * Checks NextAuth session first, then falls back to legacy JWT.
 */
export async function validateRequest(
  request: NextRequest,
): Promise<{ user: TokenPayload } | { error: NextResponse }> {
  // Ensure AUTH_URL is correctly set for the current request to avoid 401 mismatches
  applyRequestAuthOrigin(request);

  // 1. Try NextAuth session first (dynamically imported for edge compatibility)
  try {
    const auth = await getAuth();
    if (auth) {
      // auth() without args reads cookies via next/headers in Node.js Route Handlers.
      // Passing the request object does NOT work reliably in NextAuth v5 beta.
      const session = await auth();
      if (session?.user) {
        const sessionUser = session.user as { role?: unknown };
        const sessionRole = typeof sessionUser.role === "string" ? sessionUser.role : "user";
        const roles =
          sessionRole === "admin" ? ["admin", "user"] : ["user"];
        return {
          user: {
            userId: session.user.id ?? "",
            email: session.user.email ?? "",
            roles: allowlistedRoles(roles, session.user.email),
            scopes: [],
            iat: 0,
            exp: 0,
            iss: "next-auth",
          },
        };
      }
    }
  } catch (err) {
    _logger.error(`[validateRequest] NextAuth session check failed for ${request.nextUrl.pathname}:`, err);
    // NextAuth session check failed, fall through to JWT
  }

  // 2. Fall back to legacy JWT token
  const token = extractToken(request);
  if (!token) {
    return {
      error: NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 },
      ),
    };
  }

  const result = await validateToken(token);

  if (!result.valid || !result.user) {
    return {
      error: NextResponse.json(
        { success: false, message: result.error ?? "Unauthorized" },
        { status: result.statusCode ?? 401 },
      ),
    };
  }

  const { user } = result;
  return { user: { ...user, roles: allowlistedRoles(user.roles, user.email) } };
}

/**
 * Validate request requires admin role
 */
export async function validateAdminRequest(
  request: NextRequest,
): Promise<{ user: TokenPayload } | { error: NextResponse }> {
  const result = await validateRequest(request);

  if ("error" in result) {
    return result;
  }

  if (!result.user.roles.includes("admin") || !isAdminEmail(result.user.email)) {
    return {
      error: NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 },
      ),
    };
  }

  return result;
}

/**
 * Helper to get userId from request: NextAuth session, then bearer token, then
 * the agents bridge. Returns null if none identify a user.
 *
 * There is deliberately NO query-param fallback. One existed until #632 and was
 * a live production auth bypass — `?userId=<uuid>` returned that account's data
 * with no cookie and no header. Do not reintroduce it: `getDatabaseUserFromRequest`
 * guards the spend paths by calling this function, so a fallback here silently
 * becomes a fallback for money.
 */
export async function getUserIdFromRequest(
  request: NextRequest,
): Promise<string | null> {
  // Ensure AUTH_URL is correctly set for the current request
  applyRequestAuthOrigin(request);

  // Try NextAuth session first (dynamically imported for edge compatibility)
  try {
    const auth = await getAuth();
    if (auth) {
      const session = await auth();

      if (session?.user) {
        const sessionUserId = (session.user.id ?? "").trim();
        const sessionEmail = (session.user.email ?? "").trim().toLowerCase();

        // Resolve against DB when available to avoid OAuth-sub-vs-UUID mismatches.
        try {
          const userDb = await getUserDatabase();
          if (userDb) {
            if (sessionUserId) {
              const byId = await userDb.getUserById(sessionUserId);
              if (byId) {
                return byId.id;
              }
            }
            if (sessionEmail) {
              const byEmail = await userDb.getUserByEmail(sessionEmail);
              if (byEmail) {
                return byEmail.id;
              }
            }
          }
        } catch (dbError) {
          _logger.error("[getUserIdFromRequest] Database resolution failed:", dbError);
          // Continue to edge/no-DB fallback
        }

        // Edge/no-DB fallback: still return session user id if present.
        if (sessionUserId) {
          return sessionUserId;
        }
      }
    }
  } catch (err) {
    _logger.error(`[getUserIdFromRequest] NextAuth error for ${request.nextUrl.pathname}:`, err);
  }

  // Try token
  const token = extractToken(request);
  if (token) {
    const result = await validateToken(token);
    if (result.valid && result.user) {
      return result.user.userId;
    }
  }

  // Reverse cross-site bridge: a user signed in only on the agents app
  // (agents.alchm.kitchen) carries no WTEN session/JWT. Validate the agents
  // session and resolve the matching WTEN user by email. Fail-open to the
  // next fallback so this never regresses normal auth.
  try {
    const bridged = await resolveAgentsBridgeUser(
      request.headers.get("cookie"),
    );
    if (bridged?.email) {
      const userDb = await getUserDatabase();
      if (userDb) {
        const wtenUser = await userDb.getUserByEmail(bridged.email);
        if (wtenUser) {
          return wtenUser.id;
        }
      }
    }
  } catch (err) {
    _logger.error(
      `[getUserIdFromRequest] agents bridge failed for ${request.nextUrl.pathname}:`,
      err,
    );
  }

  return null;
}

/**
 * Helper to get the actual UserWithProfile from the database, resolving ID mismatches.
 * Tries userId first, then falls back to session email.
 */
export async function getDatabaseUserFromRequest(
  request: NextRequest,
): Promise<UserWithProfile | null> {
  // Ensure AUTH_URL is correctly set for the current request
  applyRequestAuthOrigin(request);

  const userId = await getUserIdFromRequest(request);
  let user: UserWithProfile | null = null;

  const userDb = await getUserDatabase();
  if (!userDb) {
    _logger.error("[getDatabaseUserFromRequest] userDatabase unavailable");
    return null;
  }

  if (userId) {
    user = await userDb.getUserById(userId);
  }

  // If userId lookup failed (e.g. Google sub vs DB id mismatch), try email
  if (!user) {
    try {
      const auth = await getAuth();
      if (auth) {
        const session = await auth();
        if (session?.user?.email) {
          try {
            user = await userDb.getUserByEmail(session.user.email);
          } catch (lookupError) {
            _logger.error("[getDatabaseUserFromRequest] Database lookup failed, attempting JIT creation:", lookupError);
          }

          if (!user && typeof userDb.createUser === "function") {
            _logger.error("[getDatabaseUserFromRequest] User authenticated via NextAuth but missing or lookup failed in Postgres. JIT healing sequence initiated.", { path: request.nextUrl.pathname, email: session.user.email });
            try {
              user = await userDb.createUser({
                email: session.user.email,
                name: session.user.name ?? "Cosmic Citizen",
                ...(session.user.image ? { image: session.user.image } : {}),
                roles: isAdminEmail(session.user.email) ? [UserRole.ADMIN, UserRole.USER] : [UserRole.USER],
              });
            } catch (createError) {
              // Re-throw so the calling route can return 503 instead of silently
              // proceeding with a null user, which would produce a misleading 401.
              _logger.error("[getDatabaseUserFromRequest] JIT creation failed — DB unavailable:", { path: request.nextUrl.pathname, email: session.user.email, error: createError instanceof Error ? createError.message : String(createError) });
              throw createError;
            }
          }
        }
      }
    } catch (err) {
      _logger.error("[getDatabaseUserFromRequest] Auth session check failed:", err);
    }
  }

  if (!user) {
    _logger.error(`[getDatabaseUserFromRequest] Failed to resolve user for ${request.nextUrl.pathname}`);
  }

  return user;
}

export default {
  extractToken,
  validateToken,
  validateRequest,
  validateAdminRequest,
  getUserIdFromRequest,
  getDatabaseUserFromRequest,
};
