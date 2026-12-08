import { NextResponse } from "next/server";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { buildCookCardIdentity } from "@/lib/feed/cookCard";
import { storeCookPhoto } from "@/lib/feed/cookPhotoStorage";
import { FEED_SHARE_PAYLOADS } from "@/lib/feed/feedPayloadRules";
import { nextLunarTable } from "@/lib/feed/lunarTables";
import { _logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rateLimit";
import { isReservedAdaptation } from "@/lib/recipes/savedAdaptationSchemas";
import { FeedShareRequestSchema } from "@/lib/validation/apiSchemas";
import { feedDatabase } from "@/services/feedDatabaseService";
import { questService } from "@/services/QuestService";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const user = await getDatabaseUserFromRequest(request);
    const userId = user?.id;
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }

    const rl = await rateLimit(request, { window: 60_000, max: 10, bucket: "feed-share", identifier: userId });
    if (!rl.allowed) return rl.response!;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON in request body" },
        { status: 400 },
      );
    }

    const parsed = FeedShareRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "shareType is required" },
        { status: 400 },
      );
    }

    const { shareType, shareName, shareIdentity, payload } = parsed.data;
    if (isReservedAdaptation(typeof payload?.source === "string" ? payload.source : undefined, payload)) {
      return NextResponse.json({ success: false, message: "Saved adaptation provenance cannot be supplied by a generic share." }, { status: 400 });
    }

    // Only the fields this share type's composer sends are stored.
    const fields = FEED_SHARE_PAYLOADS[shareType].safeParse(payload ?? {});
    if (!fields.success) {
      return NextResponse.json({ success: false, message: "Invalid share payload." }, { status: 400 });
    }

    // Per-post identity choice: `shareIdentity` is canonical, legacy
    // `shareName` accepted as an alias. Absent = inherit the user's
    // share_identity default (createEvent resolves + stamps it).
    const requestedShare: boolean | undefined =
      typeof shareIdentity === "boolean"
        ? shareIdentity
        : typeof shareName === "boolean"
          ? shareName
          : undefined;

    let eventType: string;
    let questEvent: string;
    let cardExtras: Record<string, unknown> = {};

    if (shareType === "menu") {
      eventType = "weekly_menu";
      questEvent = "share_menu_feed";
    } else if (shareType === "recipe") {
      eventType = "recipe_generation";
      questEvent = "share_recipe_feed";
    } else if (shareType === "preferences") {
      eventType = "share_preferences_feed";
      questEvent = "share_preferences_feed";
    } else {
      // Cooked-it dish card: chart-persona identity + transit line, computed
      // once at share time; photo (a data URL from /api/food-lab/upload) is
      // persisted to R2 so the feed row carries a URL, not base64. Posts made
      // while a lunar table is open attach to it automatically.
      eventType = "made_it";
      questEvent = "share_recipe_feed";

      const recipeName = typeof payload?.recipeName === "string" ? payload.recipeName.slice(0, 160) : null;
      if (!recipeName) {
        return NextResponse.json(
          { success: false, message: "payload.recipeName is required for cooked shares" },
          { status: 400 }
        );
      }

      const identity = await buildCookCardIdentity(user.profile.natalChart ?? null);

      let photoUrl: string | null = null;
      if (typeof payload?.photoDataUrl === "string") {
        photoUrl = await storeCookPhoto(userId, payload.photoDataUrl);
      }

      const table = nextLunarTable();
      cardExtras = {
        card: "cooked",
        persona: identity.persona,
        signature: identity.signature,
        transitLine: identity.transitLine,
        photoUrl,
        tableKey: table?.isOpen ? table.key : null,
      };
    }

    // Build metadata payload. Identity is stamped by createEvent (v2 stamp +
    // legacy shareName mirror): cooked cards now join the default like every
    // other share (locked decision 4 — real identity by default; the per-post
    // "Post anonymously" toggle restores pure chart-persona mode). The parsed
    // fields carry no identity, card or photo keys, so a client cannot forge them.
    const metadataPayload = {
      ...fields.data,
      ...cardExtras,
    };

    // 1. Record the feed event
    const success = await feedDatabase.createEvent(
      userId,
      eventType,
      metadataPayload,
      true,
      requestedShare === undefined ? undefined : { share: requestedShare },
    );
    if (!success) {
      return NextResponse.json(
        { success: false, message: "Failed to post to feed" },
        { status: 500 }
      );
    }

    // 2. Report the quest event to QuestService
    const completedQuests = await questService.reportEvent(userId, questEvent);

    return NextResponse.json({
      success: true,
      message: "Successfully shared to community feed!",
      completedQuests,
      card: shareType === "cooked" ? cardExtras : undefined,
    });
  } catch (error) {
    _logger.error("Feed share POST error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
