/**
 * Alchm MCP Tool Handlers
 *
 * Pure handler functions extracted from the MCP server entrypoint so
 * they can be exercised in three places:
 *
 *   1. The stdio MCP server (mcp-server/src/index.ts) — production
 *      surface for external LLM clients.
 *   2. The synthetic-mcp cron probe (src/services/syntheticProbeService)
 *      — calls handlers in-process to catch breakage at the alchemy
 *      pipeline layer.
 *   3. Unit tests (mcp-server/src/__tests__/tools.test.ts).
 *
 * Each handler returns a structured `ToolResult` rather than the raw
 * MCP `content[]` envelope — `index.ts` wraps it for the wire, the
 * synthetic probe / tests inspect it directly.
 *
 * @file mcp-server/src/tools.ts
 */

import { executeQuery, withTransaction } from "@/lib/database/connection";
import { evaluateTriplicateSynastry } from "@/lib/economy/triplicatePricing";
import { plainFeedId } from "@/lib/feed/safeFeedUrls";
import { rpmForTier } from "@/lib/rateLimit";
import { invalidateCommunityAgentsCache } from "@/lib/redis";
import { alchemicalService } from "@/services/AlchemicalService";
import { feedDatabase } from "@/services/feedDatabaseService";
import { ingredientService } from "@/services/IngredientService";
import { calculateNatalChart } from "@/services/natalChartService";
import {
  recipeReflectionsService,
  sanitizeReview,
  type RecipeReflectionRecord,
} from "@/services/recipeReflectionsService";
import { recipeService } from "@/services/RecipeService";
import type { TokenType } from "@/types/economy";
import { resolveCaller, type ResolvedCaller } from "./auth";
import {
  IDEMPOTENCY_REPLAY_HOURS,
  UNKEYED_PAYMENT,
  debitForTool,
  requestFingerprint,
  type DebitOutcome,
  type PaymentRequest,
} from "./billing";
import { TOOL_ALIASES, TOOL_COSTS, isToolName, type ToolName } from "./catalog";
import { simulateHermeticCauldronHandler } from "./cauldronTools";
import {
  getUserCulinaryProfile,
  isRecipeSafeForProfile,
  substituteIngredientHandler,
  buildConsolidatedGroceryListHandler,
  whatToCookNowHandler,
  updateCulinaryProfileHandler,
} from "./culinaryTools";
import {
  buildEvidenceSnapshot,
  type EvidenceSnapshot,
} from "./evidenceSnapshot";
import {
  correlationIdFor,
  getMcpInvocationContext,
  runMcpInvocation,
  type InvocationOptions,
} from "./execution";
import { recordInvocation } from "./invocationLog";
import { checkMcpRateLimit } from "./rateLimit";
import {
  computeSynastryOverlay,
  getTransitNatalOverlay,
} from "./synastryTools";
import { validateToolArguments } from "./validation";
import type { BillingStatus, ToolErrorCode } from "./outputSchemas";
import type { PoolClient } from "pg";

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function isTokenType(val: unknown): val is TokenType {
  return (
    val === "Spirit" ||
    val === "Essence" ||
    val === "Matter" ||
    val === "Substance"
  );
}

function isDominantElement(
  val: unknown,
): val is "Fire" | "Water" | "Earth" | "Air" {
  return val === "Fire" || val === "Water" || val === "Earth" || val === "Air";
}

/** What a paid tool did about payment for one response. */
export interface BillingReceipt {
  status: BillingStatus;
  /** Why nothing was charged (e.g. anonymous-caller, not-delivered). */
  reason?: string;
  /** Debited by this call; null when nothing was charged now. */
  amounts: DebitOutcome["amounts"];
  /** The caller's `_meta.idempotencyKey`, echoed back. */
  idempotencyKey: string | null;
}

export interface ToolResult<T = unknown> {
  ok: boolean;
  data: T | null;
  /** Stable error code for caller-side handling. */
  errorCode?: ToolErrorCode;
  errorMessage?: string;
  remediation?: string;
  correlationId?: string;
  /** Present on paid tools once the call reaches settlement. */
  billing?: BillingReceipt;
  /** Small object suitable for persisting in `mcp_invocations.result_summary`. */
  summary: Record<string, unknown>;
}

export interface TransitsArgs {
  latitude?: number;
  longitude?: number;
}

export interface AlchemizeArgs {
  ingredients: string[];
}

export interface CosmicRecipeArgs {
  prompt?: string;
  cuisine?: string;
  dietary?: string[];
  dominantElement?: "Fire" | "Water" | "Earth" | "Air";
  /** Recipes to return; default 5, no maximum. */
  limit?: number;
  /** Matching recipes to skip, for paging through `totalMatching`. */
  offset?: number;
  /** Bypass saved caller dietary preferences and allergens. */
  ignoreSavedProfile?: boolean;
}

/** A tool response is read by a model, so it starts small; `limit` lifts it. */
const DEFAULT_RECIPE_RESULTS = 5;

export interface TriplicateSynastryArgs {
  makerId?: string;
  takerId?: string;
  makerNatal?: unknown;
  takerNatal?: unknown;
  giveToken?: string;
  giveAmount?: number;
  wantToken?: string;
  wantAmount?: number;
  transitTime?: string;
}

export interface EvidenceSnapshotArgs {
  latitude?: number;
  longitude?: number;
  ingredients?: string[];
  prompt?: string;
  cuisine?: string;
  dietary?: string[];
  dominantElement?: "Fire" | "Water" | "Earth" | "Air";
}

export interface SubmitRecipeReflectionArgs {
  recipeId?: string;
  recipeName?: string;
  reflection?: string;
  agentSlug?: string;
  agentName?: string;
  dominantElement?: string;
  source?: string;
}

/** Compute live planetary transits + elemental balance for a coordinate. */
export async function getLiveSkyTransits(
  args: TransitsArgs,
): Promise<ToolResult> {
  return captureLiveSkyTransits(args, new Date().toISOString());
}

function hasSkyPosition(position: unknown): boolean {
  return typeof position === "string"
    ? Boolean(position.trim())
    : isRecord(position) &&
    typeof position.sign === "string" &&
    Boolean(position.sign.trim());
}

function hasCompleteSky(positions: unknown, elements: unknown): boolean {
  if (!isRecord(positions) || !isRecord(elements)) return false;
  return (
    Object.keys(positions).length > 0 &&
    Object.values(positions).every(hasSkyPosition) &&
    ["Fire", "Water", "Earth", "Air"].every(
      (element) =>
        typeof elements[element] === "number" &&
        Number.isFinite(elements[element]),
    ) &&
    Object.values(elements).every(
      (value) => typeof value === "number" && Number.isFinite(value),
    )
  );
}

function dominantSkyElement(elements: Record<string, number>): string {
  let dominant = "None";
  let maximum = -1;
  for (const [element, value] of Object.entries(elements)) {
    if (value > maximum) {
      maximum = value;
      dominant = element;
    }
  }
  return dominant;
}

async function captureLiveSkyTransits(
  args: TransitsArgs,
  timestamp: string,
): Promise<ToolResult> {
  const lat = typeof args.latitude === "number" ? args.latitude : 40.7498;
  const lon = typeof args.longitude === "number" ? args.longitude : -73.7976;

  const chart = await calculateNatalChart(
    {
      dateTime: timestamp,
      latitude: lat,
      longitude: lon,
      timezone: "UTC",
    },
    getMcpInvocationContext(),
  );

  if (!hasCompleteSky(chart.planetaryPositions, chart.elementalBalance)) {
    return {
      ok: false,
      data: null,
      errorCode: "INTERNAL",
      errorMessage: "Sky calculation returned incomplete evidence",
      summary: { reason: "incomplete-sky-evidence" },
    };
  }

  const dominant = dominantSkyElement(chart.elementalBalance);

  const data = {
    timestamp,
    coordinates: { latitude: lat, longitude: lon },
    elementalBalance: chart.elementalBalance,
    dominantElement: dominant,
    planetaryPositions: chart.planetaryPositions,
  };

  return {
    ok: true,
    data,
    summary: {
      dominantElement: dominant,
      planetCount: Object.keys(chart.planetaryPositions).length,
    },
  };
}

/** Translate raw ingredients into ESMS + thermodynamic metrics. */
export function alchemizeIngredients(args: AlchemizeArgs): Promise<ToolResult> {
  return Promise.resolve().then(() => {
    const inputIngredients = Array.isArray(args.ingredients)
      ? args.ingredients.filter(
        (s): s is string => typeof s === "string" && s.length > 0,
      )
      : [];
    if (inputIngredients.length === 0) {
      return {
        ok: false,
        data: null,
        errorCode: "INVALID_ARGS",
        errorMessage: "ingredients[] required",
        summary: { reason: "empty-ingredients" },
      };
    }

    const analyzed = inputIngredients.map((name) => {
      const item = ingredientService.getIngredientByName(name);
      const props = item?.elementalProperties ?? {
        Fire: 0.25,
        Water: 0.25,
        Earth: 0.25,
        Air: 0.25,
      };
      // An ingredient is not a chart — it has no planets — so its quantities can
      // only come from its own curated data. They must NEVER be synthesized from
      // its elements: quantities and elements are orthogonal readings (see the
      // header of src/utils/planetaryAlchemyMapping.ts). This previously returned
      // spirit = Fire * 100, i.e. the elemental vector wearing an ESMS label.
      // Only part of the catalog carries curated quantities, so report null
      // rather than inventing a number an LLM client would treat as real.
      const stored = item?.alchemicalProperties;
      return {
        name,
        resolvedName: item?.name ?? "Unknown Alchemical Flora",
        category: item?.category ?? "uncategorized",
        esms: stored
          ? {
            spirit: Math.round(stored.Spirit * 100),
            essence: Math.round(stored.Essence * 100),
            matter: Math.round(stored.Matter * 100),
            substance: Math.round(stored.Substance * 100),
          }
          : null,
        esmsSource: stored ? ("ingredient-data" as const) : null,
        elementalProperties: props,
        planetaryRuler: item?.planetaryRuler ?? "none",
      };
    });

    const averageProps = { Fire: 0, Water: 0, Earth: 0, Air: 0 };
    for (const item of analyzed) {
      averageProps.Fire += item.elementalProperties.Fire;
      averageProps.Water += item.elementalProperties.Water;
      averageProps.Earth += item.elementalProperties.Earth;
      averageProps.Air += item.elementalProperties.Air;
    }
    const len = analyzed.length;
    averageProps.Fire /= len;
    averageProps.Water /= len;
    averageProps.Earth /= len;
    averageProps.Air /= len;

    // Aggregate only over ingredients that actually carry quantities.
    const withEsms = analyzed.filter(
      (a): a is typeof a & { esms: NonNullable<typeof a.esms> } =>
        a.esms !== null,
    );
    const aggregateBalances =
      withEsms.length > 0
        ? {
          spirit: Math.round(
            withEsms.reduce((s, a) => s + a.esms.spirit, 0) / withEsms.length,
          ),
          essence: Math.round(
            withEsms.reduce((s, a) => s + a.esms.essence, 0) /
            withEsms.length,
          ),
          matter: Math.round(
            withEsms.reduce((s, a) => s + a.esms.matter, 0) / withEsms.length,
          ),
          substance: Math.round(
            withEsms.reduce((s, a) => s + a.esms.substance, 0) /
            withEsms.length,
          ),
        }
        : null;

    const harmony = alchemicalService.analyzeAlchemicalHarmony(
      analyzed.map((a) => a.elementalProperties),
    );
    const thermo =
      alchemicalService.calculateThermodynamicProperties(averageProps);

    const data = {
      ingredientCount: len,
      ingredients: analyzed,
      // null when no supplied ingredient carries curated quantities. Elements are
      // always present; quantities are not, and are not derivable from elements.
      aggregateBalances,
      esmsCoverage: { withQuantities: withEsms.length, total: len },
      overallHarmony: harmony.overallHarmony,
      dominantElement: harmony.dominantElement,
      thermodynamics: thermo,
      recommendations: harmony.recommendations,
    };

    return {
      ok: true,
      data,
      summary: {
        ingredientCount: len,
        overallHarmony: harmony.overallHarmony,
        dominantElement: harmony.dominantElement,
      },
    };
  });
}

/** Discover cosmos-aligned recipes from the catalog. */
export async function generateCosmicRecipe(
  args: CosmicRecipeArgs,
  caller?: ResolvedCaller,
): Promise<ToolResult> {
  const prompt =
    typeof args.prompt === "string" ? args.prompt.toLowerCase() : "";
  const cuisine = typeof args.cuisine === "string" ? args.cuisine : undefined;
  const dietary = Array.isArray(args.dietary) ? args.dietary : undefined;
  const domElem =
    typeof args.dominantElement === "string" ? args.dominantElement : undefined;

  // No `limit` here: RecipeService slices the catalog by it BEFORE the prompt
  // and element filters below run, so a limit would search only the first N
  // recipes. Every recipe is searched; the page is cut afterwards.
  const criteria: Record<string, unknown> = {
    cuisine,
    dietaryRestrictions: dietary,
  };
  const limit =
    typeof args.limit === "number" ? args.limit : DEFAULT_RECIPE_RESULTS;
  const offset = typeof args.offset === "number" ? args.offset : 0;

  const [rawRecipes, profile] = await Promise.all([
    recipeService.searchRecipes(criteria),
    caller?.userId && !args.ignoreSavedProfile
      ? getUserCulinaryProfile(caller)
      : Promise.resolve(null),
  ]);
  let filtered = [...rawRecipes];

  if (prompt) {
    filtered = filtered.filter(
      (r) =>
        r.name.toLowerCase().includes(prompt) ||
        (r.description ?? "").toLowerCase().includes(prompt),
    );
  }

  if (domElem) {
    filtered = filtered.filter((r) => {
      const props = r.elementalProperties;
      let maxVal = -1;
      let activeDom = "Fire";
      for (const [el, val] of Object.entries(props)) {
        if (val > maxVal) {
          maxVal = val;
          activeDom = el;
        }
      }
      return activeDom === domElem;
    });
  }

  let profileLoaded = false;
  let excludedAllergens: string[] = [];
  let appliedDietary: string[] = [];
  let appliedDislikes: string[] = [];

  if (profile?.authenticated) {
    profileLoaded = true;
    excludedAllergens = profile.allergens;
    appliedDietary = profile.dietaryFrameworks;
    appliedDislikes = profile.dislikedIngredients;
    filtered = filtered.filter((r) => isRecipeSafeForProfile(r, profile).safe);
  }

  const appliedProfileFilters = {
    profileLoaded,
    ignored: Boolean(args.ignoreSavedProfile),
    excludedAllergens,
    dietaryFrameworks: appliedDietary,
    dislikedIngredients: appliedDislikes,
  };

  const finalRecipes = filtered.slice(offset, offset + limit).map((r) => {
    const props = r.elementalProperties;
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      cuisine: r.cuisine ?? "Cosmic",
      prepTime: r.timeToMake ?? "30 MIN",
      servings: r.numberOfServings ?? 2,
      esms: null,
      esmsSource: null,
      elementalProperties: props,
      isVegetarian: r.isVegetarian,
      isVegan: r.isVegan,
      isGlutenFree: r.isGlutenFree,
      isDairyFree: r.isDairyFree,
      ingredients: r.ingredients.map(
        (ing) =>
          `${ing.amount} ${ing.unit} ${ing.name} ${ing.preparation ? `(${ing.preparation})` : ""}`,
      ),
      instructions: r.instructions,
      resourceUri: `alchm://recipes/${r.id}`,
    };
  });

  const data = {
    totalMatching: filtered.length,
    returnedCount: finalRecipes.length,
    offset,
    appliedProfileFilters,
    recipes: finalRecipes,
  };

  return {
    ok: true,
    data,
    summary: {
      totalMatching: filtered.length,
      returnedCount: finalRecipes.length,
      offset,
      appliedProfileFilters,
      filters: {
        prompt: prompt || null,
        cuisine: cuisine ?? null,
        dominantElement: domElem ?? null,
        dietary: dietary ?? null,
      },
    },
  };
}

// Culinary tools (substitute_ingredient, build_consolidated_grocery_list, what_to_cook_now, update_culinary_profile)
// are extracted into ./culinaryTools.ts for modularity.

/**
 * Expose Triplicate Synastry evaluation over MCP.
 * Evaluates natal A + natal B + transit sky harmonic resonance.
 */
interface ValidatedTriplicateArgs {
  valid: true;
  makerId: string;
  takerId: string;
  giveToken: TokenType;
  wantToken: TokenType;
  giveAmount: number;
  wantAmount: number;
}

interface InvalidTriplicateArgs {
  valid: false;
  errorMessage: string;
  reason: string;
}

const TRIPLICATE_ERRORS = {
  makerId: "Missing or invalid 'makerId' (must be a non-empty string)",
  takerId: "Missing or invalid 'takerId' (must be a non-empty string)",
  makerNatal: "Missing or invalid 'makerNatal' (must be an object or array)",
  takerNatal: "Missing or invalid 'takerNatal' (must be an object or array)",
  giveToken:
    "Invalid 'giveToken' (must be 'Spirit', 'Essence', 'Matter', or 'Substance')",
  wantToken:
    "Invalid 'wantToken' (must be 'Spirit', 'Essence', 'Matter', or 'Substance')",
  giveAmount: "Missing or invalid 'giveAmount' (must be a positive number)",
  wantAmount: "Missing or invalid 'wantAmount' (must be a positive number)",
};

function invalidTriplicate(
  field: keyof typeof TRIPLICATE_ERRORS,
): InvalidTriplicateArgs {
  return {
    valid: false,
    errorMessage: TRIPLICATE_ERRORS[field],
    reason: `invalid-${field}`,
  };
}

function isPositiveAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function validateTriplicateArgs(
  args: TriplicateSynastryArgs,
): ValidatedTriplicateArgs | InvalidTriplicateArgs {
  const {
    makerId,
    takerId,
    makerNatal,
    takerNatal,
    giveToken,
    giveAmount,
    wantToken,
    wantAmount,
  } = args;
  if (typeof makerId !== "string" || !makerId.trim())
    return invalidTriplicate("makerId");
  if (typeof takerId !== "string" || !takerId.trim())
    return invalidTriplicate("takerId");
  if (!isRecord(makerNatal) && !Array.isArray(makerNatal))
    return invalidTriplicate("makerNatal");
  if (!isRecord(takerNatal) && !Array.isArray(takerNatal))
    return invalidTriplicate("takerNatal");
  if (!isTokenType(giveToken)) return invalidTriplicate("giveToken");
  if (!isPositiveAmount(giveAmount)) return invalidTriplicate("giveAmount");
  if (!isTokenType(wantToken)) return invalidTriplicate("wantToken");
  if (!isPositiveAmount(wantAmount)) return invalidTriplicate("wantAmount");
  return {
    valid: true,
    makerId,
    takerId,
    giveToken,
    wantToken,
    giveAmount,
    wantAmount,
  };
}

/**
 * Expose Triplicate Synastry evaluation over MCP.
 * Evaluates natal A + natal B + transit sky harmonic resonance.
 */
export function computeTriplicateSynastry(
  args: TriplicateSynastryArgs,
): ToolResult {
  const check = validateTriplicateArgs(args);
  if (!check.valid) {
    return {
      ok: false,
      data: null,
      errorCode: "INVALID_ARGS",
      errorMessage: check.errorMessage,
      summary: { reason: check.reason },
    };
  }

  const { makerId, takerId, giveToken, wantToken, giveAmount, wantAmount } =
    check;
  const { makerNatal, takerNatal, transitTime } = args;

  let date: Date | undefined;
  if (typeof transitTime === "string") {
    const parsed = new Date(transitTime);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }

  const evaluation = evaluateTriplicateSynastry({
    makerId,
    takerId,
    makerNatal,
    takerNatal,
    giveToken,
    giveAmount,
    wantToken,
    wantAmount,
    ...(date ? { date } : {}),
  });

  const resonanceBonusPct = Math.round(evaluation.beta * 100);

  const data = {
    qualifies: evaluation.qualifies,
    resonanceBonusPct,
    aspectDescription: evaluation.aspectDescription,
    transitCatalyst: evaluation.transitCatalyst,
    primaryTransitPlanet: evaluation.primaryTransitPlanet,
    aspectType: evaluation.aspectType,
    elementalConcentration: evaluation.elementalConcentration,
    windowKey: evaluation.windowKey,
    makerRebateAmount: evaluation.makerRebateAmount,
    takerRebateAmount: evaluation.takerRebateAmount,
    beta: evaluation.beta,
  };

  return {
    ok: true,
    data,
    summary: {
      qualifies: evaluation.qualifies,
      resonanceBonusPct,
      windowKey: evaluation.windowKey,
    },
  };
}

/**
 * Bundles live sky transits, ingredient scanning, and cosmic recipe candidates
 * into a single JSON-RPC round-trip for external agent deliberation & caching.
 */
export async function createEvidenceSnapshot(
  args: EvidenceSnapshotArgs,
): Promise<ToolResult<EvidenceSnapshot>> {
  const timestamp = new Date().toISOString();
  const transitsArgs: TransitsArgs = {
    ...(typeof args.latitude === "number" ? { latitude: args.latitude } : {}),
    ...(typeof args.longitude === "number"
      ? { longitude: args.longitude }
      : {}),
  };

  const rawIngredients = args.ingredients;
  const filteredIngredients = Array.isArray(rawIngredients)
    ? rawIngredients.filter(
      (i): i is string => typeof i === "string" && i.trim().length > 0,
    )
    : [];

  const rawDietary = args.dietary;
  const recipeArgs: CosmicRecipeArgs = {
    ...(typeof args.prompt === "string" ? { prompt: args.prompt } : {}),
    ...(typeof args.cuisine === "string" ? { cuisine: args.cuisine } : {}),
    ...(Array.isArray(rawDietary)
      ? {
        dietary: rawDietary.filter((d): d is string => typeof d === "string"),
      }
      : {}),
    ...(isDominantElement(args.dominantElement)
      ? { dominantElement: args.dominantElement }
      : {}),
  };

  const [liveSkyResult, alchemicalResult, cosmicRecipeResult] =
    await Promise.allSettled([
      captureLiveSkyTransits(transitsArgs, timestamp),
      filteredIngredients.length > 0
        ? alchemizeIngredients({ ingredients: filteredIngredients })
        : Promise.resolve(null),
      generateCosmicRecipe(recipeArgs),
    ]);

  const data = buildEvidenceSnapshot(
    timestamp,
    {
      liveSky: liveSkyResult,
      alchemicalScan: alchemicalResult,
      candidateRecipes: cosmicRecipeResult,
    },
    filteredIngredients.length > 0,
  );
  const complete = data.status === "complete";

  return {
    ok: complete,
    data,
    ...(!complete
      ? {
        errorCode: "INTERNAL" as const,
        errorMessage:
          "One or more required evidence sources failed; inspect snapshot provenance",
      }
      : {}),
    summary: {
      snapshotId: data.snapshotId,
      timestamp,
      contentHash: data.contentHash,
      status: data.status,
      hasAlchemicalScan:
        data.provenance.components.alchemicalScan.status === "success",
      liveSkyOk: data.provenance.components.liveSky.status === "success",
      recipesOk:
        data.provenance.components.candidateRecipes.status === "success",
    },
  };
}

interface ReflectionAuthor {
  authorId: string;
  resolvedAgentName: string | null;
  isAgentAuthor: boolean;
  agentEmail?: string | null;
}

async function resolveReflectionAuthor(
  agentSlug: unknown,
  caller: ResolvedCaller,
): Promise<ReflectionAuthor | null> {
  if (!caller.userId || !caller.apiKeyId || caller.isSynthetic) return null;
  const slug =
    typeof agentSlug === "string" ? agentSlug.trim().toLowerCase() : null;
  // A key may speak only for its owner. A historical slug is a selector,
  // never authorization to impersonate a different account.
  const result = await executeQuery<{
    id: string;
    name: string | null;
    is_agent: boolean;
    email?: string | null;
  }>(
    `SELECT u.id, COALESCE(up.name, u.name) AS name, u.is_agent, u.email
       FROM users u
  LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE u.id = $1
        AND ($2::text IS NULL OR (u.is_agent = true AND
          (lower(u.email) = $2 || '@agentic.alchm.kitchen' OR u.id::text = $2)))
      LIMIT 1`,
    [caller.userId, slug],
  );
  const [row] = result.rows;
  if (row?.id !== caller.userId) return null;
  return {
    authorId: row.id,
    resolvedAgentName: row.name,
    isAgentAuthor: row.is_agent === true,
    agentEmail: row.email ?? null,
  };
}

function formatReflectionTimestamp(createdAt: unknown): string {
  if (typeof createdAt === "string") return createdAt;
  if (createdAt instanceof Date && !Number.isNaN(createdAt.getTime())) {
    return createdAt.toISOString();
  }
  return new Date().toISOString();
}

interface ReflectionPublication {
  feedPublished: boolean;
  feedEventId: string | null;
  legacyInteractionStatus: string;
  error?: string;
}

/** A validated submission, as it is stored and published. */
interface ReflectionSubmission {
  recipeId: string;
  review: string;
  source: string;
  recipeName?: string;
  agentSlug?: string;
  dominantElement?: string;
}

interface SettledReflection {
  debit: DebitOutcome;
  record: RecipeReflectionRecord;
  replayed: boolean;
  publication: ReflectionPublication;
  afterCommit?: () => Promise<void>;
}

/** Carries a refused settlement out of the transaction so it rolls back. */
class SettlementRefusal extends Error {
  constructor(readonly result: ToolResult) {
    super(result.errorMessage ?? "MCP payment refused");
  }
}

function invalidReflection(field: "recipeId" | "reflection"): ToolResult {
  return {
    ok: false,
    data: null,
    errorCode: "INVALID_ARGS",
    errorMessage: `Missing or invalid '${field}' (must be a non-empty string)`,
    summary: { reason: `invalid-${field}` },
  };
}

function parseReflectionSubmission(
  args: SubmitRecipeReflectionArgs,
): { submission: ReflectionSubmission } | { failure: ToolResult } {
  const { recipeId, recipeName, reflection, agentSlug, dominantElement, source } =
    args;
  // The id becomes a feed link, so it must stay one path segment.
  if (typeof recipeId !== "string" || !recipeId.trim() || plainFeedId(recipeId) === null)
    return { failure: invalidReflection("recipeId") };
  // Stored text is stripped of control characters; text that strips to
  // nothing would otherwise fail the column CHECK after authorization.
  if (typeof reflection !== "string" || !sanitizeReview(reflection))
    return { failure: invalidReflection("reflection") };
  return {
    submission: {
      recipeId,
      review: reflection.trim(),
      source:
        typeof source === "string" && source.trim()
          ? source.trim()
          : "mcp_reflection",
      ...(typeof recipeName === "string" ? { recipeName } : {}),
      ...(typeof agentSlug === "string" ? { agentSlug } : {}),
      ...(typeof dominantElement === "string" ? { dominantElement } : {}),
    },
  };
}

function reflectionFeedPayload(
  record: RecipeReflectionRecord,
  submission: ReflectionSubmission,
  author: ReflectionAuthor,
): Record<string, unknown> {
  const { recipeName, agentSlug, dominantElement } = submission;
  return {
    recipeId: record.recipeId,
    ...(recipeName ? { recipeName } : {}),
    review: record.review,
    source: record.source,
    ...(agentSlug ? { agentSlug } : {}),
    ...(author.resolvedAgentName ? { agentName: author.resolvedAgentName } : {}),
    ...(dominantElement ? { dominantElement } : {}),
    recipeReflectionId: record.id,
    contentState: record.contentState,
    skipEconomyCharge: true, // 0.4 ESMS settled in this transaction
  };
}

interface ReflectionPublicationOutcome {
  publication: ReflectionPublication;
  afterCommit?: () => Promise<void>;
}

/**
 * Publish the saved reflection inside the settling transaction. The savepoint
 * keeps the reflection (and its paid debit) when publication fails: the feed
 * insert, the interaction mirror and the reflection's feed link land together
 * or not at all, and a retry with the same idempotency key tries again. The
 * Planetary Agents webhook is skipped inside the transaction and returned as
 * an `afterCommit` callback so an event is never pushed before COMMIT succeeds.
 */
async function publishReflectionInSavepoint(
  client: PoolClient,
  record: RecipeReflectionRecord,
  submission: ReflectionSubmission,
  author: ReflectionAuthor,
): Promise<ReflectionPublicationOutcome> {
  await client.query("SAVEPOINT mcp_reflection_feed");
  try {
    const metadataPayload = reflectionFeedPayload(record, submission, author);
    const receipt = await feedDatabase.publishFeedEvent({
      actorId: author.authorId,
      eventType: "recipe_review",
      metadataPayload,
      identity: { share: true, explicit: true },
      skipWebhook: true,
      client,
    });
    const feedEventId = receipt.feedPublished ? (receipt.event?.id ?? null) : null;
    if (!feedEventId) throw new Error(receipt.error ?? "Feed event was not stored");
    // A failed mirror leaves the transaction aborted; this write then fails too.
    await client.query(
      `UPDATE recipe_reflections
          SET feed_event_id = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2`,
      [feedEventId, record.id],
    );
    await client.query("RELEASE SAVEPOINT mcp_reflection_feed");
    const agentEmail =
      receipt.agentEmail ??
      author.agentEmail ??
      (submission.agentSlug
        ? `${submission.agentSlug.toLowerCase()}@agentic.alchm.kitchen`
        : `${author.authorId}@agentic.alchm.kitchen`);
    const afterCommit =
      author.isAgentAuthor
        ? async (): Promise<void> => {
          await invalidateCommunityAgentsCache();
          if (typeof feedDatabase.pushAgentFeedWebhook !== "function") return;
          await feedDatabase
            .pushAgentFeedWebhook({
              agentEmail,
              agentDisplayName: author.resolvedAgentName,
              eventType: "recipe_review",
              metadataPayload,
            })
            .catch(() => undefined);
        }
        : undefined;
    return {
      publication: {
        feedPublished: true,
        feedEventId,
        legacyInteractionStatus: receipt.legacyInteractionStatus,
      },
      ...(afterCommit ? { afterCommit } : {}),
    };
  } catch (err) {
    await client.query("ROLLBACK TO SAVEPOINT mcp_reflection_feed");
    process.stderr.write(
      `[mcp/submit_recipe_reflection] feed publication failed: ${String(err)}\n`,
    );
    return {
      publication: {
        feedPublished: false,
        feedEventId: null,
        legacyInteractionStatus: "failed",
        error: "Feed publication failed; the reflection was saved",
      },
    };
  }
}

/** Publish a reflection unless it already is, or moderation has removed it. */
function publishIfUnpublished(
  client: PoolClient,
  record: RecipeReflectionRecord,
  submission: ReflectionSubmission,
  author: ReflectionAuthor,
): Promise<ReflectionPublicationOutcome> | ReflectionPublicationOutcome {
  if (record.feedEventId)
    return {
      publication: {
        feedPublished: true,
        feedEventId: record.feedEventId,
        legacyInteractionStatus: "not_requested",
      },
    };
  // Deleting a feed event nulls feed_event_id (ON DELETE SET NULL), just as a
  // failed publication leaves it; a replay must not put moderated text back.
  if (record.hidden || record.deletedAt || record.contentState === "rejected")
    return {
      publication: {
        feedPublished: false,
        feedEventId: null,
        legacyInteractionStatus: "not_requested",
        error: "The reflection was moderated and is not republished",
      },
    };
  return publishReflectionInSavepoint(client, record, submission, author);
}

/** Debit, store (or find the replayed original) and publish, in `client`'s transaction. */
async function settleReflection(
  client: PoolClient,
  caller: ResolvedCaller,
  author: ReflectionAuthor,
  submission: ReflectionSubmission,
  payment: PaymentRequest,
): Promise<SettledReflection> {
  const name = "submit_recipe_reflection";
  const debit = await debitForTool(name, caller, payment, client);
  const refusal = paymentFailure(name, caller, debit);
  if (refusal) throw new SettlementRefusal({ ...refusal, billing: billingReceipt(debit, payment) });
  const prior =
    debit.replayed && debit.ledgerKey
      ? await recipeReflectionsService.findByDeliveryKey(author.authorId, debit.ledgerKey, client)
      : null;
  const record =
    prior ??
    (await recipeReflectionsService.createReflection({
      recipeId: submission.recipeId,
      authorId: author.authorId,
      deliveryKey: debit.ledgerKey ?? null,
      source: submission.source,
      contentState: "proposed",
      review: submission.review,
      isAgent: author.isAgentAuthor,
      provenance: {
        mcpCaller: caller.caller,
        ...(submission.agentSlug ? { agentSlug: submission.agentSlug } : {}),
        ...(caller.apiKeyId ? { apiKeyId: caller.apiKeyId } : {}),
      },
      client,
    }));
  const { publication, afterCommit } = await publishIfUnpublished(client, record, submission, author);
  return { debit, record, replayed: prior !== null, publication, ...(afterCommit ? { afterCommit } : {}) };
}

function reflectionResult(
  { debit, record, replayed, publication }: SettledReflection,
  submission: ReflectionSubmission,
  author: ReflectionAuthor,
  payment: PaymentRequest,
): ToolResult {
  return {
    ok: true,
    data: {
      reflectionId: record.id,
      recipeId: record.recipeId,
      authorId: record.authorId,
      agentSlug: submission.agentSlug ?? null,
      agentName: author.resolvedAgentName,
      reflection: record.review,
      contentState: record.contentState,
      published: publication.feedPublished,
      publicationReceipt: publication,
      replayed,
      timestamp: formatReflectionTimestamp(record.createdAt),
    },
    billing: billingReceipt(debit, payment),
    summary: {
      reflectionId: record.id,
      recipeId: record.recipeId,
      authorId: record.authorId,
      published: publication.feedPublished,
      replayed,
      legacyInteractionStatus: publication.legacyInteractionStatus,
    },
  };
}

/**
 * Submits an authentic culinary critique/reflection from an external agent.
 * The 0.4 ESMS debit and the `recipe_reflections` row commit in one
 * transaction, so a caller is never charged for a reflection that was not
 * stored. Feed publication (and its `user_recipe_interactions` mirror) is
 * attempted in the same transaction behind a savepoint. With an idempotency
 * key, a retry returns the stored reflection without charging again and
 * re-attempts a publication that previously failed.
 */
export async function submitRecipeReflection(
  args: SubmitRecipeReflectionArgs,
  caller: ResolvedCaller,
  authorizedAuthor?: ReflectionAuthor,
  payment: PaymentRequest = UNKEYED_PAYMENT,
): Promise<ToolResult> {
  const parsed = parseReflectionSubmission(args);
  if ("failure" in parsed) return parsed.failure;
  const { submission } = parsed;
  const author =
    authorizedAuthor ?? (await resolveReflectionAuthor(args.agentSlug, caller));
  if (!author) {
    return {
      ok: false,
      data: null,
      errorCode: "FORBIDDEN",
      errorMessage:
        "A reflection must be attributed to the authenticated API key owner",
      summary: { reason: "unresolvable-author" },
    };
  }
  try {
    const settled = await withTransaction((client) =>
      settleReflection(client, caller, author, submission, payment),
    );
    await settled.afterCommit?.();
    return reflectionResult(settled, submission, author, payment);
  } catch (err) {
    if (err instanceof SettlementRefusal) return err.result;
    throw err;
  }
}

// ─── Dispatch + invocation wrapper ────────────────────────────────────

export type { ToolName } from "./catalog";

/**
 * Stringify an error and walk its `cause` chain so the root reason
 * lands in `mcp_invocations.error_message` instead of the outermost
 * wrapper. Bug surfaced when a 401 from a self-fetch was being masked
 * by "Failed to calculate natal chart." Cap the chain at 4 hops to
 * avoid pathological loops.
 */
function formatErrorWithCauseChain(err: unknown): string {
  const parts: string[] = [];
  let cursor: unknown = err;
  for (let hop = 0; hop < 4 && cursor != null; hop++) {
    if (cursor instanceof Error) {
      parts.push(cursor.message);
      cursor = (cursor as { cause?: unknown }).cause;
    } else {
      parts.push(String(cursor));
      break;
    }
  }
  return parts.length > 0 ? parts.join(" ← ") : "unknown";
}

async function getUserAllowanceHandler(
  caller: ResolvedCaller,
): Promise<ToolResult> {
  const toolCostsSummary = {
    generate_cosmic_recipe: {
      totalEsms: 10,
      perAxis: 2.5,
      unit: "ESMS",
      description: "Search catalog recipes by element, diet, cuisine",
    },
    create_evidence_snapshot: {
      totalEsms: 10,
      perAxis: 2.5,
      unit: "ESMS",
      description: "Bundle live transits, ingredient scan, and candidate recipes",
    },
    submit_recipe_reflection: {
      totalEsms: 0.4,
      perAxis: 0.1,
      unit: "ESMS",
      description: "Submit culinary reflection and mirror to feed",
    },
    get_live_sky_transits: {
      totalEsms: 0,
      free: true,
      description: "Live planetary transits and elemental balance",
    },
    alchemize_ingredients: {
      totalEsms: 0,
      free: true,
      description: "Elemental ESMS breakdown and thermodynamics",
    },
    compute_synastry_overlay: {
      totalEsms: 0,
      free: true,
      description: "Inter-chart aspects and relationship dynamics",
    },
    get_transit_natal_overlay: {
      totalEsms: 0,
      free: true,
      description: "Transit-to-natal planetary overlays",
    },
    compute_triplicate_synastry: {
      totalEsms: 0,
      free: true,
      description: "Natal synergy and resonance quote",
    },
    get_user_allowance: {
      totalEsms: 0,
      free: true,
      description: "Check authenticated caller balance and allowances",
    },
    substitute_ingredient: {
      totalEsms: 0,
      free: true,
      description: "Culinary substitutions and dietary adaptation",
    },
    build_consolidated_grocery_list: {
      totalEsms: 0,
      free: true,
      description: "Aisle-grouped consolidated shopping list across recipes",
    },
    what_to_cook_now: {
      totalEsms: 10,
      perAxis: 2.5,
      unit: "ESMS",
      description: "Pantry and celestial-aligned dish recommendations",
    },
    update_culinary_profile: {
      totalEsms: 0,
      free: true,
      description: "Update saved allergens, dislikes, and dietary preferences",
    },
  };

  const rateLimitRpm = rpmForTier(caller.rateLimitTier);

  if (!caller.userId) {
    return {
      ok: true,
      data: {
        authenticated: false,
        userId: null,
        tier: "anonymous",
        rateLimitTier: "anonymous",
        rateLimitRpm,
        balances: null,
        toolCosts: toolCostsSummary,
        remediation:
          "To unlock authenticated paid tools and access personalized balances, pass 'Authorization: Bearer <sk_alchm_...>' or '_meta.apiKey' minted at https://alchm.kitchen/profile/api-keys.",
      },
      summary: { authenticated: false, tier: "anonymous" },
    };
  }

  let balances = { spirit: 0, essence: 0, matter: 0, substance: 0 };
  let tier = caller.rateLimitTier ?? "authenticated";

  try {
    if (process.env.DATABASE_URL) {
      const balanceResult = await executeQuery<{
        spirit: string | number;
        essence: string | number;
        matter: string | number;
        substance: string | number;
      }>(
        `SELECT spirit, essence, matter, substance
           FROM token_balances
          WHERE user_id = $1
          LIMIT 1`,
        [caller.userId],
      );
      const [row] = balanceResult.rows;
      if (row) {
        balances = {
          spirit: Number(row.spirit) || 0,
          essence: Number(row.essence) || 0,
          matter: Number(row.matter) || 0,
          substance: Number(row.substance) || 0,
        };
      }

      const subResult = await executeQuery<{ tier: string }>(
        `SELECT tier FROM user_subscriptions WHERE user_id = $1 AND status = 'active' LIMIT 1`,
        [caller.userId],
      );
      const [subRow] = subResult.rows;
      if (subRow) {
        ({ tier } = subRow);
      }
    }
  } catch (err) {
    process.stderr.write(
      `[mcp/allowance] failed to read balance: ${String(err)}\n`,
    );
  }

  return {
    ok: true,
    data: {
      authenticated: true,
      userId: caller.userId,
      tier,
      rateLimitTier: caller.rateLimitTier ?? "authenticated",
      rateLimitRpm,
      balances,
      toolCosts: toolCostsSummary,
    },
    summary: { authenticated: true, tier, balances },
  };
}

function executeOtherTool(
  name: ToolName,
  args: Record<string, unknown>,
  caller: ResolvedCaller,
  reflectionAuthor?: ReflectionAuthor,
  payment?: PaymentRequest,
): Promise<ToolResult> | ToolResult {
  switch (name) {
    case "get_live_sky_transits":
      return getLiveSkyTransits(args);
    case "generate_cosmic_recipe":
      return generateCosmicRecipe(args, caller);
    case "compute_synastry_overlay":
      return computeSynastryOverlay(args);
    case "get_transit_natal_overlay":
      return getTransitNatalOverlay(args);
    case "compute_triplicate_synastry":
      return computeTriplicateSynastry(args);
    case "create_evidence_snapshot":
      return createEvidenceSnapshot(args);
    case "submit_recipe_reflection":
      return submitRecipeReflection(args, caller, reflectionAuthor, payment);
    case "get_user_allowance":
      return getUserAllowanceHandler(caller);
    case "substitute_ingredient":
      return substituteIngredientHandler(args);
    case "build_consolidated_grocery_list":
      return buildConsolidatedGroceryListHandler(args);
    case "what_to_cook_now":
      return whatToCookNowHandler(args, caller);
    case "update_culinary_profile":
      return updateCulinaryProfileHandler(args, caller);
    case "simulate_hermetic_cauldron":
      return simulateHermeticCauldronHandler(args);
    default:
      return {
        ok: false,
        data: null,
        errorCode: "NOT_FOUND",
        errorMessage: `Unknown tool: ${name}`,
        summary: { reason: "unknown-tool" },
      };
  }
}

interface ToolInvocationState {
  startedAt: number;
  calledAtIso: string;
  caller: ResolvedCaller;
  tokensDebited: DebitOutcome["amounts"];
}

interface ToolAuthorization {
  author?: ReflectionAuthor;
  failure?: ToolResult;
}

function toolFailure(
  errorCode: NonNullable<ToolResult["errorCode"]>,
  errorMessage: string,
  remediation?: string,
): ToolResult {
  return {
    ok: false,
    data: null,
    errorCode,
    errorMessage,
    ...(remediation ? { remediation } : {}),
    summary: { reason: errorCode.toLowerCase() },
  };
}

function createToolInvocationState(): ToolInvocationState {
  return {
    startedAt: performance.now(),
    calledAtIso: new Date().toISOString(),
    caller: {
      userId: null,
      apiKeyId: null,
      caller: "unknown",
      isSynthetic: false,
      rateLimitTier: null,
    },
    tokensDebited: null,
  };
}

function toolInvocationOptions(
  args: Record<string, unknown>,
  options: InvocationOptions,
): InvocationOptions & { correlationId: string } {
  const meta = isRecord(args) && isRecord(args._meta) ? args._meta : {};
  return {
    ...options,
    correlationId: correlationIdFor(
      meta.correlationId ?? meta.requestId ?? options.correlationId,
    ),
    ...(typeof meta.traceId === "string" ? { traceId: meta.traceId } : {}),
    ...(typeof meta.evidenceSnapshotId === "string"
      ? { evidenceSnapshotId: meta.evidenceSnapshotId }
      : {}),
  };
}

function callerPreflightFailure(caller: ResolvedCaller): ToolResult | null {
  if (caller.authError)
    return toolFailure(
      caller.authError === "INVALID_KEY" ? "UNAUTHORIZED" : "UNAVAILABLE",
      "API key authentication failed or is unavailable",
      caller.authError === "INVALID_KEY"
        ? "Ensure the API key passed via 'Authorization: Bearer <key>' or '_meta.apiKey' is valid and minted from https://alchm.kitchen/profile/api-keys."
        : "Authentication service or database is temporarily unreachable. Retry after a brief delay.",
    );
  if (caller.isSynthetic) return null;
  const rl = checkMcpRateLimit({
    apiKeyId: caller.apiKeyId,
    rateLimitTier: caller.rateLimitTier,
  });
  if (rl.allowed) return null;
  const retryAfterSec = Math.ceil(rl.resetMs / 1000);
  return {
    ...toolFailure(
      "RATE_LIMIT",
      `MCP rate limit exceeded: ${rl.limit}/min. Retry in ${retryAfterSec}s.`,
      `Rate limit exceeded for tier '${caller.rateLimitTier ?? "anonymous"}'. Pause requests and retry after ${retryAfterSec} seconds.`,
    ),
    summary: { reason: "rate-limited", limit: rl.limit, retryAfterSec },
  };
}

async function authorizeTool(
  name: ToolName,
  args: Record<string, unknown>,
  caller: ResolvedCaller,
): Promise<ToolAuthorization> {
  if (
    name === "compute_synastry_overlay" &&
    args.cacheStrategy === "write" &&
    !caller.isSynthetic
  )
    return {
      failure: toolFailure(
        "FORBIDDEN",
        "Writing shared natal-chart caches requires the internal integration credential",
        "Writing to shared natal caches is reserved for internal synthetic probes. Use cacheStrategy='bypass' or omit cacheStrategy.",
      ),
    };
  if (name !== "submit_recipe_reflection") return {};
  if (!caller.userId || !caller.apiKeyId || caller.isSynthetic)
    return {
      failure: toolFailure(
        "UNAUTHORIZED",
        "Recipe reflections require an authenticated, non-synthetic API key owner",
        "Submitting recipe reflections requires authentication. Provide an active API key minted at https://alchm.kitchen/profile/api-keys.",
      ),
    };
  const author = await resolveReflectionAuthor(args.agentSlug, caller);
  if (!author)
    return {
      failure: toolFailure(
        "FORBIDDEN",
        "The requested reflection author does not belong to this API key",
        "The specified agentSlug does not belong to the authenticated account. Submit without agentSlug or use your account's assigned agent identity.",
      ),
    };
  return { author };
}

function paymentFailure(
  name: ToolName,
  caller: ResolvedCaller,
  debit: DebitOutcome,
): ToolResult | null {
  if (debit.reason?.startsWith("insufficient-"))
    return toolFailure(
      "QUOTA",
      `MCP token quota: ${debit.reason}`,
      "Insufficient ESMS token balance. Top up your ESMS tokens at https://alchm.kitchen/account/billing or use free tools such as alchemize_ingredients or get_live_sky_transits.",
    );
  if (debit.reason === "idempotency-conflict")
    return toolFailure(
      "CONFLICT",
      "This idempotency key was already used with different arguments; use a new key for a new request",
      "The provided idempotencyKey has already been used for a different payload. Provide a unique key or omit it.",
    );
  if (debit.reason === "idempotency-expired")
    return toolFailure(
      "CONFLICT",
      `This idempotency key settled more than ${IDEMPOTENCY_REPLAY_HOURS} hours ago and can no longer be replayed; use a new key`,
      "This idempotencyKey is older than 24 hours. Generate a fresh idempotencyKey.",
    );
  const exempt =
    debit.reason === "free-tool" ||
    debit.reason === "synthetic-probe-exempt" ||
    (debit.reason === "anonymous-caller" &&
      !caller.userId &&
      name !== "submit_recipe_reflection");
  if (!debit.applied && !exempt)
    return toolFailure(
      "UNAVAILABLE",
      "The MCP payment could not be settled; the tool was not executed",
      "Payment settlement failed or was unreachable. Check network status and retry with exponential backoff.",
    );
  return null;
}

function dispatchAuthorizedTool(
  name: ToolName,
  args: Record<string, unknown>,
  caller: ResolvedCaller,
  author?: ReflectionAuthor,
  payment?: PaymentRequest,
): Promise<ToolResult> | ToolResult {
  if (name !== "alchemize_ingredients")
    return executeOtherTool(name, args, caller, author, payment);
  // Validated above; narrow without casting unchecked input.
  const { ingredients } = args;
  if (
    !Array.isArray(ingredients) ||
    !ingredients.every((item): item is string => typeof item === "string")
  )
    return toolFailure("INVALID_ARGS", "ingredients[] required");
  return alchemizeIngredients({ ingredients });
}

async function executeReadyTool(
  name: ToolName,
  args: Record<string, unknown>,
  state: ToolInvocationState,
): Promise<ToolResult> {
  const signal = getMcpInvocationContext()?.signal;
  signal?.throwIfAborted();
  const caller = await resolveCaller(args);
  state.caller = caller;
  const context = getMcpInvocationContext();
  if (context)
    context.caller = caller.caller
      .replace(/[^a-zA-Z0-9._:-]/g, "_")
      .slice(0, 64);
  const preflightFailure = callerPreflightFailure(caller);
  if (preflightFailure) return preflightFailure;
  const authorization = await authorizeTool(name, args, caller);
  if (authorization.failure) return authorization.failure;
  signal?.throwIfAborted();
  if (!TOOL_COSTS[name])
    return dispatchAuthorizedTool(name, args, caller, authorization.author);
  const payment = paymentRequest(name, args);
  // A reflection settles inside its own write transaction.
  const result =
    name === "submit_recipe_reflection"
      ? await dispatchAuthorizedTool(
        name,
        args,
        caller,
        authorization.author,
        payment,
      )
      : await deliverThenSettle(name, args, caller, payment);
  state.tokensDebited = result.billing?.amounts ?? null;
  return result;
}

function paymentRequest(
  name: ToolName,
  args: Record<string, unknown>,
): PaymentRequest {
  const meta = isRecord(args._meta) ? args._meta : {};
  return {
    idempotencyKey:
      typeof meta.idempotencyKey === "string" ? meta.idempotencyKey : null,
    fingerprint: requestFingerprint(name, args),
  };
}

function billingReceipt(
  debit: DebitOutcome,
  payment: PaymentRequest,
): BillingReceipt {
  const status: BillingStatus = debit.replayed
    ? "replayed"
    : debit.applied
      ? "charged"
      : "not_charged";
  return {
    status,
    ...(status === "not_charged" && debit.reason ? { reason: debit.reason } : {}),
    amounts: debit.amounts,
    idempotencyKey: payment.idempotencyKey,
  };
}

/**
 * Paid reads are charged on delivery: the tool runs first and only a
 * successful result is settled, so a failed or partial result never costs the
 * caller. A refused settlement withholds the result.
 */
async function deliverThenSettle(
  name: ToolName,
  args: Record<string, unknown>,
  caller: ResolvedCaller,
  payment: PaymentRequest,
): Promise<ToolResult> {
  const result = await dispatchAuthorizedTool(name, args, caller);
  if (!result.ok)
    return {
      ...result,
      billing: {
        status: "not_charged",
        reason: "not-delivered",
        amounts: null,
        idempotencyKey: payment.idempotencyKey,
      },
    };
  // A caller that has gone away is not charged for a result it cannot receive.
  getMcpInvocationContext()?.signal.throwIfAborted();
  const debit = await debitForTool(name, caller, payment);
  const billing = billingReceipt(debit, payment);
  const unsettled = paymentFailure(name, caller, debit);
  if (unsettled) return { ...unsettled, billing };
  return { ...result, billing };
}

async function runValidatedTool(
  name: string,
  args: Record<string, unknown>,
  options: InvocationOptions,
  state: ToolInvocationState,
): Promise<ToolResult> {
  const canonicalName: ToolName | null = isToolName(name)
    ? (TOOL_ALIASES[name] ?? name)
    : null;
  if (!canonicalName)
    return toolFailure(
      "NOT_FOUND",
      `Unknown tool: ${name}`,
      "Inspect available tools via tools/list. Valid tools include get_live_sky_transits, alchemize_ingredients, generate_cosmic_recipe, get_user_allowance, etc.",
    );
  const invalid = validateToolArguments(canonicalName, args);
  if (invalid)
    return toolFailure(
      "INVALID_ARGS",
      invalid,
      "Input parameter validation failed. Check inputSchema constraints for valid types, coordinate bounds, and property requirements.",
    );
  const completed = await runMcpInvocation(options, () =>
    executeReadyTool(canonicalName, args, state),
  );
  return (
    completed ?? {
      ...toolFailure(
        "BUSY",
        "The MCP server is at its four-call concurrency limit; retry later",
        "Process concurrency limit reached (4 active calls). Back off and retry in 1 second.",
      ),
      summary: { reason: "busy", retryAfterSec: 1 },
    }
  );
}

function isInvocationCancelled(err: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted ?? false) return true;
  return (
    err instanceof Error &&
    (err.name === "AbortError" ||
      err.message === "MCP request deadline exceeded")
  );
}

function completeToolInvocation(
  name: string,
  args: Record<string, unknown>,
  state: ToolInvocationState,
  result: ToolResult,
  correlationId: string,
): ToolResult {
  const { caller, tokensDebited, startedAt, calledAtIso } = state;
  result.correlationId = correlationId;
  result.summary = {
    ...result.summary,
    correlationId,
    ...(result.billing ? { billing: result.billing.status } : {}),
  };
  recordInvocation(
    {
      toolName: name,
      arguments: args,
      caller: caller.caller,
      userId: caller.userId,
      apiKeyId: caller.apiKeyId,
    },
    { startedAt, calledAtIso },
    {
      success: result.ok,
      errorMessage: result.errorMessage ?? null,
      resultSummary: result.summary,
      tokensDebited,
    },
  ).catch(() => undefined);
  return result;
}

/**
 * Single entry point used by both the stdio MCP server and the
 * in-process synthetic probe. Resolves the caller, debits tokens when
 * the tool has a cost, dispatches to the handler, and writes one row to
 * `mcp_invocations`.
 */
export async function invokeTool(
  name: string,
  args: Record<string, unknown>,
  options: InvocationOptions = {},
): Promise<ToolResult> {
  const state = createToolInvocationState();
  const invocationOptions = toolInvocationOptions(args, options);
  let result: ToolResult;
  try {
    result = await runValidatedTool(name, args, invocationOptions, state);
  } catch (err) {
    result = toolFailure(
      isInvocationCancelled(err, options.signal) ? "CANCELLED" : "INTERNAL",
      formatErrorWithCauseChain(err),
    );
  }
  return completeToolInvocation(
    name,
    args,
    state,
    result,
    invocationOptions.correlationId,
  );
}

function structuredObject(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : { data: value };
}

/**
 * The wire payload for one result: `structuredContent`, and the JSON text
 * beside it. Both shapes conform to the tool's published outputSchema.
 */
export function structuredToolContent(
  result: ToolResult,
): Record<string, unknown> {
  const billing = result.billing ? { billing: result.billing } : {};
  if (result.ok)
    return {
      ...structuredObject(result.data),
      correlationId: result.correlationId,
      ...billing,
    };
  return {
    errorCode: result.errorCode ?? "INTERNAL",
    message: result.errorMessage ?? "Tool failed",
    ...(result.remediation ? { remediation: result.remediation } : {}),
    correlationId: result.correlationId,
    ...(result.data !== null ? { data: result.data } : {}),
    ...(typeof result.summary.retryAfterSec === "number"
      ? { retryAfterSec: result.summary.retryAfterSec }
      : {}),
    ...billing,
  };
}

export type { DebitOutcome };

export {
  type CallerCulinaryProfile,
  getUserCulinaryProfile,
  isRecipeSafeForProfile,
  substituteIngredientHandler,
  buildConsolidatedGroceryListHandler,
  whatToCookNowHandler,
  updateCulinaryProfileHandler,
} from "./culinaryTools";

export {
  simulateHermeticCauldronHandler,
  type HermeticCauldronOutput,
} from "./cauldronTools";
