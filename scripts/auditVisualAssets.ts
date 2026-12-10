import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  allCookingMethods,
  dryCookingMethods,
  molecularCookingMethods,
  rawCookingMethods,
  traditionalCookingMethods,
  transformationMethods,
  wetCookingMethods,
} from "@/data/cooking/methods";
import { ALCHEMICAL_METHOD_PROFILES } from "@/data/cooking/profiles";
import { CUISINES_METADATA } from "@/data/cuisines/index";
import { PUBLIC_CUISINE_TRADITIONS } from "@/lib/cuisines/culturalCoherence";
import { getIngredientCatalog } from "@/lib/ingredients/ingredientCatalog";
import {
  auditPublicRasters,
  evaluateTechReasons,
  inspectPublicRaster,
  isExternalUrl,
  listR2Objects,
  normalizeAssetRelPath,
  pickClassification,
  scanStaticCodeImageRefs,
  type AssetClassification,
  type AuditedAsset,
} from "./lib/visualAssetAuditHelpers";
import {
  auditRecipes,
  auditSaucesAndLabs,
  CUISINE_VISUAL_FLAGS,
  STEP_7_KEYS,
} from "./lib/visualAssetDomainAudits";

const METHOD_VISUAL_FLAG = "neon_sci_fi_schematic_garbled_text_or_units";

function resolveMethodCategory(key: string): string {
  if (key in dryCookingMethods) return "dry";
  if (key in wetCookingMethods) return "wet";
  if (key in molecularCookingMethods) return "molecular";
  if (key in traditionalCookingMethods) return "traditional";
  if (key in transformationMethods) return "transformation";
  if (key in rawCookingMethods) return "raw";
  return "unknown";
}

function summarizeCounts(items: readonly AuditedAsset[]): Record<AssetClassification, number> {
  const counts: Record<AssetClassification, number> = {
    MISSING: 0,
    EXTERNAL_HOTLINK: 0,
    DUPLICATE_FALLBACK: 0,
    WEAK_TECH: 0,
    WEAK_VISUAL: 0,
    OK: 0,
  };
  for (const item of items) counts[item.classification] += 1;
  return counts;
}

function isOverhauledWebp(tech: Awaited<ReturnType<typeof inspectPublicRaster>> | undefined): boolean {
  return Boolean(
    tech && tech.exists && tech.format === "webp" && tech.width === 960 && tech.height === 720,
  );
}

async function auditCookingMethods(publicRoot: string): Promise<AuditedAsset[]> {
  const methodEntries = Object.entries(allCookingMethods);
  const profileRefCounts = new Map<string, number>();
  for (const [k] of methodEntries) {
    const ref = ALCHEMICAL_METHOD_PROFILES[k]?.image ?? null;
    if (ref) profileRefCounts.set(ref, (profileRefCounts.get(ref) ?? 0) + 1);
  }
  const results: AuditedAsset[] = [];
  for (const [k, method] of methodEntries) {
    const profileImg = ALCHEMICAL_METHOD_PROFILES[k]?.image ?? null;
    const isDup = profileImg !== null && (profileRefCounts.get(profileImg) ?? 0) > 1;
    const tech = profileImg ? await inspectPublicRaster(publicRoot, profileImg) : undefined;
    const techReasons = tech && profileImg ? evaluateTechReasons(tech, profileImg) : [];
    const visualFlag = isOverhauledWebp(tech) ? null : METHOD_VISUAL_FLAG;
    const { classification, reasons } = pickClassification(
      profileImg,
      isDup,
      techReasons,
      visualFlag,
    );
    results.push({
      id: k,
      label: method?.name ?? k,
      domain: "cooking_methods",
      ref: profileImg,
      classification,
      reasons,
      ...(tech ? { tech } : {}),
      extra: { category: resolveMethodCategory(k), hasMethodDataImage: isOverhauledWebp(tech) },
    });
  }
  return results;
}

async function auditCuisines(publicRoot: string): Promise<AuditedAsset[]> {
  const keys = [...PUBLIC_CUISINE_TRADITIONS.map((t) => t.name), "HSCA"];
  const metaKey = (name: string): string => name.replace(/\s+/g, "");
  const refCounts = new Map<string, number>();
  for (const k of keys) {
    const ref = CUISINES_METADATA[metaKey(k)]?.imageUrl ?? null;
    if (ref) refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
  }
  const results: AuditedAsset[] = [];
  for (const k of keys) {
    const mk = metaKey(k);
    const ref = CUISINES_METADATA[mk]?.imageUrl ?? null;
    const isDup = ref !== null && (refCounts.get(ref) ?? 0) > 1;
    const tech = ref ? await inspectPublicRaster(publicRoot, ref) : undefined;
    const techReasons = tech && ref ? evaluateTechReasons(tech, ref) : [];
    const visualFlag = isOverhauledWebp(tech) ? null : (CUISINE_VISUAL_FLAGS[mk] ?? null);
    const { classification, reasons } = pickClassification(
      ref,
      isDup,
      techReasons,
      visualFlag,
    );
    results.push({
      id: k,
      label: k,
      domain: "cuisines",
      ref,
      classification,
      reasons,
      ...(tech ? { tech } : {}),
      extra: { isPublicTradition: k !== "HSCA" },
    });
  }
  return results;
}

function readRecipeIndexCounts(repoRoot: string): Record<string, number> {
  const raw = readFileSync(
    path.join(repoRoot, "src/data/generated/ingredientRecipeIndex.summary.json"),
    "utf8",
  );
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (typeof v === "number") out[k] = v;
  }
  return out;
}

const STEP_7_SET: ReadonlySet<string> = new Set<string>(STEP_7_KEYS);
const INTENTIONAL_INGREDIENT_ALIAS_KEYS: ReadonlySet<string> = new Set<string>([
  "flaxseed",
  "flax_seeds",
]);

async function auditIngredients(
  repoRoot: string,
  publicRoot: string,
  r2Sizes: ReadonlyMap<string, number>,
  r2Reachable: boolean,
): Promise<AuditedAsset[]> {
  const catalog = getIngredientCatalog();
  const countsMap = readRecipeIndexCounts(repoRoot);
  const refFreq = new Map<string, number>();
  for (const e of catalog.entries) {
    if (e.imageUrl) refFreq.set(e.imageUrl, (refFreq.get(e.imageUrl) ?? 0) + 1);
  }
  const out: AuditedAsset[] = [];
  for (const e of catalog.entries) {
    const ref = e.imageUrl;
    const isIntentionalAlias = INTENTIONAL_INGREDIENT_ALIAS_KEYS.has(e.key);
    const isDup = ref !== null && (refFreq.get(ref) ?? 0) > 1 && !isIntentionalAlias;
    let techReasons: string[] = [];
    if (ref && !isExternalUrl(ref)) {
      if (ref.startsWith("/api/assets/")) {
        const key = normalizeAssetRelPath(ref);
        if (r2Reachable) {
          const size = r2Sizes.get(key);
          if (size === undefined) techReasons = ["missing_in_r2_bucket"];
          else if (size < 10_240) techReasons = [`r2_small_stub_${size}B`];
          else if (key.endsWith(".png") && size > 400_000) {
            techReasons = [`r2_oversized_png_${Math.round(size / 1024)}KB`];
          }
        }
      } else {
        const tech = await inspectPublicRaster(publicRoot, ref);
        techReasons = evaluateTechReasons(tech, ref);
      }
    }
    const { classification, reasons } = pickClassification(ref, isDup, techReasons, null);
    out.push({
      id: e.key,
      label: e.name,
      domain: "ingredients",
      ref,
      classification,
      reasons,
      extra: {
        slug: e.slug,
        recipeCount: countsMap[e.key] ?? countsMap[e.slug] ?? 0,
        isStep7: STEP_7_SET.has(e.key),
        intentionalAlias: isIntentionalAlias,
      },
    });
  }
  return out;
}

async function main(): Promise<void> {
  const repoRoot = process.cwd();
  const publicRoot = path.join(repoRoot, "public");
  const outArg = process.argv.find((a) => a.startsWith("--out="))?.slice("--out=".length);

  const r2 = await listR2Objects();
  const methods = await auditCookingMethods(publicRoot);
  const cuisines = await auditCuisines(publicRoot);
  const ingredients = await auditIngredients(repoRoot, publicRoot, r2.sizesByKey, r2.reachable);
  const recipes = await auditRecipes(publicRoot, r2.sizesByKey, r2.reachable);
  const labs = auditSaucesAndLabs(repoRoot);
  const publicRasters = await auditPublicRasters(publicRoot);
  const codeRefs = scanStaticCodeImageRefs(repoRoot);

  const step7 = ingredients.filter((i) => i.extra?.isStep7 === true);
  const topMissingIngredients = [...ingredients]
    .filter((i) => i.classification !== "OK")
    .sort((a, b) => Number(b.extra?.recipeCount ?? 0) - Number(a.extra?.recipeCount ?? 0))
    .slice(0, 25);

  const report = {
    generatedAt: new Date().toISOString(),
    r2: { configured: r2.configured, reachable: r2.reachable, objectCount: r2.objectCount, error: r2.error ?? null },
    summary: {
      cooking_methods: { total: methods.length, ...summarizeCounts(methods) },
      cuisines_all: { total: cuisines.length, ...summarizeCounts(cuisines) },
      cuisines_public: {
        total: cuisines.filter((c) => c.extra?.isPublicTradition).length,
        ...summarizeCounts(cuisines.filter((c) => c.extra?.isPublicTradition)),
      },
      ingredients: { total: ingredients.length, ...summarizeCounts(ingredients) },
      recipes_public: { total: recipes.publicRecipes.length, ...summarizeCounts(recipes.publicRecipes) },
      recipes_catalog_all: { total: recipes.allRecipesTotal, withImage: recipes.allRecipesWithImage },
      sauces_and_labs: {
        ...labs,
        sauceLabUiMode: "svg_rheology_and_icon_only_zero_rasters",
        bakingLabUiMode: "svg_thermal_curves_and_icon_only_zero_rasters",
        butcherMode: "custom_inline_svg_diagrams_zero_rasters",
      },
      public_rasters: { total: publicRasters.length, ...summarizeCounts(publicRasters) },
      static_code_refs: {
        total: codeRefs.length,
        externalUrls: codeRefs.filter((r) => r.kind === "external_url").length,
        missingLocalPaths: codeRefs.filter((r) => r.missingOnDisk).length,
      },
    },
    step7Ingredients: step7,
    topMissingIngredients,
    cookingMethods: methods,
    cuisines,
    publicRasters,
    codeRefBrokenOrExternal: codeRefs.filter((r) => r.missingOnDisk || r.kind === "external_url"),
  };

  if (outArg) {
    const dir = path.dirname(outArg);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(outArg, JSON.stringify(report, null, 2));
  }
  console.log(JSON.stringify(report.summary, null, 2));
  console.log("R2:", report.r2);
  console.log("Broken/external code refs:", report.codeRefBrokenOrExternal);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
