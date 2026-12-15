/**
 * The request the Auth.js route handlers receive: the incoming request
 * re-addressed to its resolved origin (see runtimeOrigin.ts).
 *
 * next-auth applies a static `AUTH_URL` / `NEXTAUTH_URL` over that origin, so
 * a value that disagrees with it is logged, once per server instance, instead
 * of surfacing only as a wrong OAuth redirect.
 */
import { createLogger } from "@/utils/logger";
import { authUrlEnvConflict, canonicalAuthRequest, readAuthOriginEnv } from "./runtimeOrigin";
import type { NextRequest } from "next/server";

const logger = createLogger("auth-origin");
let authUrlConflictReported = false;

export function authHandlerRequest(request: NextRequest): NextRequest {
  const env = readAuthOriginEnv();
  const canonical = canonicalAuthRequest(request, env);
  if (!authUrlConflictReported) {
    const conflict = authUrlEnvConflict(env, new URL(canonical.url).origin);
    if (conflict !== null) {
      authUrlConflictReported = true;
      logger.error(conflict);
    }
  }
  return canonical;
}
