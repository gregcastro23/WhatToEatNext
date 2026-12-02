/**
 * Recipe Builder Complementary Suggestion Scoring
 *
 * Imports lightweight category taxonomy directly (`ingredientTaxonomy`) so the
 * `/recipe-builder` bundle never pulls heavy kinetic/alchemical scoring modules.
 */

import type { SelectedIngredient } from "@/contexts/RecipeBuilderContext";
import {
  formatIngredientDisplayName,
  isBoilerplateCoverageIngredient,
} from "@/lib/ingredients/coverageQuality";
import {
  findCategoryDefinition,
  ingredientFamilySignature,
} from "@/lib/ingredients/ingredientTaxonomy";
import type { EnhancedIngredient } from "@/utils/foodRecommender";

const ROLE_SETS: ReadonlyArray<{ role: PairingRole; categories: ReadonlySet<string> }> = [
  { role: "protein", categories: new Set(["protein", "proteins", "meats", "meat", "poultry", "seafood", "eggs", "plant-based proteins", "legumes"]) },
  { role: "vegetable", categories: new Set(["vegetable", "vegetables"]) },
  { role: "aromatic", categories: new Set(["spice", "spices", "culinary_herb", "herb", "herbs", "seasoning", "seasonings"]) },
  { role: "grain", categories: new Set(["grain", "grains"]) },
  { role: "accent", categories: new Set(["oil", "oils", "vinegar", "vinegars", "dairy", "nut_seed"]) },
];

const ELEMENT_COMPLEMENTS: Readonly<Record<string, readonly string[]>> = {
  Fire: ["Water", "Earth"],
  Water: ["Fire", "Air"],
  Earth: ["Air", "Water"],
  Air: ["Earth", "Fire"],
};

export const PLANET_ELEMENTS: Readonly<Record<string, string>> = {
  Sun: "Fire",
  Moon: "Water",
  Mercury: "Air",
  Venus: "Earth",
  Mars: "Fire",
  Jupiter: "Air",
  Saturn: "Earth",
};

export interface SuggestionItem {
  ingredient: EnhancedIngredient;
  displayName: string;
  reason: string;
  score: number;
}

type PairingRole = "protein" | "vegetable" | "aromatic" | "grain" | "accent" | "other";

interface SelectionContext {
  selectedNames: Set<string>;
  selectedFamilies: Set<string>;
  directPairingTargets: Set<string>;
  neededRoles: Set<PairingRole>;
  dominantEl: "Fire" | "Water" | "Earth" | "Air";
  complementElements: readonly string[];
}

/** Return the dominant element key and its weight from an elemental map. */
export function getDominantElement(
  props: Record<string, number> | undefined,
): { element: "Fire" | "Water" | "Earth" | "Air"; value: number } {
  if (!props) return { element: "Earth", value: 0.25 };
  let maxEl: "Fire" | "Water" | "Earth" | "Air" = "Earth";
  let maxVal = 0;
  for (const el of ["Fire", "Water", "Earth", "Air"] as const) {
    const val = props[el];
    if (typeof val === "number" && val > maxVal) {
      maxVal = val;
      maxEl = el;
    }
  }
  return { element: maxEl, value: maxVal };
}

function getCategoryRole(category: string | undefined): PairingRole {
  if (!category) return "other";
  const lower = category.toLowerCase();
  return ROLE_SETS.find((entry) => entry.categories.has(lower))?.role ?? "other";
}

function pushStringItems(out: string[], list: unknown): void {
  if (!Array.isArray(list)) return;
  for (const item of list) {
    if (typeof item === "string") out.push(item.toLowerCase());
  }
}

function extractPairingTerms(ing: Record<string, unknown>): string[] {
  const out: string[] = [];
  const pr = ing.pairingRecommendations;
  if (Array.isArray(pr)) {
    pushStringItems(out, pr);
  } else if (pr && typeof pr === "object") {
    pushStringItems(out, "complementary" in pr ? pr.complementary : undefined);
    pushStringItems(out, "contrasting" in pr ? pr.contrasting : undefined);
  }
  pushStringItems(out, ing.affinities);
  return out;
}

function buildSelectionContext(
  selectedIngredients: readonly SelectedIngredient[],
  byLowerName: ReadonlyMap<string, EnhancedIngredient>,
): SelectionContext {
  const selectedNames = new Set(selectedIngredients.map((i) => i.name.toLowerCase().replace(/_/g, " ")));
  const selectedFamilies = new Set(selectedIngredients.map((i) => ingredientFamilySignature(i.name)));
  const directPairingTargets = new Set<string>();
  const selectedRoles = new Set<PairingRole>();
  const sums: Record<string, number> = { Fire: 0, Water: 0, Earth: 0, Air: 0 };

  for (const sel of selectedIngredients) {
    selectedRoles.add(getCategoryRole(sel.category));
    for (const [el, val] of Object.entries(sel.elementalProperties ?? {})) {
      if (typeof val === "number") sums[el] = (sums[el] ?? 0) + val;
    }
    const card = byLowerName.get(sel.name.toLowerCase().replace(/_/g, " "));
    if (card) extractPairingTerms(card).forEach((t) => directPairingTargets.add(t));
  }

  const totalEl = (sums.Fire ?? 0) + (sums.Water ?? 0) + (sums.Earth ?? 0) + (sums.Air ?? 0) || 1;
  const avgEl = {
    Fire: (sums.Fire ?? 0) / totalEl,
    Water: (sums.Water ?? 0) / totalEl,
    Earth: (sums.Earth ?? 0) / totalEl,
    Air: (sums.Air ?? 0) / totalEl,
  };
  const { element: dominantEl } = getDominantElement(avgEl);
  const neededRoles = new Set<PairingRole>(["accent"]);
  for (const r of ["protein", "vegetable", "aromatic", "grain"] as const) {
    if (!selectedRoles.has(r)) neededRoles.add(r);
  }
  if (neededRoles.size <= 1) {
    neededRoles.add("vegetable");
    neededRoles.add("aromatic");
    neededRoles.add("protein");
  }
  return {
    selectedNames,
    selectedFamilies,
    directPairingTargets,
    neededRoles,
    dominantEl,
    complementElements: ELEMENT_COMPLEMENTS[dominantEl] ?? ["Earth", "Water"],
  };
}

function defaultRoleReason(role: PairingRole): string {
  if (role === "vegetable") return "Adds fresh vegetal texture";
  if (role === "aromatic") return "Builds aromatic flavor depth";
  if (role === "protein") return "Anchors savory protein structure";
  if (role === "grain") return "Provides grounding starch body";
  return "Rounds fat, acid, and finish";
}

function scoreCandidate(
  ing: EnhancedIngredient,
  ctx: SelectionContext,
): (SuggestionItem & { catId: string; family: string }) | null {
  const normName = ing.name.toLowerCase().replace(/_/g, " ");
  if (ctx.selectedNames.has(normName)) return null;
  const family = ingredientFamilySignature(ing.name);
  if (ctx.selectedFamilies.has(family)) return null;

  const role = getCategoryRole(ing.category);
  if (!ctx.neededRoles.has(role) && !ctx.directPairingTargets.has(normName)) return null;

  const ingDominant = getDominantElement(ing.elementalProperties);
  const isDirectTarget =
    ctx.directPairingTargets.has(normName) ||
    [...ctx.directPairingTargets].some((t) => t.length >= 4 && (normName === t || normName.endsWith(` ${t}`)));
  const isReverseMatch = extractPairingTerms(ing).some((t) => ctx.selectedNames.has(t));

  let score = ctx.neededRoles.has(role) ? (role === "aromatic" || role === "vegetable" ? 2.1 : 1.8) : 0;
  let reason = "";
  if (isDirectTarget || isReverseMatch) {
    score += 4.2;
    reason = `Classic culinary pairing (${findCategoryDefinition(ing.category).name})`;
  }
  if (ctx.complementElements.includes(ingDominant.element)) {
    const rawVal = ing.elementalProperties[ingDominant.element];
    score += 1.4 + (typeof rawVal === "number" ? rawVal : 0.25) * 1.2;
    if (!reason) reason = `Balances ${ctx.dominantEl} with ${ingDominant.element}`;
  } else if (ingDominant.element === ctx.dominantEl) {
    score += 0.65;
    if (!reason) reason = `Reinforces ${ctx.dominantEl} character`;
  }
  if (score <= 1.5) return null;

  return {
    ingredient: ing,
    displayName: formatIngredientDisplayName(ing.name),
    reason: reason || defaultRoleReason(role),
    score,
    catId: findCategoryDefinition(ing.category).id,
    family,
  };
}

/** Rank and diversify up to 8 complementary suggestions for the current recipe builder basket. */
export function computeSuggestions(
  selectedIngredients: readonly SelectedIngredient[],
  allIngredients: readonly EnhancedIngredient[],
): SuggestionItem[] {
  if (selectedIngredients.length === 0) return [];
  const cleanCatalog = allIngredients.filter((i) => !isBoilerplateCoverageIngredient(i));
  const byLowerName = new Map<string, EnhancedIngredient>();
  for (const ing of cleanCatalog) {
    byLowerName.set(ing.name.toLowerCase(), ing);
    byLowerName.set(ing.name.toLowerCase().replace(/_/g, " "), ing);
  }
  const ctx = buildSelectionContext(selectedIngredients, byLowerName);
  const scored = cleanCatalog
    .map((ing) => scoreCandidate(ing, ctx))
    .filter((item): item is SuggestionItem & { catId: string; family: string } => item !== null)
    .sort((a, b) => b.score - a.score || a.displayName.localeCompare(b.displayName));

  const out: SuggestionItem[] = [];
  const catCounts = new Map<string, number>();
  const usedFamilies = new Set<string>();
  for (const candidate of scored.slice(0, 80)) {
    if (out.length >= 8) break;
    const seenCat = catCounts.get(candidate.catId) ?? 0;
    if (usedFamilies.has(candidate.family) || seenCat >= 2) continue;
    usedFamilies.add(candidate.family);
    catCounts.set(candidate.catId, seenCat + 1);
    out.push({
      ingredient: candidate.ingredient,
      displayName: candidate.displayName,
      reason: candidate.reason,
      score: candidate.score,
    });
  }
  return out;
}
