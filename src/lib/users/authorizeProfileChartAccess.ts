import { NextResponse, type NextRequest } from "next/server";
import { isAgentAccount, isAgentEmail } from "@/lib/agents/canonicalizeAgentEmail";
import { getUserIdFromRequest } from "@/lib/auth/validateRequest";
import { executeQuery } from "@/lib/database";

export interface ProfileChartRow {
  user_id: string;
  email: string;
  is_agent: boolean;
  natal_chart: unknown;
}

export type ProfileChartAccessResult =
  | { ok: true; row: ProfileChartRow }
  | { ok: false; response: NextResponse };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function notFoundResult(message: string): ProfileChartAccessResult {
  return {
    ok: false,
    response: NextResponse.json({ success: false, message }, { status: 404 }),
  };
}

async function fetchProfileChartRow(
  userId: string,
  isUuid: boolean,
): Promise<ProfileChartRow | undefined> {
  const lookupColumn = isUuid
    ? "u.id::text = $1"
    : "((LOWER(u.email) = LOWER($1) OR LOWER(u.email) = LOWER($1) || '@agentic.alchm.kitchen' OR LOWER(u.email) = LOWER($1) || '@agents.alchm.kitchen') AND (COALESCE(u.is_agent, false) = true OR LOWER(u.email) LIKE '%@agentic.alchm.kitchen' OR LOWER(u.email) LIKE '%@agents.alchm.kitchen'))";

  const profileResult = await executeQuery<ProfileChartRow>(
    `SELECT u.id AS user_id, u.email, COALESCE(u.is_agent, false) AS is_agent, up.natal_chart
       FROM users u
       LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE ${lookupColumn}
      LIMIT 1`,
    [userId],
  );
  return profileResult.rows[0];
}

async function checkHumanOwnerAccess(
  request: NextRequest,
  ownerId: string,
): Promise<NextResponse | null> {
  const viewerId = await getUserIdFromRequest(request).catch(() => null);
  if (!viewerId) {
    return NextResponse.json(
      { success: false, message: "Authentication required" },
      { status: 401 },
    );
  }
  if (viewerId !== ownerId) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  }
  return null;
}

/**
 * Resolve a target user's natal chart row and enforce privacy boundaries:
 * agent accounts stay public (UUID, agent email, or agent slug), while
 * human accounts require UUID lookup and an authenticated owner session.
 */
export async function authorizeProfileChartAccess(
  request: NextRequest,
  userId: string,
  notFoundMessage: string,
): Promise<ProfileChartAccessResult> {
  const isUuid = UUID_PATTERN.test(userId);
  if (!isUuid && userId.includes("@") && !isAgentEmail(userId)) {
    return notFoundResult(notFoundMessage);
  }

  const row = await fetchProfileChartRow(userId, isUuid);
  if (!row) {
    return notFoundResult(notFoundMessage);
  }

  const isAgent = isAgentAccount(row);
  if (!isUuid && !isAgent) {
    return notFoundResult(notFoundMessage);
  }

  if (!isAgent) {
    const authError = await checkHumanOwnerAccess(request, row.user_id);
    if (authError) {
      return { ok: false, response: authError };
    }
  }

  return { ok: true, row };
}
