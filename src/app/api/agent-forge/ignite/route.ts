/**
 * POST /api/agent-forge/ignite
 *
 * Core backend orchestrator for the Agent Forge 30-second onboarding.
 *
 * Steps:
 * 1. Authenticates the active NextAuth session.
 * 2. Ingests dob and city, and geocodes coordinates.
 * 3. Invokes the Swisseph temporal chart calculation for the natal chart.
 * 4. Reads the four alchemical quantities (ESMS) the chart derives from the
 *    planets, and normalizes them to a 0-100 share of the chart's total.
 * 5. Persists the balances and dominant archetype to the database.
 * 6. Generates a complimentary onboarding recipe routed through the free-tier Groq/Gemini chain.
 *
 * @file src/app/api/agent-forge/ignite/route.ts
 */

import { NextResponse } from "next/server";
import { isJsonRecord, parseJsonRecord, readJson } from "@/lib/api/json";
import { auth } from "@/lib/auth/auth";
import { verifyAndRepairCosmicRecipe } from "@/lib/cooking/recipeVerificationGate";
import { executeQuery } from "@/lib/database";
import { getServiceUrl } from "@/lib/serviceUrls";
import { IgniteRequestSchema } from "@/lib/validation/apiSchemas";
import { geocodeLocationSingle } from "@/services/geocodingService";
import { calculateNatalChart } from "@/services/natalChartService";
import { alchemize, type PlanetaryPosition } from "@/services/RealAlchemizeService";
import { userDatabase } from "@/services/userDatabaseService";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import { toEsmsShares, selectArchetype } from "@/utils/alchemicalConstitution";
import {
  enrichBirthDataWithInstant,
  isFabricatedFallbackPin,
  resolveBirthZone,
  wallClockInputToIso,
} from "@/utils/astrology/birthTimezone";
import {
  getAccuratePlanetaryPositions,
  isCurrentSkyDiurnal,
} from "@/utils/astrology/positions";
import { getDominantElementFromPositions } from "@/utils/astrology/signElement";
import { logger } from "@/utils/logger";
import { calculateAlchemicalFromPlanets, isSectDiurnalForBirth } from "@/utils/planetaryAlchemyMapping";

export const dynamic = "force-dynamic";

/**
 * Bound each recipe-generation fetch so a hung upstream can't consume the whole
 * 60s function budget (vercel.json) and 504 the onboarding. Recipe generation is
 * the last, non-critical step — the alchemical constitution is persisted and
 * onboarding is marked complete *before* this runs — so on timeout/failure we
 * degrade to `cosmicRecipe: null` rather than failing the whole request.
 */
const RECIPE_GEN_TIMEOUT_MS = 20_000;

/**
 * The direct fallback skips the generator route, so its recipe passes the same
 * schema and culinary safety checks here before anyone sees it.
 */
function checkedFallbackRecipe(candidate: Record<string, unknown>): Record<string, unknown> | null {
  const parsed = cosmicRecipeSchema.safeParse(candidate);
  if (!parsed.success) {
    logger.warn("[ignite] Fallback recipe failed the schema check:", parsed.error.issues.slice(0, 5));
    return null;
  }
  const outcome = verifyAndRepairCosmicRecipe(parsed.data, { requestedDiet: "omnivore" });
  if (!outcome.valid) {
    logger.warn("[ignite] Fallback recipe failed the safety check:", outcome.blockingFindings);
    return null;
  }
  return { ...outcome.recipe };
}

/** The direct fallback bypasses the generator route, so it records the daily limit itself. */
async function countFallbackRecipe(userId: string): Promise<void> {
  try {
    await executeQuery(`
      INSERT INTO user_daily_limits (user_id, date, recipes_generated)
      VALUES ($1, CURRENT_DATE, 1)
      ON CONFLICT (user_id, date)
      DO UPDATE SET recipes_generated = user_daily_limits.recipes_generated + 1
    `, [userId]);
    logger.info(`[ignite] Manually incremented user_daily_limits counter.`);
  } catch (err) {
    logger.warn("[ignite] Failed to update user_daily_limits:", err);
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    // 1. Authenticate user from active NextAuth session
    const session = await auth();
    let userId = session?.user?.id;
    if (!userId && session?.user?.email) {
      try {
        const dbUser = await userDatabase.getUserByEmail(session.user.email);
        if (dbUser?.id) {
          userId = dbUser.id;
        }
      } catch (lookupErr) {
        logger.warn("[ignite] Fallback email lookup failed:", lookupErr);
      }
    }
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "unauthorized", message: "You must be signed in to ignite the Agent Forge." },
        { status: 401 }
      );
    }

    // 2. Parse request payload
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "bad_request", message: "Date of Birth (dob) and City (city) are required." },
        { status: 400 },
      );
    }
    const parsed = IgniteRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "bad_request", message: "Date of Birth (dob) and City (city) are required." },
        { status: 400 },
      );
    }
    const {
      dob,
      city,
      latitude: clientLat,
      longitude: clientLon,
      timezone: clientTimezone,
    } = parsed.data;

    const normalizedDob = wallClockInputToIso(dob);
    if (!normalizedDob) {
      return NextResponse.json(
        { success: false, error: "bad_request", message: "Invalid birth date and time format." },
        { status: 400 },
      );
    }

    // 3. Resolve birthplace coordinates & IANA timezone (prefer verified client pin to avoid flaky re-geocoding)
    let latitude: number;
    let longitude: number;
    let resolvedTimezone: string | null | undefined;

    if (
      typeof clientLat === "number" &&
      Number.isFinite(clientLat) &&
      typeof clientLon === "number" &&
      Number.isFinite(clientLon)
    ) {
      if (
        isFabricatedFallbackPin(clientLat, clientLon) ||
        (clientLat === 0 && clientLon === 0)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "geocode_failed",
            message: `Could not resolve "${city}" to a valid birthplace coordinate.`,
          },
          { status: 422 },
        );
      }
      latitude = clientLat;
      longitude = clientLon;
      resolvedTimezone =
        resolveBirthZone({
          latitude,
          longitude,
          timezone: clientTimezone ?? null,
        }).zone ?? clientTimezone;
    } else {
      const geocoded = await geocodeLocationSingle(city);
      if (
        !geocoded ||
        !Number.isFinite(geocoded.latitude) ||
        !Number.isFinite(geocoded.longitude) ||
        isFabricatedFallbackPin(geocoded.latitude, geocoded.longitude)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "geocode_failed",
            message: `Could not resolve "${city}" to a birthplace. A natal chart cannot be computed without real coordinates.`,
          },
          { status: 422 },
        );
      }
      ({ latitude, longitude, timezone: resolvedTimezone } = geocoded);
    }

    // 4. Temporal Analysis (retrieves the natal chart using true UTC instant)
    const birthData = enrichBirthDataWithInstant({
      dateTime: normalizedDob,
      latitude,
      longitude,
      ...(resolvedTimezone ? { timezone: resolvedTimezone } : {}),
    });

    logger.info(`[ignite] Calculating natal chart for user ${userId} at ${dob} in ${city}...`);
    const chart = await calculateNatalChart(birthData);

    // 5. Token Translation (ESMS reserves 0-100)
    //
    // The quantities MUST come from the planets, never from the chart's
    // elemental balance — see the header of `src/utils/planetaryAlchemyMapping.ts`.
    // `calculateNatalChart` already derives them (sect- and dignity-aware) into
    // `alchemicalProperties`; they arrive as raw planetary sums, so normalize to
    // each quantity's share of the chart total to fill the 0-100 reserve scale.
    // Exact shares drive the archetype; the rounded values are displayed/persisted.
    const shares = toEsmsShares(chart.alchemicalProperties);
    const spirit = Math.round(shares.spirit);
    const essence = Math.round(shares.essence);
    const matter = Math.round(shares.matter);
    const substance = Math.round(shares.substance);

    // 6. Archetype Assignment
    //
    // The quantity standing furthest above its sect baseline wins — see
    // ESMS_BASELINE for why the raw maximum is not usable here. Uses the same
    // birth instant and the same sect helper as `calculateNatalChart`, so the
    // archetype can never disagree with the quantities it is scoring.
    // Whole birthData, not a bare Date — sect needs the birthplace to have a
    // horizon to measure the Sun against.
    const diurnal = isSectDiurnalForBirth(birthData);
    const { dominantToken, baseArchetype } = selectArchetype(shares, diurnal);

    logger.info(`[ignite] Dominant token: ${dominantToken}, Archetype: ${baseArchetype}`);

    // 7. Database Persistence (Raw PostgreSQL insert/upsert using executeQuery)
    logger.info(`[ignite] Persisting alchemical constitution in DB...`);
    await executeQuery(`
      INSERT INTO alchemical_constitutions (
        user_id,
        spirit_balance,
        essence_balance,
        matter_balance,
        substance_balance,
        base_archetype,
        last_transit_sync
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        spirit_balance = EXCLUDED.spirit_balance,
        essence_balance = EXCLUDED.essence_balance,
        matter_balance = EXCLUDED.matter_balance,
        substance_balance = EXCLUDED.substance_balance,
        base_archetype = EXCLUDED.base_archetype,
        last_transit_sync = NOW(),
        updated_at = NOW()
    `, [userId, spirit, essence, matter, substance, baseArchetype]);

    // Persist birth data, natal chart, and onboarding completion through the
    // canonical profile writer. This dual-writes BOTH the users.profile JSONB
    // AND the normalized user_profiles columns (birth_data, natal_chart,
    // onboarding_completed, onboarding_completed_at). Those columns are the
    // source of truth that rowToUserWithProfile reads back into the session JWT,
    // that the admin onboarding funnel queries, and that the /lab ELEMENTAL
    // BALANCE / THERMODYNAMICS panels derive from — a raw jsonb_set on
    // users.profile alone is invisible to all of them, which is why
    // ignite-onboarded users saw "AWAITING BACKEND" despite completing
    // onboarding. updateUserProfile handles the JSONB write internally, so it
    // fully replaces the previous raw UPDATE.
    try {
      await userDatabase.updateUserProfile(
        userId,
        { birthData, natalChart: chart, onboardingComplete: true },
        session?.user?.email ?? undefined,
      );
      logger.info(`[ignite] Persisted natal profile + marked onboarding complete (user_profiles synced).`);
    } catch (err) {
      // Non-blocking, to preserve the "never 500 a successful ignition" contract
      // (the constitution is already stored above). But log at error level: a
      // failure here means the user onboarded yet will NOT appear in the funnel
      // or /lab stats, so it must surface in logs/alerts rather than fail silently.
      logger.error(
        "[ignite] CRITICAL: profile persistence failed — onboarding will not be reflected in user_profiles/funnel/lab:",
        err,
      );
    }

    // 8. Recipe Generation (free-tier Groq/Gemini fallback)
    let cosmicRecipe: Record<string, unknown> | null = null;
    let fallbackUsed = false;

    try {
      const baseUrl = process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : `http://localhost:${process.env.PORT ?? 3000}`;

      logger.info(`[ignite] Invoking server-side recipe generation at: ${baseUrl}/api/generate-cosmic-recipe`);
      const generateRes = await fetch(`${baseUrl}/api/generate-cosmic-recipe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cookie": req.headers.get("cookie") ?? "",
        },
        body: JSON.stringify({
          birthData: {
            dateTime: birthData.dateTime,
            latitude: birthData.latitude,
            longitude: birthData.longitude,
          },
          prompt: "A nourishing, restorative onboarding meal aligned with your alchemical constitution.",
        }),
        signal: AbortSignal.timeout(RECIPE_GEN_TIMEOUT_MS),
      });

      if (generateRes.ok) {
        const payload = await readJson(generateRes, parseJsonRecord);
        cosmicRecipe = isJsonRecord(payload.recipe) ? payload.recipe : payload;
        logger.info(`[ignite] Recipe generated successfully via local endpoint proxy.`);
      } else {
        const text = await generateRes.text();
        logger.warn(`[ignite] Local endpoint returned status ${generateRes.status}:`, text);
        fallbackUsed = true;
      }
    } catch (error) {
      logger.warn("[ignite] Local endpoint invocation failed, using direct fallback:", error);
      fallbackUsed = true;
    }

    // Direct Fallback if server-side fetch failed. The complimentary recipe is
    // best-effort: the constitution is already persisted and onboarding is
    // marked complete above, so a failure here must NOT 500 the onboarding (the
    // client would bounce the user back to the form despite a successful
    // ignition). On timeout/error we log and leave cosmicRecipe = null; the
    // onboarding reveal renders a graceful "couldn't compile your recipe" state.
    if (fallbackUsed || !cosmicRecipe) {
      try {
        logger.info(`[ignite] Initiating direct fallback fetch to planetary agents API...`);
        const agentBaseUrl = getServiceUrl("planetaryAgentsApi");

        const skyDate = new Date();
        const raw = getAccuratePlanetaryPositions(skyDate);
        const dominantElement = getDominantElementFromPositions(raw);

        const esms = calculateAlchemicalFromPlanets(
          raw,
          isCurrentSkyDiurnal(skyDate),
        );

        const planetaryPositions: Record<string, PlanetaryPosition> = {};
        for (const [planet, pos] of Object.entries(raw)) {
          planetaryPositions[planet] = {
            sign: String(pos.sign).toLowerCase(),
            degree: Number(pos.degree) || 0,
            minute: 0,
            isRetrograde: Boolean(pos.isRetrograde),
            ...(typeof pos.exactLongitude === "number"
              ? { exactLongitude: pos.exactLongitude }
              : {}),
          };
        }

        const alchemizedResult = alchemize(planetaryPositions);

        const agentResponse = await fetch(`${agentBaseUrl}/api/generate-recipe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: "A nourishing, restorative onboarding meal aligned with your alchemical constitution.",
            dominantElement,
            birthData,
            dietPreference: "omnivore",
            alchemicalState: esms,
            thermodynamicProperties: alchemizedResult.thermodynamicProperties,
            userId,
            tier: "free", // Strictly free-tier Groq/Gemini
          }),
          signal: AbortSignal.timeout(RECIPE_GEN_TIMEOUT_MS),
        });

        if (!agentResponse.ok) {
          throw new Error(`Planetary agents direct fallback failed with status ${agentResponse.status}`);
        }

        const payload = await readJson(agentResponse, parseJsonRecord);
        cosmicRecipe = checkedFallbackRecipe(
          isJsonRecord(payload.recipe) ? payload.recipe : payload,
        );

        // Since we bypassed the endpoint proxy, record the limit directly in PostgreSQL for consistency
        if (cosmicRecipe) await countFallbackRecipe(userId);
      } catch (err) {
        // Non-fatal: onboarding already succeeded — return without a recipe.
        logger.warn(
          "[ignite] Complimentary recipe generation failed; completing onboarding without it:",
          err
        );
        cosmicRecipe = null;
      }
    }

    // 9. Return Response Payload
    const response = NextResponse.json({
      success: true,
      alchemical_constitution: {
        userId,
        spiritBalance: spirit,
        essenceBalance: essence,
        matterBalance: matter,
        substanceBalance: substance,
        baseArchetype,
        lastTransitSync: new Date().toISOString(),
      },
      cosmicRecipe,
      birthData,
      natalChart: chart,
    });
    response.cookies?.set?.("onboarding_completed", "1", {
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: false,
    });
    return response;
  } catch (error: unknown) {
    logger.error("[ignite] Ignition process failed:", error);
    return NextResponse.json(
      { success: false, error: "internal_server_error", message: error instanceof Error ? error.message : "An unexpected error occurred during ignition." },
      { status: 500 }
    );
  }
}
