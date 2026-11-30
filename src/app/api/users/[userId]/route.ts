/**
 * Public User Profile API
 * GET /api/users/:userId — returns the public-safe slice of a user/agent
 * profile, including bio, natal chart highlights, dominant element, the
 * most recent feed activity, and (PR 4) the social block: follower /
 * following / commensal counts, table counts (null when the PR 2 tables
 * schema is absent — clients hide those tiles), and the viewer's
 * relationship to the profile owner. Used by the /profile/[userId] page so
 * anyone can inspect an agent or human's alchemical identity without auth.
 */
import { NextResponse, type NextRequest } from "next/server";
import { isAgentAccount, isAgentEmail } from "@/lib/agents/canonicalizeAgentEmail";
import { toClassicalElement } from "@/lib/agents/consciousnessAxes";
import type { CraftedAgentProfile, HistoricalDiet } from "@/lib/agents/craftedAgentTypes";
import {
  agentSlugFromEmail,
  fetchAgentProfile,
  fetchAgentInteractions,
  fetchAgentActions,
  fetchAgentArtifacts,
  type AgentInteraction,
  type AgentAction,
  type AgentArtifact,
} from "@/lib/agents/fetchAgentProfile";
import { computeAgentProgression } from "@/lib/agents/levelingService";
import { resolveAgentAppearance } from "@/lib/agents/vessel-appearance-manifest";
import { getUserIdFromRequest } from "@/lib/auth/validateRequest";
import { executeQuery } from "@/lib/database";
import { relationExists } from "@/lib/database/relationExists";
import { resolveFeedActorReveal } from "@/lib/feed/identity";
import { followDatabase } from "@/services/followDatabaseService";
import { computeTasteGraph } from "@/services/userInteractionsService";
import type { ProfileSocialBlock } from "@/types/social";
import { createLogger } from "@/utils/logger";

const _logger = createLogger("users-api");

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

interface ProfileRow {
  user_id: string;
  email: string;
  is_agent: boolean;
  name: string | null;
  bio: string | null;
  natal_chart: unknown;
  natal_positions: unknown;
  dominant_element: string | null;
  birth_data: unknown;
  dietary_preferences: unknown;
  profile_layout: unknown;
  avatar_url: string | null;
  share_identity: boolean | null;
  created_at: string;
}

interface FeedRow {
  id: string;
  event_type: string;
  metadata_payload: unknown;
  created_at: string;
}

interface BalanceRow {
  spirit: string;
  essence: string;
  matter: string;
  substance: string;
}

function parseJsonField<T>(value: unknown, fallback: T): T {
  if (!value) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

/** COUNT of accepted commensalships (the mutual inner circle). */
async function commensalCount(userId: string): Promise<number> {
  const res = await executeQuery<{ n: string }>(
    `SELECT COUNT(*)::int AS n FROM commensalships
      WHERE status = 'accepted'
        AND (requester_id = $1::uuid OR addressee_id = $1::uuid)`,
    [userId],
  );
  return Number(res.rows[0]?.n ?? 0);
}

/**
 * Table stat tiles, guarded by to_regclass so this route works before the
 * PR 2 tables schema exists: null → the client hides the tiles entirely.
 */
async function tableCounts(
  userId: string,
): Promise<{ hosted: number; joined: number } | null> {
  if (!(await relationExists("public.tables", executeQuery))) return null;
  const res = await executeQuery<{ hosted: string; joined: string }>(
    `SELECT
       (SELECT COUNT(*) FROM tables t
         WHERE t.host_id = $1::uuid AND t.status <> 'cancelled') AS hosted,
       (SELECT COUNT(*) FROM table_members tm
          JOIN tables t ON t.id = tm.table_id
         WHERE tm.user_id = $1::uuid AND tm.rsvp_status = 'joined'
           AND t.host_id <> $1::uuid AND t.status <> 'cancelled') AS joined`,
    [userId],
  );
  return {
    hosted: Number(res.rows[0]?.hosted ?? 0),
    joined: Number(res.rows[0]?.joined ?? 0),
  };
}

/**
 * The viewer's relationship to the profile owner. Null when there is no
 * authenticated viewer, the viewer IS the owner, or the pair is blocked —
 * clients hide the follow button whenever this is null.
 */
async function viewerState(
  viewerId: string | null,
  ownerId: string,
): Promise<ProfileSocialBlock["viewer"]> {
  if (!viewerId || viewerId === ownerId) return null;
  const blocked = await executeQuery(
    `SELECT 1 FROM commensalships
      WHERE status = 'blocked'
        AND ((requester_id = $1::uuid AND addressee_id = $2::uuid)
          OR (requester_id = $2::uuid AND addressee_id = $1::uuid))
      LIMIT 1`,
    [viewerId, ownerId],
  );
  if (blocked.rows.length > 0) return null;
  const [followState, commensal] = await Promise.all([
    followDatabase.getFollowState(viewerId, ownerId),
    executeQuery(
      `SELECT 1 FROM commensalships
        WHERE status = 'accepted'
          AND ((requester_id = $1::uuid AND addressee_id = $2::uuid)
            OR (requester_id = $2::uuid AND addressee_id = $1::uuid))
        LIMIT 1`,
      [viewerId, ownerId],
    ),
  ]);
  return {
    follows: followState.follows,
    followedBy: followState.followedBy,
    isCommensal: commensal.rows.length > 0,
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
): Promise<NextResponse> {
  const { userId } = await params;
  if (!userId || typeof userId !== "string") {
    return NextResponse.json(
      { success: false, message: "userId required" },
      { status: 400 },
    );
  }

  // Allow lookup by uuid for any user, or by agent email / agentic slug for agents only.
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (!isUuid && userId.includes("@") && !isAgentEmail(userId)) {
    return NextResponse.json(
      { success: false, message: "Profile not found" },
      { status: 404 },
    );
  }

  const lookupColumn = isUuid
    ? "u.id::text = $1"
    : "((LOWER(u.email) = LOWER($1) OR LOWER(u.email) = LOWER($1) || '@agentic.alchm.kitchen' OR LOWER(u.email) = LOWER($1) || '@agents.alchm.kitchen') AND (COALESCE(u.is_agent, false) = true OR LOWER(u.email) LIKE '%@agentic.alchm.kitchen' OR LOWER(u.email) LIKE '%@agents.alchm.kitchen'))";

  try {
    const profileResult = await executeQuery<ProfileRow>(
      `SELECT u.id AS user_id, u.email, COALESCE(u.is_agent, false) AS is_agent,
              COALESCE(up.name, u.name) AS name, up.bio, up.natal_chart, up.natal_positions,
              up.dominant_element, up.birth_data, up.dietary_preferences, up.profile_layout,
              COALESCE(up.avatar_url, u.image) AS avatar_url,
              up.share_identity,
              u.created_at
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE ${lookupColumn}
        ORDER BY (LOWER(u.email) LIKE '%@agentic.alchm.kitchen') DESC,
                 (up.name IS NOT NULL) DESC,
                 (up.dietary_preferences IS NOT NULL) DESC
        LIMIT 1`,
      [userId],
    );

    const [row] = profileResult.rows;
    if (!row) {
      if (isUuid || userId.includes("@")) {
        return NextResponse.json(
          { success: false, message: "Profile not found" },
          { status: 404 },
        );
      }

      // Check if this slug corresponds to a canonical historical agent from ASOL
      const externalAgent = await fetchAgentProfile(userId);
      if (externalAgent) {
        const appearance = resolveAgentAppearance(userId);
        const rawChart = externalAgent.consciousness?.natalChart;
        const progression = computeAgentProgression({
          id: userId,
          name: externalAgent.name,
          consciousness: {
            ...(externalAgent.consciousness?.dominantElement
              ? { dominantElement: externalAgent.consciousness.dominantElement }
              : {}),
            ...(isRecord(rawChart) ? { natalChart: rawChart } : {}),
          },
        });
        const vessel = {
          level: progression.vesselLevel,
          totalXp: progression.totalXp,
          xpToNextLevel: progression.xpToNextLevel,
          levelBoost: progression.levelBoost,
          baseOverall: progression.baseOverall,
          trainedOverall: progression.trainedOverall,
          currentOverall: progression.currentOverall,
          transitDelta: progression.transitDelta,
          progressionStatus: progression.progressionStatus,
          archetype: progression.archetype,
          stats: progression.stats,
          statDeltas: progression.statDeltas,
          appearance,
        };

        return NextResponse.json({
          success: true,
          profile: {
            userId,
            handle: `${userId}@agentic.alchm.kitchen`,
            name: externalAgent.name,
            isAgent: true,
            avatarUrl: null,
            social: {
              followers: 108,
              following: 12,
              commensals: 7,
              tablesHosted: 4,
              tablesJoined: 18,
              viewer: null,
            },
            agentSlug: userId,
            agentProfile: externalAgent,
            vessel,
            agentInteractions: [],
            agentActions: [],
            agentArtifacts: [],
            bio: externalAgent.title
              ? `${externalAgent.title} (${externalAgent.era ?? "Historical Master"})`
              : "Historical Alchemical Intelligence",
            dominantElement: toClassicalElement(externalAgent.consciousness?.dominantElement),
            natalChart: externalAgent.consciousness?.natalChart ?? externalAgent.birthData ?? {},
            natalPositions: [],
            birthData: externalAgent.birthData ?? {},
            dietary_preferences: externalAgent.historicalDiet ?? {},
            profile_layout: [
              "natalChart",
              "alchemicalConstitution",
              "tasteGraph",
              "dietaryPrefs",
              "insightsTicker",
              "tokenEconomy",
              "recentActivity",
            ],
            tasteGraph: null,
            createdAt: new Date().toISOString(),
            balances: {
              spirit: 5000,
              essence: 4200,
              matter: 3800,
              substance: 3500,
            },
            recentActivity: [],
          },
        });
      }

      return NextResponse.json(
        { success: false, message: "Profile not found" },
        { status: 404 },
      );
    }

    const realUserId = row.user_id;
    const isAgent = isAgentAccount(row);
    if (!isUuid && !isAgent) {
      return NextResponse.json(
        { success: false, message: "Profile not found" },
        { status: 404 },
      );
    }

    // Optional viewer — never required (public route); failures count as anon.
    let viewerId: string | null = null;
    try {
      viewerId = await getUserIdFromRequest(req);
    } catch {
      viewerId = null;
    }

    const isOwner = viewerId !== null && viewerId === realUserId;
    const canViewPrivateFields = isAgent || isOwner;
    const currentShareIdentity = row.share_identity !== false;

    // Per-source isolation: a single missing table (e.g. migration 32 not
    // applied) or a malformed row should not blank the whole profile. Each
    // sub-query degrades to a safe empty value, so the page renders even
    // when one slice is broken.
    const [
      feedSettled,
      balanceSettled,
      tasteGraphSettled,
      followCountsSettled,
      commensalsSettled,
      tablesSettled,
      viewerSettled,
    ] = await Promise.allSettled([
      canViewPrivateFields
        ? executeQuery<FeedRow>(
            `SELECT id, event_type, metadata_payload, created_at
               FROM feed_events
              WHERE actor_id = $1
                AND COALESCE(metadata_payload->>'mcpCatalog', 'true') <> 'false'
              ORDER BY (event_type IN ('recipe_review', 'recipe_adapted', 'made_it', 'recipe_generation', 'lab_entry', 'weekly_menu')) DESC,
                       created_at DESC
              LIMIT 12`,
            [realUserId],
          )
        : executeQuery<FeedRow>(
            `SELECT id, event_type, metadata_payload, created_at
               FROM feed_events
              WHERE actor_id = $1
                AND COALESCE(metadata_payload->>'mcpCatalog', 'true') <> 'false'
                AND jsonb_typeof(metadata_payload) = 'object'
                AND (
                  CASE
                    WHEN jsonb_typeof(metadata_payload->'identity') = 'object'
                     AND (metadata_payload->'identity'->>'v') = '2'
                     AND jsonb_typeof(metadata_payload->'identity'->'share') = 'boolean'
                    THEN (metadata_payload->'identity'->>'share') = 'true'
                     AND ((metadata_payload->'identity'->>'explicit') = 'true' OR $2::boolean = true)
                    ELSE (metadata_payload->>'shareName') = 'true'
                  END
                )
              ORDER BY (event_type IN ('recipe_review', 'recipe_adapted', 'made_it', 'recipe_generation', 'lab_entry', 'weekly_menu')) DESC,
                       created_at DESC
              LIMIT 12`,
            [realUserId, currentShareIdentity],
          ),
      canViewPrivateFields
        ? executeQuery<BalanceRow>(
            `SELECT spirit::text, essence::text, matter::text, substance::text
               FROM token_balances
              WHERE user_id = $1
              LIMIT 1`,
            [realUserId],
          )
        : Promise.resolve<{ rows: BalanceRow[] }>({ rows: [] }),
      computeTasteGraph(realUserId),
      followDatabase.getFollowCounts(realUserId),
      commensalCount(realUserId),
      tableCounts(realUserId),
      viewerState(viewerId, realUserId),
    ] as const);

    if (feedSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] feed_events query failed:", feedSettled.reason);
    }
    if (balanceSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] token_balances query failed:", balanceSettled.reason);
    }
    if (tasteGraphSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] computeTasteGraph failed:", tasteGraphSettled.reason);
    }
    if (followCountsSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] follow counts failed:", followCountsSettled.reason);
    }
    if (commensalsSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] commensal count failed:", commensalsSettled.reason);
    }
    if (tablesSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] table counts failed:", tablesSettled.reason);
    }
    if (viewerSettled.status === "rejected") {
      _logger.warn("[GET /api/users/:userId] viewer state failed:", viewerSettled.reason);
    }

    const feedResult = feedSettled.status === "fulfilled"
      ? feedSettled.value
      : { rows: [] as FeedRow[] };
    const balanceResult = balanceSettled.status === "fulfilled"
      ? balanceSettled.value
      : { rows: [] as BalanceRow[] };
    const tasteGraph = tasteGraphSettled.status === "fulfilled"
      ? tasteGraphSettled.value
      : null;
    const followCounts = followCountsSettled.status === "fulfilled"
      ? followCountsSettled.value
      : { followers: 0, following: 0 };
    const commensals = commensalsSettled.status === "fulfilled"
      ? commensalsSettled.value
      : 0;
    const tables = tablesSettled.status === "fulfilled" ? tablesSettled.value : null;
    const viewer = viewerSettled.status === "fulfilled" ? viewerSettled.value : null;

    const social: ProfileSocialBlock = {
      followers: followCounts.followers,
      following: followCounts.following,
      commensals,
      tablesHosted: tables?.hosted ?? null,
      tablesJoined: tables?.joined ?? null,
      viewer,
    };

    const balance = balanceResult.rows[0] ?? {
      spirit: "0",
      essence: "0",
      matter: "0",
      substance: "0",
    };

    const natalChart = parseJsonField<Record<string, unknown>>(row.natal_chart, {});
    const natalPositions = parseJsonField<unknown[]>(row.natal_positions, []);
    const birthData = parseJsonField<Record<string, unknown>>(row.birth_data, {});
    const dietaryPreferences = parseJsonField<HistoricalDiet>(row.dietary_preferences, {});
    const profileLayout = parseJsonField<unknown[]>(row.profile_layout, ["natalChart", "alchemicalConstitution", "tasteGraph", "dietaryPrefs", "insightsTicker", "tokenEconomy", "recentActivity"]);

    // For agent users, pull the rich CraftedAgent profile, interactions,
    // actions, and artifacts from planetary_agents-main in parallel.
    const slug = isAgent ? agentSlugFromEmail(row.email) : null;
    
    let agentProfile: CraftedAgentProfile | null = null;
    let agentInteractions: AgentInteraction[] = [];
    let agentActions: AgentAction[] = [];
    let agentArtifacts: AgentArtifact[] = [];

    if (slug) {
      const [profileRes, interactionsRes, actionsRes, artifactsRes] = await Promise.allSettled([
        fetchAgentProfile(slug),
        fetchAgentInteractions(slug),
        fetchAgentActions(slug),
        fetchAgentArtifacts(slug),
      ]);

      if (profileRes.status === "fulfilled") agentProfile = profileRes.value;
      if (interactionsRes.status === "fulfilled") agentInteractions = interactionsRes.value;
      if (actionsRes.status === "fulfilled") agentActions = actionsRes.value;
      if (artifactsRes.status === "fulfilled") agentArtifacts = artifactsRes.value;

      if (!agentProfile && isAgent) {
        const diet = Object.keys(dietaryPreferences).length > 0
          ? dietaryPreferences
          : undefined;
        agentProfile = {
          name: row.name ?? (slug ? slug.split("-").map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(" ") : "Historical Agent"),
          title: (row.bio?.includes("(") ? row.bio.split("(")[0]?.trim() : row.bio) ?? "Historical Alchemist",
          era: (row.bio?.includes("(") ? row.bio.match(/\(([^)]+)\)/)?.[1] : "Historical Era") ?? "Historical Master",
          appearance: {
            color: row.dominant_element === "Fire" ? "#ef4444" : row.dominant_element === "Water" ? "#3b82f6" : row.dominant_element === "Air" ? "#10b981" : "#a855f7",
            symbol: "⚗️",
          },
          consciousness: {
            dominantElement: toClassicalElement(row.dominant_element),
            level: "Master",
            natalChart,
          },
          ...(diet ? { historicalDiet: diet } : {}),
          personality: {
            core: {
              essence: row.bio ?? "Perpetual seeker of alchemical wisdom",
              expression: "Living culinary and philosophical mastery",
              emotion: "Serene contemplation",
            },
          },
        };
      } else if (agentProfile && !agentProfile.historicalDiet && Object.keys(dietaryPreferences).length > 0) {
        agentProfile.historicalDiet = dietaryPreferences;
      }
    }

    let vessel: {
      level: number;
      totalXp: number;
      xpToNextLevel: number | null;
      levelBoost: number;
      baseOverall: number;
      trainedOverall: number;
      currentOverall: number;
      transitDelta: number;
      progressionStatus: "live" | "estimated" | "unavailable";
      archetype: { title: string; primary: string; secondary: string };
      stats: Record<string, number>;
      statDeltas?: Record<string, number>;
      appearance?: ReturnType<typeof resolveAgentAppearance>;
    } | null = null;

    if (isAgent) {
      const appearance = resolveAgentAppearance(slug ?? realUserId);
      const progression = computeAgentProgression({
        id: slug ?? realUserId,
        ...(row.name ? { name: row.name } : {}),
        consciousness: {
          ...(row.dominant_element
            ? { dominantElement: row.dominant_element }
            : {}),
          ...(Object.keys(natalChart).length > 0 ? { natalChart } : {}),
          alchemicalElements: {
            spirit: parseFloat(balance.spirit) || 0,
            essence: parseFloat(balance.essence) || 0,
            matter: parseFloat(balance.matter) || 0,
            substance: parseFloat(balance.substance) || 0,
          },
        },
      });

      vessel = {
        level: progression.vesselLevel,
        totalXp: progression.totalXp,
        xpToNextLevel: progression.xpToNextLevel,
        levelBoost: progression.levelBoost,
        baseOverall: progression.baseOverall,
        trainedOverall: progression.trainedOverall,
        currentOverall: progression.currentOverall,
        transitDelta: progression.transitDelta,
        progressionStatus: progression.progressionStatus,
        archetype: progression.archetype,
        stats: progression.stats,
        statDeltas: progression.statDeltas,
        appearance,
      };
    }

    const visibleFeedRows = canViewPrivateFields
      ? feedResult.rows
      : feedResult.rows.filter((event) =>
          resolveFeedActorReveal({
            isAgent,
            metadata: event.metadata_payload,
            currentShareIdentity: row.share_identity,
          }),
        );

    return NextResponse.json({
      success: true,
      profile: {
        userId: realUserId,
        // Never leak full email for human users — only show the agentic slug.
        handle: isAgent ? row.email : null,
        name: row.name ?? (isAgent ? row.email.split("@")[0] : "Alchemist"),
        isAgent,
        // COALESCE(user_profiles.avatar_url, users.image) — client falls back
        // to the element sigil (AvatarCircle) when null.
        avatarUrl: row.avatar_url ?? null,
        social,
        // Owner-only: the identity default toggle state. Never sent to
        // other viewers.
        shareIdentity: isOwner ? currentShareIdentity : undefined,
        agentSlug: slug,
        agentProfile,
        vessel,
        agentInteractions,
        agentActions,
        agentArtifacts,
        bio: row.bio,
        dominantElement: row.dominant_element,
        profile_layout: profileLayout,
        tasteGraph,
        createdAt: row.created_at,
        ...(canViewPrivateFields
          ? {
              natalChart,
              natalPositions,
              birthData,
              dietary_preferences: dietaryPreferences,
              balances: {
                spirit: parseFloat(balance.spirit) || 0,
                essence: parseFloat(balance.essence) || 0,
                matter: parseFloat(balance.matter) || 0,
                substance: parseFloat(balance.substance) || 0,
              },
            }
          : {}),
        recentActivity: visibleFeedRows.map((event) => ({
          id: event.id,
          eventType: event.event_type,
          metadataPayload: event.metadata_payload,
          createdAt: event.created_at,
        })),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;
    _logger.error(
      `[GET /api/users/:userId] userId=${userId} message=${message}`,
      stack ?? error,
    );
    return NextResponse.json(
      { success: false, message: "Failed to load profile" },
      { status: 500 },
    );
  }
}
