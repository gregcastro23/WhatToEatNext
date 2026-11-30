import { NextResponse, type NextRequest } from "next/server";
import { getUserIdFromRequest } from "@/lib/auth/validateRequest";
import { _logger } from "@/lib/logger";
import { feedDatabase } from "@/services/feedDatabaseService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ userId: string }> }): Promise<NextResponse> {
  try {
    const { userId } = await params;
    const { searchParams } = new URL(request.url);
    const parsedLimit = Number.parseInt(searchParams.get("limit") ?? "20", 10);
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 20;
    const parsedOffset = Number.parseInt(searchParams.get("offset") ?? "0", 10);
    const offset = Number.isFinite(parsedOffset) ? Math.max(parsedOffset, 0) : 0;

    let viewerId: string | null = null;
    try {
      viewerId = await getUserIdFromRequest(request);
    } catch {
      viewerId = null;
    }

    const includeConcealed = viewerId !== null && viewerId === userId;
    const events = await feedDatabase.getEventsByActor(userId, limit, offset, {
      includeConcealed,
    });

    return NextResponse.json({
      success: true,
      events,
    });
  } catch (error) {
    _logger.error("[GET /api/users/:userId/feed] error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch user feed events." },
      { status: 500 },
    );
  }
}
