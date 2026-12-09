import { getServerRecipes } from "@/actions/recipes";
import { resolveIngredientSlugMatch } from "@/data/ingredientRecipeIndex";
import { catalogRecord, getIngredientCatalog } from "@/lib/ingredients/ingredientCatalog";
import { buildIngredientKeyResolver } from "../ingredientKeys";
import { createLineAuditor } from "../lineAudit";
import { AUDIT_FLAG_ALLOWLIST, auditAllowlistGaps } from "../lineAuditAllowlist";
import {
  CLASS_HEAD_RULES,
  FALSE_COMPOUND_ALIASES,
  MEAT_CUT_RULES,
  matchClassHead,
  matchFalseCompound,
  matchMeatCut,
  stripParentheses,
} from "../lineRulings";
import { buildIndexForRecipes } from "../loader";
import { PREP_NOTE_LEADS, matchPrepNoteLead } from "../prepNotes";
import { keysForLine, splitOutsideParens, type IngredientKeyResolver } from "../recipeIngredientIndex";
import type { SearchIndex } from "../searchIndex";
import type { IngredientRecord } from "../types";

let index: SearchIndex;
let ingredients: IngredientRecord[];
let keyOf: IngredientKeyResolver;
let distinctLines: string[];

beforeAll(async () => {
  index = buildIndexForRecipes(await getServerRecipes());
  ingredients = [...index.ingredients.values()];
  keyOf = buildIngredientKeyResolver(ingredients, resolveIngredientSlugMatch);
  distinctLines = [...new Set([...index.recipes.values()].flatMap((r) => r.ingredientLines))].sort();
}, 120_000);

describe("Step 4 curated rulings over the real corpus (Rulings 5, 6, 7, 8, 15)", () => {
  it.each([
    // Ruling 5: class heads
    ["aged napa cabbage kimchi, with juice", ["kimchi"], false, []],
    ["chopped jalapeno pepper", ["jalapenos"], false, []],
    ["jalapeño peppers", ["jalapenos"], false, []],
    ["grated parmesan cheese", ["parmesan"], false, []],
    ["semolina flour", ["semolina"], false, []],
    ["fine semolina flour", ["semolina"], false, []],
    ["grape tomatoes", ["tomato"], false, []],
    ["pistachio nuts", ["pistachios"], false, []],
    ["potato starch flour", ["potato_starch"], false, []],
    ["tapioca starch flour", ["tapioca_starch"], false, []],
    ["strong espresso coffee", ["strong_espresso"], false, []],
    ["lemongrass pork", ["pork"], false, []],
    ["honey-mustard yogurt", ["yogurt"], false, []],
    ["plain whole-milk yogurt", ["yogurt"], false, []],
    ["mellow barley miso", ["miso"], false, []],
    // Ruling 6: part words (zest, peel, rind, sprigs, stick, root, pods, fat, bones, blood)
    ["lemon zest", ["lemon"], false, []],
    ["zest of 2 limes", ["lime"], false, []],
    ["lemon peel", ["lemon"], false, []],
    ["parmesan rind", ["parmesan"], false, []],
    ["thyme sprigs", ["thyme"], false, []],
    ["cinnamon stick", ["cinnamon"], false, []],
    ["ginger root", ["ginger"], false, []],
    ["star anise pods", ["star_anise"], false, []],
    ["duck fat", ["duck"], false, []],
    ["rendered duck fat", ["duck"], false, []],
    ["chicken fat", ["chicken"], false, []],
    ["pork back fat", ["pork"], false, []],
    ["beef leg bones", ["beef"], false, []],
    ["pork blood", ["pork"], false, []],
    ["congealed pork blood (huyết)", ["pork"], false, []],
    // Ruling 7: meat cuts without cards vs dedicated cut cards
    ["ribeye steak", ["beef"], false, []],
    ["ox leg and knuckle bones", ["beef"], false, []],
    ["cooked ham", ["ham"], false, []],
    ["salmon fillet", ["atlantic_salmon"], false, []],
    ["smoked salmon", ["atlantic_salmon"], false, []],
    ["bone-in lamb shoulder", ["lamb_shoulder"], false, []],
    ["lamb chops", ["lamb_chops"], false, []],
    ["beef sirloin or flank steak", ["beef", "flank_steak"], true, []],
    // Ruling 8: false-compound aliases
    ["ripe mission or brown turkey figs", ["fig"], true, []],
    ["pickled mustard greens", [], false, []],
    ["pickled mustard greens (chai poh)", [], false, []],
    ["morning glory (water spinach)", [], false, []],
    ["sui mi ya cai (preserved mustard greens)", ["sui_mi_ya_cai"], false, []],
    ["extra white bread flour for kneading", ["flour"], false, []],
    ["unbleached white bread flour", ["flour"], false, []],
    ["pomegranate molasses", ["pomegranate"], false, []],
    // Ruling 15: parentheses — outside decides, gloss only on miss, exact whole-line cards kept
    ["gochujang (korean chili paste)", ["gochujang"], false, []],
    ["paneer (indian cottage cheese)", ["paneer"], false, []],
    ["niter kibbeh (spiced clarified butter)", ["niter_kibbeh"], false, []],
    ["garaetteok (cylindrical rice cakes)", ["garaetteok"], false, []],
    ["haricots verts (green beans)", ["haricots_verts"], false, []],
    ["mam ruoc (fermented shrimp paste)", ["mam_ruoc"], false, []],
    ["sev (fried chickpea noodles)", ["sev"], false, []],
    ["slab bacon (lardons)", ["bacon"], false, []],
    ["sashimi-grade salmon (sake)", ["atlantic_salmon"], false, []],
    ["grilled salted salmon flakes (sake flakes)", ["atlantic_salmon"], false, []],
    ["besan (chickpea flour)", ["chickpeas"], false, ["chickpeas"]],
    ["jambon blanc (cooked ham)", ["ham"], false, []],
    ["asafoetida (hing)", ["asafoetida_hing"], false, []],
    ["tvorog (farmer's cheese)", ["tvorog_farmer_s_cheese"], false, []],
    ["white miso paste (shiro miso)", ["white_miso_paste_shiro_miso"], false, []],
    ["firm cooking apples (braeburn or cox)", ["apple"], false, []],
    ["short-grain rice (carolina or arborio)", ["short_grain_rice"], false, []],
    ["yellow lentils (toor dal or moong dal)", ["lentils"], false, []],
  ])("%s → %j (alt=%s, derived=%j)", (line, keys, alternative, derived) => {
    expect(keysForLine(line, keyOf)).toEqual({ keys, alternative, derived });
  });

  it("Ruling 17: every curated rule has a basis, valid catalog card, and live corpus hit", () => {
    const cardKeys = new Set(index.ingredients.keys());
    const sides = distinctLines.flatMap((line) => splitOutsideParens(line, /\s+or\s+/i));

    expect(new Set(FALSE_COMPOUND_ALIASES.map((r) => r.phrase)).size).toBe(FALSE_COMPOUND_ALIASES.length);
    for (const row of FALSE_COMPOUND_ALIASES) {
      expect(row.basis.trim().length).toBeGreaterThan(10);
      if (row.target !== null) expect(cardKeys.has(row.target)).toBe(true);
      expect(sides.some((side) => matchFalseCompound(side)?.phrase === row.phrase)).toBe(true);
    }

    const chIds = CLASS_HEAD_RULES.map((r) => `${r.modifier}::${r.head}`);
    expect(new Set(chIds).size).toBe(CLASS_HEAD_RULES.length);
    for (const row of CLASS_HEAD_RULES) {
      expect(row.basis.trim().length).toBeGreaterThan(10);
      expect(cardKeys.has(row.winner)).toBe(true);
      expect(
        sides.some((side) => {
          const hit = matchClassHead(side);
          return hit?.modifier === row.modifier && hit.head === row.head;
        }),
      ).toBe(true);
    }

    expect(new Set(MEAT_CUT_RULES.map((r) => r.cut)).size).toBe(MEAT_CUT_RULES.length);
    const isCard = (slug: string): boolean => cardKeys.has(slug);
    for (const row of MEAT_CUT_RULES) {
      expect(row.basis.trim().length).toBeGreaterThan(10);
      expect(cardKeys.has(row.target)).toBe(true);
      const hasDecidingHit = sides.some((side) => {
        const outside = stripParentheses(side);
        if (!outside || resolveIngredientSlugMatch(outside, isCard) !== null) return false;
        const resolved = keysForLine(side, keyOf);
        return matchMeatCut(side)?.cut === row.cut && resolved.keys.includes(row.target);
      });
      expect(hasDecidingHit).toBe(true);
    }
  });
});

describe("Step 3 list split + prep-note guard over the real corpus (Rulings 9–11, 17, 21)", () => {
  it.each([
    // Ruling 21 required fixtures
    ["thyme, rosemary", ["thyme", "rosemary"], false, []],
    ["garlic, minced", ["garlic"], false, []],
    ["onion, cut into rings", ["onion"], false, []],
    ["chicken, marinated in yogurt", ["chicken"], false, []],
    ["salt, fresh thyme", ["salt", "fresh_thyme"], false, []],
    ["thyme, rosemary, chopped", ["thyme", "rosemary"], false, []],
    ["mixed firm and flaky fish", ["mixed_firm_and_flaky_fish"], false, []],
    // Real corpus multi-item lists, Oxford comma, '&', '/', and/or, and Ruling 10/19 guards
    ["allspice, clove, cumin", ["allspice", "cloves", "cumin"], false, []],
    ["almonds, pecans, and sesame seeds", ["almonds", "pecans", "sesame_seeds"], false, []],
    ["cinnamon stick & star anise", ["cinnamon", "star_anise"], false, []],
    ["cilantro and diced onions", ["cilantro", "onion"], false, []],
    ["salt and freshly ground black pepper", ["salt", "black_pepper"], false, []],
    ["beef and anchovy stock", ["beef", "anchovies"], false, ["anchovies"]],
    ["tomato sauce/vinegar", ["tomato_sauce", "vinegar"], true, []],
    ["ginger/onion", ["ginger", "onion"], true, []],
    ["leftover/dry injera", ["leftover_dry_injera"], false, []],
    ["s&b curry powder", ["curry_powder"], false, []],
    ["rind of 1/2 lemon and juice", ["lemon"], false, []],
    ["juice from 1/4 cup peeled and grated ginger", ["ginger"], false, []],
    ["aged napa cabbage kimchi, with juice", ["kimchi"], false, []],
  ])("%s → %j (alt=%s, derived=%j)", (line, keys, alternative, derived) => {
    expect(keysForLine(line, keyOf)).toEqual({ keys, alternative, derived });
  });

  it("Ruling 17: PREP_NOTE_LEADS has bases, excludes 'fresh'/'dried', and corpus-scoped rows hit live lines", () => {
    const leads = PREP_NOTE_LEADS.map((entry) => entry.lead);
    expect(new Set(leads).size).toBe(PREP_NOTE_LEADS.length);
    expect(leads).not.toContain("fresh");
    expect(leads).not.toContain("dried");

    const trailingCommaSegments = distinctLines.flatMap((line) => {
      const segs = splitOutsideParens(line, /^,\s*/);
      return segs.length > 1 ? segs.slice(1) : [];
    });

    for (const entry of PREP_NOTE_LEADS) {
      expect(entry.lead).toBe(entry.lead.trim().toLowerCase());
      expect(entry.basis.trim().length).toBeGreaterThan(10);
      if (entry.scope === "corpus") {
        expect(trailingCommaSegments.some((seg) => matchPrepNoteLead(seg)?.lead === entry.lead)).toBe(true);
      }
    }
  });
});

describe("Step 6 zero-unruled-flag allowlist ratchet (Rulings 17 & 20)", () => {
  it("every allowlist row has a basis and valid card key, with zero unruled flags and zero stale rows", () => {
    const cardKeys = new Set(index.ingredients.keys());
    const allowLines = AUDIT_FLAG_ALLOWLIST.map((row) => row.line);
    expect(new Set(allowLines).size).toBe(AUDIT_FLAG_ALLOWLIST.length);
    for (const row of AUDIT_FLAG_ALLOWLIST) {
      expect(row.basis.trim().length).toBeGreaterThan(10);
      expect(row.flags.length).toBeGreaterThan(0);
      for (const key of row.keys) expect(cardKeys.has(key)).toBe(true);
    }

    const audits = distinctLines.map(createLineAuditor(ingredients, keyOf));
    const { unruled, stale } = auditAllowlistGaps(audits, AUDIT_FLAG_ALLOWLIST);
    expect(unruled).toEqual([]);
    expect(stale).toEqual([]);
  });
});

describe("Step 7 USDA FDC cards & synonym coverage over the real corpus (Ruling 23)", () => {
  it.each([
    // 7 new USDA FoodData Central cards
    ["hazelnuts", ["hazelnuts"], false, []],
    ["roasted hazelnuts", ["hazelnuts"], false, []],
    ["hazelnut butter", ["hazelnuts"], false, ["hazelnuts"]],
    ["sunflower seeds", ["sunflower_seeds"], false, []],
    ["toasted and ground sunflower seeds", ["sunflower_seeds"], false, []],
    ["chopped tarragon", ["tarragon"], false, []],
    ["fresh tarragon", ["tarragon"], false, []],
    ["soft tofu", ["soft_tofu"], false, []],
    ["Extra-soft tofu (Sundubu)", ["soft_tofu"], false, []],
    ["tofu", ["tofu"], false, []],
    ["block tofu", ["tofu"], false, []],
    ["peeled, split mung beans", ["mung_beans"], false, []],
    ["Mung bean paste", ["mung_beans"], false, ["mung_beans"]],
    ["dried yellow soybeans", ["soybeans"], false, []],
    ["Yellow soybean paste (huangdoujiang)", ["soybeans"], false, ["soybeans"]],
    // Bucket 1 aliases to existing cards
    ["frisée", ["endive"], false, []],
    ["white beans", ["white_haricot_beans"], false, []],
    // Bucket 2 existing-card synonym & spelling gaps
    ["shoyu", ["soy_sauce"], false, []],
    ["dry yeast", ["active_dry_yeast"], false, []],
    ["currants", ["dried_currants"], false, []],
    ["arrowroot", ["arrowroot_powder"], false, []],
    ["Parmigiano-Reggiano", ["parmesan"], false, []],
    ["large egg", ["chicken_egg"], false, []],
    ["whole egg", ["chicken_egg"], false, []],
    ["bird eye chilies", ["bird_s_eye_chilies"], false, []],
    ["agave", ["agave_nectar"], false, []],
    ["garni", ["bouquet_garni"], false, []],
    ["Ancho chilies", ["ancho_chiles"], false, []],
    ["Guajillo chilies", ["guajillo_chiles"], false, []],
    ["Pasilla chilies", ["pasilla_chiles"], false, []],
    ["soba noodles", ["dried_soba_noodles"], false, []],
    ["peppercorns", ["black_peppercorns"], false, []],
    ["szechwan peppercorns", ["sichuan_peppercorns"], false, []],
    ["sheet nori", ["nori_seaweed"], false, []],
    ["whole wheat bread crumbs", ["breadcrumbs"], false, []],
    // Ruling 23 & Bucket 3 intentional exclusions remain unresolved
    ["galangal", [], false, []],
    ["pickled mustard greens", [], false, []],
    ["white fish", [], false, []],
    ["bamboo skewers", [], false, []],
    ["no-taste oil", [], false, []],
  ])("%s → %j (alt=%s, derived=%j)", (line, keys, alternative, derived) => {
    expect(keysForLine(line, keyOf)).toEqual({ keys, alternative, derived });
  });

  it("every Step 7 card carries cited USDA FDC proximate composition", () => {
    const catalog = getIngredientCatalog();
    for (const [slug, fdcId] of [
      ["hazelnuts", 170581],
      ["sunflower-seeds", 170562],
      ["tarragon", 170937],
      ["soft-tofu", 172449],
      ["tofu", 172476],
      ["mung-beans", 174257],
      ["soybeans", 174271],
    ] as const) {
      const entry = catalog.bySlug.get(slug);
      if (!entry) throw new Error(`missing Step 7 catalog entry: ${slug}`);
      const record = catalogRecord(entry);
      const profile = record.nutritionalProfile;
      const composition =
        typeof profile === "object" && profile !== null
          ? Reflect.get(profile, "composition")
          : undefined;
      expect(composition).toMatchObject({ basis: "usda-fdc", fdcId });
    }
  });
});
