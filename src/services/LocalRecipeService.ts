import { unstable_cache } from "next/cache";
import { getValidatedAssetUrl } from "@/lib/assets";
import { executeQuery } from "@/lib/database";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { _logger } from "@/lib/logger";
import { storedQuantities } from "@/lib/recipes/alchemicalMatch";
import { CATALOG_TTL_MS } from "@/lib/recipes/catalogTtl";
import { startPublicationRead } from "@/lib/recipes/unpublishedCopies";
import { redisGet, redisSet, redisDel } from "@/lib/redis";
import {
  RecipeNutritionSchema,
  toDomainRecipeNutrition,
} from "@/lib/validation/recipeResponseSchemas";
import type {
  ElementalProperties,
  Recipe,
  RecipeIngredient,
} from "@/types/recipe";
import { publicCuisine } from "@/utils/internalCuisineCodes";
import { logger } from "@/utils/logger";
import {
  isPhysicsModelVersion,
  type PhysicsModelVersion,
} from "@/utils/physicsModelVersion";
import { getAssetUrl } from "@/utils/urlUtils";

interface RecipeReadModelContext {
  seasonal?: string[];
  timeOfDay?: string[];
  [key: string]: unknown;
}

interface RecipeReadModelElementalProperties {
  fire?: number;
  Fire?: number;
  water?: number;
  Water?: number;
  earth?: number;
  Earth?: number;
  air?: number;
  Air?: number;
}

interface RecipeReadModel {
  id?: string;
  name?: string;
  description?: string | null;
  cuisine?: string | null;
  category?: string | null;
  dietary_tags?: string[] | null;
  allergens?: string[] | null;
  contexts?: RecipeReadModelContext[] | null;
  image_url?: string | null;
  ingredients?: unknown;
  instructions?: unknown;
  prep_time_minutes?: number | null;
  cook_time_minutes?: number | null;
  servings?: number | null;
  elemental_properties?: RecipeReadModelElementalProperties | null;
  nutritional_profile?: NonNullable<Recipe['nutrition']> | null;
  /** { spirit, essence, matter, substance, totalASharp, matchRate }: the ingredient sum. */
  alchemical_quantities?: unknown;
  /** Unified Physics model version stamp (omitted/null = immutable legacy v1). */
  physicsVersion?: PhysicsModelVersion | string | null;
}

interface DbRecipeRow {
  id: string;
  name: string;
  description?: string | null;
  cuisine?: string | null;
  cuisine_type?: string | null;
  category?: string | null;
  instructions?: unknown;
  prep_time_minutes?: number | null;
  cook_time_minutes?: number | null;
  servings?: number | null;
  dietary_tags?: string[] | null;
  allergens?: string[] | null;
  nutritional_profile?: unknown;
  ingredients?: unknown;
  meal_types?: string[] | null;
  seasons?: string[] | null;
  elemental_properties?: unknown;
  image_url?: string | null;
  created_at?: string | Date | null;
  updated_at?: string | Date | null;
  read_model?: RecipeReadModel | null;
}

const DEFAULT_ELEMENTAL_PROPERTIES: ElementalProperties = {
  Fire: 0.25,
  Water: 0.25,
  Earth: 0.25,
  Air: 0.25,
};

const RECIPE_QUERY = `
  SELECT
    r.id,
    r.name,
    r.description,
    r.cuisine,
    r.category,
    r.prep_time_minutes,
    r.cook_time_minutes,
    r.servings,
    r.dietary_tags::text[] AS dietary_tags,
    r.allergens::text[] AS allergens,
    r.nutritional_profile,
    r.image_url,
    r.created_at,
    r.updated_at,
    r.read_model
  FROM recipes r
  WHERE r.is_public = true
`;

function parseJsonUnknown(value: unknown): unknown {
  if (value == null) {
    return null;
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRecipeNutrition(value: unknown): NonNullable<Recipe["nutrition"]> | undefined {
  const unparsed = parseJsonUnknown(value);
  if (!unparsed || typeof unparsed !== "object") {
    return undefined;
  }
  if (Object.keys(unparsed).length === 0) {
    return undefined;
  }
  const result = RecipeNutritionSchema.safeParse(unparsed);
  if (result.success) {
    return toDomainRecipeNutrition(result.data);
  }
  _logger.error("[LocalRecipeService] Recipe nutrition rejected by schema:", {
    errors: result.error.issues,
    keys: Object.keys(unparsed),
  });
  return undefined;
}

function normalizeInstructions(value: unknown): string[] {
  const parsed = parseJsonUnknown(value) ?? [];

  if (Array.isArray(parsed)) {
    return parsed
      .map((step) => {
        if (typeof step === "string") return step;
        if (isRecord(step)) {
          const candidate = step.instruction ?? step.text ?? step.step;
          return typeof candidate === "string" ? candidate : null;
        }
        return null;
      })
      .filter((step): step is string => Boolean(step));
  }

  if (isRecord(parsed)) {
    const { steps } = parsed;
    return normalizeInstructions(steps);
  }

  if (typeof parsed === "string" && parsed.trim()) {
    return [parsed];
  }

  return [];
}

function normalizeIngredients(value: unknown): RecipeIngredient[] {
  const parsed = parseJsonUnknown(value) ?? [];
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .map((ingredient): RecipeIngredient | null => {
      if (!isRecord(ingredient)) {
        return null;
      }

      const record = ingredient;
      const name = typeof record.name === "string" ? record.name : (typeof record.ingredient === "string" ? record.ingredient : null);
      if (!name) {
        return null;
      }

      const id = typeof record.id === "string" ? record.id : undefined;
      const notes = typeof record.notes === "string" ? record.notes : (typeof record.preparation === "string" ? record.preparation : undefined);
      const category = typeof record.category === "string" ? record.category : undefined;
      const asin = typeof record.asin === "string" ? record.asin : (typeof record.amazon_asin === "string" ? record.amazon_asin : undefined);

      return {
        name,
        amount: Number(record.amount ?? record.quantity ?? 0),
        unit: typeof record.unit === "string" ? record.unit : "",
        optional: Boolean(record.optional),
        ...(id !== undefined ? { id } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(asin !== undefined ? { asin } : {}),
      };
    })
    .filter((ingredient): ingredient is RecipeIngredient => Boolean(ingredient));
}

function hasDietaryTag(tags: string[] | null | undefined, tag: string): boolean {
  return (tags ?? []).some(
    (item) => item.toLowerCase().replace(/\s+/g, "") === tag,
  );
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function extractReadModelPhysicsVersion(
  raw: unknown,
): { physicsVersion?: PhysicsModelVersion } {
  return isPhysicsModelVersion(raw) ? { physicsVersion: raw } : {};
}

function mapRowToRecipe(row: DbRecipeRow): Recipe {
  // Prefer the denormalized read_model for performance and data consistency
  if (row.read_model) {
    const rm = row.read_model;
    const rmTags = toStringArray(rm.dietary_tags);
    const dietaryTags = rmTags.length > 0 ? rmTags : toStringArray(row.dietary_tags);
    const rmAllergens = toStringArray(rm.allergens);
    const allergens = rmAllergens.length > 0 ? rmAllergens : toStringArray(row.allergens);
    
    // Extract seasons from nested contexts if available
    let seasons: string[] = [];
    if (Array.isArray(rm.contexts)) {
      seasons = rm.contexts.flatMap((c) => c.seasonal ?? []);
    }
    
    // Extract meal types from nested contexts (timeOfDay)
    let mealTypes: string[] = [];
    if (Array.isArray(rm.contexts)) {
      mealTypes = rm.contexts.flatMap((c) => c.timeOfDay ?? []);
    }
    if (mealTypes.length === 0 && rm.category) {
      mealTypes = [rm.category];
    }

    const imageUrl = getAssetUrl(rm.image_url ?? row.image_url);
    const description = rm.description ?? row.description;
    const servings = rm.servings ?? row.servings;
    const createdAt = row.created_at ? new Date(row.created_at).toISOString() : undefined;
    const updatedAt = row.updated_at ? new Date(row.updated_at).toISOString() : undefined;
    const nutrition = parseRecipeNutrition(rm.nutritional_profile ?? row.nutritional_profile);
    const cuisine = publicCuisine(rm.cuisine ?? row.cuisine);
    // The same fields the static catalog carries, so a recipe that exists only
    // in the database can still be matched to a chart (/api/adept-table).
    const esms = storedQuantities(rm.alchemical_quantities);

    return {
      id: rm.id ?? row.id,
      name: rm.name ?? row.name,
      ...(imageUrl ? { image: imageUrl, imageUrl } : {}),
      ...(description ? { description } : {}),
      ...(cuisine ? { cuisine } : {}),
      ingredients: normalizeIngredients(rm.ingredients),
      instructions: normalizeInstructions(rm.instructions),
      prepTime: String(rm.prep_time_minutes ?? row.prep_time_minutes ?? 0),
      cookTime: String(rm.cook_time_minutes ?? row.cook_time_minutes ?? 0),
      totalTime: String((rm.prep_time_minutes ?? 0) + (rm.cook_time_minutes ?? 0)),
      timeToMake: `${(rm.prep_time_minutes ?? 0) + (rm.cook_time_minutes ?? 0)} minutes`,
      ...(servings !== undefined && servings !== null ? { servingSize: servings, numberOfServings: servings } : {}),
      mealType: mealTypes,
      ...(seasons.length ? { season: seasons } : {}),
      elementalProperties: {
        Fire: rm.elemental_properties?.fire ?? rm.elemental_properties?.Fire ?? 0.25,
        Water: rm.elemental_properties?.water ?? rm.elemental_properties?.Water ?? 0.25,
        Earth: rm.elemental_properties?.earth ?? rm.elemental_properties?.Earth ?? 0.25,
        Air: rm.elemental_properties?.air ?? rm.elemental_properties?.Air ?? 0.25,
      },
      allergens,
      isVegetarian: hasDietaryTag(dietaryTags, "vegetarian"),
      isVegan: hasDietaryTag(dietaryTags, "vegan"),
      isGlutenFree: hasDietaryTag(dietaryTags, "glutenfree") || hasDietaryTag(dietaryTags, "gluten-free"),
      isDairyFree: hasDietaryTag(dietaryTags, "dairyfree") || hasDietaryTag(dietaryTags, "dairy-free"),
      ...(nutrition ? { nutrition } : {}),
      ...(esms ? { spirit: esms.spirit, essence: esms.essence, matter: esms.matter, substance: esms.substance } : {}),
      ...extractReadModelPhysicsVersion(rm.physicsVersion),
      tags: dietaryTags,
      ...(createdAt ? { createdAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    };
  }

  // Fallback to legacy row-based mapping if read_model is missing
  const dietaryTags = toStringArray(row.dietary_tags);
  const legacyAllergens = toStringArray(row.allergens);
  const prepTime = row.prep_time_minutes ?? 0;
  const cookTime = row.cook_time_minutes ?? 0;
  const mealTypes = row.meal_types?.length ? row.meal_types : row.category ? [row.category] : [];
  const imageUrl = getAssetUrl(row.image_url);
  const legacyDesc = row.description;
  const legacyServings = row.servings;
  const legacyCreatedAt = row.created_at ? new Date(row.created_at).toISOString() : undefined;
  const legacyUpdatedAt = row.updated_at ? new Date(row.updated_at).toISOString() : undefined;
  const legacyNutrition = parseRecipeNutrition(row.nutritional_profile);
  const legacyCuisine = publicCuisine(row.cuisine ?? row.cuisine_type);

  return {
    id: row.id,
    name: row.name,
    ...(imageUrl ? { image: imageUrl, imageUrl } : {}),
    ...(legacyDesc ? { description: legacyDesc } : {}),
    ...(legacyCuisine ? { cuisine: legacyCuisine } : {}),
    ingredients: normalizeIngredients(row.ingredients),
    instructions: normalizeInstructions(row.instructions),
    prepTime: String(prepTime),
    cookTime: String(cookTime),
    totalTime: String(prepTime + cookTime),
    timeToMake: `${prepTime + cookTime} minutes`,
    ...(legacyServings !== undefined && legacyServings !== null ? { servingSize: legacyServings, numberOfServings: legacyServings } : {}),
    mealType: mealTypes,
    ...(row.seasons ? { season: row.seasons } : {}),
    elementalProperties: DEFAULT_ELEMENTAL_PROPERTIES, // Legacy fallback
    allergens: legacyAllergens,
    isVegetarian: hasDietaryTag(dietaryTags, "vegetarian"),
    isVegan: hasDietaryTag(dietaryTags, "vegan"),
    isGlutenFree: hasDietaryTag(dietaryTags, "glutenfree"),
    isDairyFree: hasDietaryTag(dietaryTags, "dairyfree"),
    ...(legacyNutrition ? { nutrition: legacyNutrition } : {}),
    tags: dietaryTags,
    ...(legacyCreatedAt ? { createdAt: legacyCreatedAt } : {}),
    ...(legacyUpdatedAt ? { updatedAt: legacyUpdatedAt } : {}),
  };
}


const REDIS_CATALOG_KEY = "recipes:catalog:all";
const REDIS_TTL_SECONDS = CATALOG_TTL_MS / 1000; // 5 minutes — matches in-process TTL

function isRedisCatalogCacheEnabled(): boolean {
  return process.env.REDIS_RECIPE_CATALOG_ENABLED === "true";
}

function isRedisAssetWarmEnabled(): boolean {
  return process.env.REDIS_ASSET_WARM_ENABLED === "true";
}

// The Upstash Redis client's GET call is a plain uncached fetch(), which
// Next 15 (uncached-by-default) flags as "dynamic API usage" — fatal for
// /recipes/[recipeId], which relies on ISR (revalidate = 3600). Wrapping the
// read in unstable_cache tells Next's Data Cache to own this read instead,
// so it no longer forces the route to bail from static to dynamic mid-render.
async function readCatalogFromRedis(): Promise<Recipe[] | null> {
  if (!isRedisCatalogCacheEnabled()) return null;
  try {
    return await redisGet<Recipe[]>(REDIS_CATALOG_KEY);
  } catch (err) {
    logger.warn("Redis cache read failed, falling through to DB:", err);
    return null;
  }
}

const getCachedCatalogFromNextRedis = unstable_cache(
  readCatalogFromRedis,
  ["recipe-catalog-redis-read"],
  { revalidate: REDIS_TTL_SECONDS },
);

/**
 * unstable_cache needs Next's incremental cache, which exists only inside a
 * Next.js request. Outside one (the standalone MCP server, scripts) it throws
 * an invariant error; read Redis directly there instead, so the catalog still
 * falls through to the database and the bundled recipes rather than vanishing.
 * Any other error is Next's to handle (prerender control flow included).
 */
async function getCachedCatalogFromRedis(): Promise<Recipe[] | null> {
  if (!isRedisCatalogCacheEnabled()) return null;
  try {
    return await getCachedCatalogFromNextRedis();
  } catch (err) {
    if (err instanceof Error && err.message.includes("incrementalCache missing"))
      return readCatalogFromRedis();
    throw err;
  }
}

function hasUnref(value: unknown): value is { unref: () => void } {
  return (
    typeof value === "object" &&
    value !== null &&
    "unref" in value &&
    typeof value.unref === "function"
  );
}

export class LocalRecipeService {
  private static _allRecipes: Recipe[] | null = null;
  private static _allRecipesLoadedAt: number | null = null;
  private static readonly CACHE_TTL_MS = REDIS_TTL_SECONDS * 1000;
  private static _catalogDegraded = false;

  /**
   * True when the most recent catalog load fell back to the hardcoded local
   * payload (DB empty or unreachable) instead of the authoritative Redis/DB
   * path. DB-only recipes are invisible in that state, so a "not found" from
   * getRecipeById is unreliable — ISR renderers use this to fail the render
   * (uncached) rather than cache a 404 for the revalidate window.
   */
  static isCatalogDegraded(): boolean {
    return this._catalogDegraded;
  }

  /** Returns the warm in-memory catalog without triggering Redis or Postgres reads. */
  static getCachedRecipesInMemory(): Recipe[] | null {
    return this.isCacheFresh() ? this._allRecipes : null;
  }

  private static isCacheFresh(): boolean {
    return (
      this._allRecipes !== null &&
      this._allRecipesLoadedAt !== null &&
      Date.now() - this._allRecipesLoadedAt < this.CACHE_TTL_MS
    );
  }

  private static async fetchRecipes(where = "", params: unknown[] = []): Promise<Recipe[]> {
    const query = `${RECIPE_QUERY} ${where}`;
    const result = await executeQuery<DbRecipeRow>(query, params);
    return result.rows.map(mapRowToRecipe);
  }

  /**
   * The catalog load in progress, if any. Concurrent callers on a cold or
   * expired cache share it rather than each running the catalog query: on a
   * small connection pool that stampede times out, and every caller that times
   * out is served the (uncached) static list instead of the live catalog.
   */
  private static _inFlightLoad: Promise<Recipe[]> | null = null;

  static async getAllRecipes(): Promise<Recipe[]> {
    // L1: in-process memory (warm path — sub-ms)
    if (this.isCacheFresh()) {
      return this._allRecipes!;
    }
    if (this._inFlightLoad) return this._inFlightLoad;
    const load = this.loadAllRecipes().finally(() => {
      // A cleared cache may have started a newer load; only release our own.
      if (this._inFlightLoad === load) this._inFlightLoad = null;
    });
    this._inFlightLoad = load;
    return load;
  }

  private static async loadAllRecipes(): Promise<Recipe[]> {
    // The bundled fallback below leaves out the copies of unpublished recipes; the
    // read of which they are begins now, beside the live query, not after it fails.
    startPublicationRead();
    // L2: Redis catalog cache (cross-instance — target <20ms)
    const cached = await getCachedCatalogFromRedis();
    if (cached && Array.isArray(cached) && cached.length > 0) {
      this._allRecipes = cached;
      this._allRecipesLoadedAt = Date.now();
      this._catalogDegraded = false;
      return cached;
    }

    // L3: PostgreSQL
    try {
      const recipes = await this.fetchRecipes("ORDER BY r.popularity_score DESC, r.created_at DESC");

      if (recipes.length === 0) {
        logger.warn("Database recipes table returned 0 rows, gracefully resolving local hardcoded payload fallback");
        const { getServerRecipes } = await import("@/actions/recipes");
        this._allRecipes = await getServerRecipes();
        this._allRecipesLoadedAt = Date.now();
        this._catalogDegraded = true;
        return this._allRecipes;
      }

      this._allRecipes = recipes;
      this._allRecipesLoadedAt = Date.now();
      this._catalogDegraded = false;

      // Populate Redis asynchronously, after the response is sent — keeps
      // this fire-and-forget write outside the render's dynamic-API
      // detection window (same reasoning as getCachedCatalogFromRedis above).
      // Disabled by default because the serialized catalog exceeds ~500 KB per write.
      if (isRedisCatalogCacheEnabled()) {
        runAfterResponse("recipes.cacheCatalog", () =>
          redisSet(REDIS_CATALOG_KEY, recipes, REDIS_TTL_SECONDS),
        );
      }

      // Part 3: Warm Image Asset Cache
      this.warmImageAssetCache(recipes);

      return recipes;
    } catch (error) {
      logger.error("Error loading recipes from database, extracting raw local fallback:", error);
      this._catalogDegraded = true;
      const { getServerRecipes } = await import("@/actions/recipes");
      return getServerRecipes();
    }
  }

  /**
   * Asynchronously warms the Redis cache for all recipe images.
   */
  private static warmImageAssetCache(recipes: Recipe[]): void {
    if (
      !isRedisAssetWarmEnabled() ||
      process.env.NODE_ENV === "test" ||
      !process.env.UPSTASH_REDIS_REST_URL ||
      !process.env.UPSTASH_REDIS_REST_TOKEN
    ) {
      return;
    }

    // Process in small batches to avoid Redis/Network congestion
    const batchSize = 20;
    const recipesWithImages = recipes.filter((r) => r.imageUrl && !r.imageUrl.startsWith("http"));

    const warmPromise = (async (): Promise<void> => {
      for (let i = 0; i < recipesWithImages.length; i += batchSize) {
        const batch = recipesWithImages.slice(i, i + batchSize);
        await Promise.allSettled(batch.map((r) => getValidatedAssetUrl(r.imageUrl)));
        // Tiny pause between batches; unref so serverless shutdown is never blocked.
        await new Promise((resolve) => {
          const timer: unknown = setTimeout(resolve, 50);
          if (hasUnref(timer)) {
            timer.unref();
          }
        });
      }
      logger.debug(`[AssetCache] Warmed ${recipesWithImages.length} image paths`);
    })();
    warmPromise.catch((err: unknown) => {
      logger.warn("[AssetCache] Failed warming asset cache:", err);
    });
  }


  private static async getRecipeByUuid(decodedId: string): Promise<Recipe | null> {
    let recipeFromDb: Recipe | undefined;
    let querySucceeded = false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        [recipeFromDb] = await this.fetchRecipes("AND r.id = $1", [decodedId]);
        querySucceeded = true;
        break;
      } catch (dbErr) {
        logger.warn(`Direct UUID query attempt ${attempt + 1} failed for '${decodedId}':`, dbErr);
      }
    }
    if (querySucceeded) {
      this._catalogDegraded = false;
      return recipeFromDb ?? null;
    }
    // Check Redis catalog cache before giving up; never launch two full-table
    // Postgres scans against a contended pool when the single-row PK query failed.
    const cached = await getCachedCatalogFromRedis().catch(() => null);
    const redisHit = Array.isArray(cached) ? cached.find((r) => String(r.id) === decodedId) : undefined;
    if (redisHit) {
      this._catalogDegraded = false;
      return redisHit;
    }
    this._catalogDegraded = true;
    return null;
  }

  static async getRecipeById(recipeId: string): Promise<Recipe | null> {
    if (!recipeId) return null;

    try {
      const decodedId = decodeURIComponent(recipeId);
      if (this.isCacheFresh() && this._allRecipes) {
        const cachedHit = this._allRecipes.find(
          (r) => String(r.id) === decodedId || r.name === decodedId,
        );
        if (cachedHit) return cachedHit;
      }

      // Query single row by UUID primary key first so cold lambdas don't block
      // on a full-catalog scan and connection pool storm before checking 1 row.
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(decodedId);
      if (isUuid) {
        return await this.getRecipeByUuid(decodedId);
      }

      const allRecipes = await this.getAllRecipes();
      return allRecipes.find((r) => String(r.id) === decodedId || r.name === decodedId) ?? null;
    } catch (error) {
      logger.error(`Error getting recipe by id '${recipeId}':`, error);
      try {
        const decodedId = decodeURIComponent(recipeId);
        const { getServerRecipes } = await import("@/actions/recipes");
        const recipes = await getServerRecipes();
        return recipes.find((r) => String(r.id) === decodedId || r.name === decodedId) ?? null;
      } catch (_innerError) {
        return null;
      }
    }
  }

  static async getRecipesByCuisine(cuisineName: string): Promise<Recipe[]> {
    if (!cuisineName) {
      return [];
    }

    try {
      const allRecipes = await this.getAllRecipes();
      return allRecipes.filter(
        (recipe) => recipe.cuisine?.toLowerCase() === cuisineName.toLowerCase(),
      );
    } catch (error) {
      logger.error(`Error getting recipes for cuisine '${cuisineName}':`, error);
      return [];
    }
  }

  static async searchRecipes(query: string): Promise<Recipe[]> {
    if (!query) {
      return [];
    }

    try {
      const normalizedQuery = query.toLowerCase().trim();
      const recipes = await this.getAllRecipes();

      return recipes.filter((recipe) => {
        if (recipe.name.toLowerCase().includes(normalizedQuery)) {
          return true;
        }


        if (recipe.description?.toLowerCase().includes(normalizedQuery)) {
          return true;
        }

        return recipe.ingredients.some((ingredient) =>
          ingredient.name.toLowerCase().includes(normalizedQuery),
        );
      });
    } catch (error) {
      logger.error(`Error searching recipes for query '${query}':`, error);
      return [];
    }
  }

  static async getRecipesByMealType(mealType: string): Promise<Recipe[]> {
    if (!mealType) {
      return [];
    }

    try {
      const normalizedMealType = mealType.toLowerCase().trim();
      const recipes = await this.getAllRecipes();

      return recipes.filter((recipe) => {
        if (!recipe.mealType) {
          return false;
        }

        return Array.isArray(recipe.mealType)
          ? recipe.mealType.some((value) => value.toLowerCase() === normalizedMealType)
          : recipe.mealType.toLowerCase() === normalizedMealType;
      });
    } catch (error) {
      logger.error(`Error getting recipes for meal type '${mealType}':`, error);
      return [];
    }
  }

  static async getRecipesBySeason(season: string): Promise<Recipe[]> {
    if (!season) {
      return [];
    }

    try {
      const normalizedSeason = season.toLowerCase().trim();
      const recipes = await this.getAllRecipes();

      return recipes.filter((recipe) => {
        if (!recipe.season) {
          return false;
        }

        return Array.isArray(recipe.season)
          ? recipe.season.some((value) => value.toLowerCase() === normalizedSeason)
          : recipe.season.toLowerCase() === normalizedSeason;
      });
    } catch (error) {
      logger.error(`Error getting recipes for season '${season}':`, error);
      return [];
    }
  }

  static clearCache(): void {
    this._allRecipes = null;
    this._allRecipesLoadedAt = null;
    this._catalogDegraded = false;
    // Callers after an invalidation must not join a load that began before it.
    this._inFlightLoad = null;
    if (isRedisCatalogCacheEnabled()) {
      redisDel(REDIS_CATALOG_KEY).catch(() => {});
    }
  }
}
