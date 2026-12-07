/**
 * The signed-in user's id, or the 401 a route should answer with.
 *
 * The id comes only from the session or token (`getUserIdFromRequest`). Ids a
 * client sends in the query, headers or body are never read: anyone can send
 * anyone's.
 *
 * @file src/lib/auth/requireUserId.ts
 */

import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/auth/validateRequest";
import type { NextRequest } from "next/server";

export type SignedInUser = { userId: string } | { response: NextResponse };

export async function requireUserId(request: NextRequest): Promise<SignedInUser> {
  const userId = await getUserIdFromRequest(request);
  if (userId) return { userId };
  return {
    response: NextResponse.json({ success: false, error: "Sign in required" }, { status: 401 }),
  };
}
