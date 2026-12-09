import { readFileSync } from "node:fs";
import path from "node:path";
import { getServerRecipes } from "@/actions/recipes";
import { getCuisineCatalogSnapshot } from "@/lib/cuisines/cuisineCatalogSnapshot";
import {
  evaluateTechReasons,
  inspectPublicRaster,
  isExternalUrl,
  normalizeAssetRelPath,
  pickClassification,
  type AuditedAsset,
} from "./visualAssetAuditHelpers";

export const STEP_7_KEYS = [
  "hazelnuts",
  "sunflower_seeds",
  "tarragon",
  "soft_tofu",
  "tofu",
  "mung_beans",
  "soybeans",
] as const;

export const CUISINE_VISUAL_FLAGS: Record<string, string> = {
  African: "floating_ai_text_pills",
  American: "cluttered_banquet_table_blurry_diners",
  Chinese: "crowded_banquet_overhead_bright_props",
  French: "bright_daylight_window_clashes_with_dark_ui",
  Fusion: "fantasy_rpg_labelled_potion_vials",
  Greek: "blown_out_bright_daylight_table",
  Indian: "dark_chiaroscuro_ok_except_tech",
  Italian: "blurry_diners_garbled_bottle_text",
  Japanese: "bright_daylight_sunbeam_minimalist",
  Korean: "crowded_restaurant_diners_labelled_bottle",
  Mexican: "crowded_daylight_table_spread",
  MiddleEastern: "minor_background_cafe_blur",
  Russian: "bright_upper_left_daylight_window",
  Thai: "bright_daylight_props_background_diners",
  Vietnamese: "bright_daylight_wood_table",
  HSCA: "bright_daylight_near_duplicate_of_japanese",
};

export async function auditRecipes(
  publicRoot: string,
  r2Sizes: ReadonlyMap<string, number>,
  r2Reachable: boolean,
): Promise<{
  publicRecipes: AuditedAsset[];
  allRecipesTotal: number;
  allRecipesWithImage: number;
}> {
  const snapshot = await getCuisineCatalogSnapshot();
  const allRecipes = await getServerRecipes();
  const allRecipesWithImage = allRecipes.filter((r) => Boolean(r.imageUrl ?? r.image)).length;
  const rows = snapshot.cuisines.flatMap((c) => c.recipes);
  const refFreq = new Map<string, number>();
  for (const r of rows) {
    if (r.imageUrl) refFreq.set(r.imageUrl, (refFreq.get(r.imageUrl) ?? 0) + 1);
  }
  const publicRecipes: AuditedAsset[] = [];
  for (const r of rows) {
    const ref = r.imageUrl ?? null;
    const isDup = ref !== null && (refFreq.get(ref) ?? 0) > 1;
    let techReasons: string[] = [];
    if (ref && !isExternalUrl(ref)) {
      if (ref.startsWith("/api/assets/")) {
        const key = normalizeAssetRelPath(ref);
        if (r2Reachable) {
          const size = r2Sizes.get(key);
          if (size === undefined) techReasons = ["missing_in_r2_bucket"];
          else if (size < 10_240) techReasons = [`r2_small_stub_${size}B`];
        }
      } else {
        const tech = await inspectPublicRaster(publicRoot, ref);
        techReasons = evaluateTechReasons(tech, ref);
      }
    }
    const { classification, reasons } = pickClassification(ref, isDup, techReasons, null);
    publicRecipes.push({
      id: r.id,
      label: r.name,
      domain: "recipes_public",
      ref,
      classification,
      reasons,
      extra: { cuisine: r.cuisine },
    });
  }
  return { publicRecipes, allRecipesTotal: allRecipes.length, allRecipesWithImage };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function auditSaucesAndLabs(repoRoot: string): {
  sauceCount: number;
  saucesWithImage: number;
  bakingServedCount: number;
  bakingSourceCount: number;
  bakingWithImage: number;
} {
  const sauceParsed: unknown = JSON.parse(
    readFileSync(path.join(repoRoot, "public/data/sauce-catalogue.json"), "utf8"),
  );
  const bakingParsed: unknown = JSON.parse(
    readFileSync(path.join(repoRoot, "public/data/baking-recipe-catalogue.json"), "utf8"),
  );
  const sauceRaw = isRecord(sauceParsed) ? sauceParsed : {};
  const bakingRaw = isRecord(bakingParsed) ? bakingParsed : {};
  const toValues = (v: unknown): unknown[] =>
    Array.isArray(v) ? v : isRecord(v) ? Object.values(v) : [];
  let saucesWithImage = 0;
  const cuisinesObj = isRecord(sauceRaw.cuisines) ? sauceRaw.cuisines : {};
  for (const c of Object.values(cuisinesObj)) {
    if (!isRecord(c)) continue;
    for (const s of [...toValues(c.motherSauces), ...toValues(c.traditionalSauces)]) {
      if (isRecord(s) && ("image" in s || "imageUrl" in s || "image_url" in s)) {
        saucesWithImage += 1;
      }
    }
  }
  const bakingSources = Array.isArray(bakingRaw.sources) ? bakingRaw.sources : [];
  const bakingWithImage = bakingSources.filter(
    (s) => isRecord(s) && Boolean(s.imageUrl ?? s.image_url ?? s.image),
  ).length;
  return {
    sauceCount: typeof sauceRaw.sauceCount === "number" ? sauceRaw.sauceCount : 0,
    saucesWithImage,
    bakingServedCount: typeof bakingRaw.servedRecipes === "number" ? bakingRaw.servedRecipes : 0,
    bakingSourceCount: bakingSources.length,
    bakingWithImage,
  };
}
