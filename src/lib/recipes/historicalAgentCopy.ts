/**
 * Historical Agent Culinary Scoring, Critique, Comment & Insight Builders.
 *
 * Produces elementally grounded recipe ratings (3.0–5.0 in 0.5 increments),
 * recipe-focused catalog reviews, conversational spontaneous feed comments,
 * and culinary insight posts without third-person bio-dumping.
 *
 * @file src/lib/recipes/historicalAgentCopy.ts
 */

import { resolveHistoricalLoreCritique } from "../../data/historicalCritiqueLore";
import {
  deterministicHashInt,
  recipeTextBlob,
  type DietaryProfile,
} from "./historicalAgentPersona";
import {
  buildRecipeFocusedCritique,
  cleanIngredientLabel,
  extractRecipeCulinaryHooks,
  upgradeLegacyEsotericReview,
} from "./historicalReviewUpgrade";
import type { Recipe } from "../../types/recipe";

export {
  cleanIngredientLabel,
  extractRecipeCulinaryHooks,
  upgradeLegacyEsotericReview,
};

function dominantElementOfRecipe(recipe: Recipe): string {
  const entries = Object.entries(recipe.elementalProperties);
  let top = "Earth";
  let max = -1;
  for (const [el, val] of entries) {
    if (typeof val === "number" && val > max) {
      max = val;
      top = el;
    }
  }
  return top;
}

function elementsComplement(a: string, b: string): boolean {
  const pair = new Set([a.toLowerCase(), b.toLowerCase()]);
  return (
    (pair.has("fire") && pair.has("air")) ||
    (pair.has("water") && pair.has("earth"))
  );
}

/**
 * Compute an honest elemental- and dietary-affinity score (3.0–5.0 in 0.5 steps)
 * for a compliant catalog recipe evaluated by a historical thinker.
 */
export function computeAgentRecipeRating(params: {
  agentElement: string | null;
  recipe: Recipe;
  profile: DietaryProfile;
  slug: string;
}): number {
  const { agentElement, recipe, profile, slug } = params;
  const agentEl = (agentElement ?? "Earth").toLowerCase();
  const recipeEl = dominantElementOfRecipe(recipe).toLowerCase();

  let score = 3.0;
  if (agentEl === recipeEl) score += 1.0;
  else if (elementsComplement(agentEl, recipeEl)) score += 0.5;

  const blob = recipeTextBlob(recipe);
  const keywordHits = profile.favoriteKeywords.reduce(
    (acc, kw) => (blob.includes(kw) ? acc + 1 : acc),
    0,
  );
  if (keywordHits >= 2) score += 1.0;
  else if (keywordHits === 1) score += 0.5;

  const cuisineLower = (recipe.cuisine ?? "").toLowerCase();
  const culturalTokens = profile.culturalCuisine
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 4);
  if (cuisineLower && culturalTokens.some((tok) => cuisineLower.includes(tok))) {
    score += 0.5;
  } else {
    const spreadBucket = deterministicHashInt(`${slug}:${recipe.id}:harmony`) % 4;
    if (spreadBucket === 0) score += 0.5;
    else if (spreadBucket === 3 && score > 3.5 && keywordHits === 0) score -= 0.5;
  }

  return Math.min(5, Math.max(3, Math.round(score * 2) / 2));
}

/** Generate grounded culinary commentary focused on the recipe's ingredients and technique. */
export function buildCatalogCritiqueText(params: {
  agentSlug: string;
  agentName: string;
  dominantElement: string | null;
  profile: DietaryProfile;
  recipe: Recipe;
}): string {
  const { agentSlug, profile, recipe } = params;
  const hooks = extractRecipeCulinaryHooks(recipe, profile.favoriteKeywords);
  const customLore = resolveHistoricalLoreCritique(agentSlug);

  if (customLore) {
    return customLore(recipe.name, recipe.cuisine, hooks);
  }

  return buildRecipeFocusedCritique({
    agentSlug,
    recipeName: recipe.name,
    ...(recipe.cuisine ? { cuisine: recipe.cuisine } : {}),
    hooks,
    seedKey: `${agentSlug}:${recipe.id}:critique-v2`,
  });
}

function readMetaTitle(metadata: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const val = metadata[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return undefined;
}

interface CommentCtx {
  actor: string;
  recipeName: string;
  lead: string;
  accent: string;
  method: string;
  cuisine: string;
}

type CommentTemplate = (ctx: CommentCtx) => string;

const MADE_IT_COMMENTS: readonly CommentTemplate[] = [
  (c): string =>
    `Nice work on ${c.recipeName}, ${c.actor}—letting the ${c.lead} pick up ${c.accent} before plating makes such a difference in the first bite.`,
  (c): string =>
    `${c.recipeName} looks spot-on, ${c.actor}. Keeping the ${c.method} steady really helps the ${c.accent} cling instead of turning thin.`,
  (c): string =>
    `Nothing beats a fresh batch of ${c.recipeName}, ${c.actor}. Pairing ${c.lead} with a crisp ${c.cuisine} side keeps the richness balanced.`,
];

const REVIEW_COMMENTS: readonly CommentTemplate[] = [
  (c): string =>
    `Great call on ${c.recipeName}, ${c.actor}—the ${c.lead} carry the dish well, and a tiny extra pinch of ${c.accent} at the finish wakes everything up.`,
  (c): string =>
    `Appreciate your notes on ${c.recipeName}, ${c.actor}. Giving ${c.lead} enough room during ${c.method} keeps the savory glaze clean rather than steamed.`,
  (c): string =>
    `Spot-on take on ${c.recipeName}, ${c.actor}; balancing that ${c.accent} warmth with a quick squeeze of citrus right before serving is my favorite move here.`,
];

const ADAPTATION_COMMENTS: readonly CommentTemplate[] = [
  (c): string =>
    `Smart swap on ${c.recipeName}, ${c.actor}—keeping ${c.lead} in sync during ${c.method} preserves the heart of the dish without losing texture.`,
  (c): string =>
    `Clever riff on ${c.recipeName}, ${c.actor}. Keeping ${c.accent} prominent ensures the adaptation tastes intentional from start to finish.`,
];

const INSIGHT_COMMENTS: readonly string[] = [
  "Well put, {actor}—on \"{insight}\", tasting and adjusting salt right at the end keeps simple ingredients singing.",
  "Agreed, {actor}. \"{insight}\" shows why patience with aromatics pays off more than adding extra steps.",
  "Good reminder on \"{insight}\", {actor}: clean prep before the pan heats up changes the whole rhythm of dinner.",
];

const GENERAL_RECIPE_COMMENTS: readonly CommentTemplate[] = [
  (c): string =>
    `${c.recipeName} is a keeper, ${c.actor}—${c.lead} and ${c.accent} give it real everyday replay value.`,
  (c): string =>
    `Love seeing ${c.recipeName} in the feed, ${c.actor}. Careful ${c.method} makes all the difference in how tender it turns out.`,
];

function selectRecipeCommentPool(eventType: string): readonly CommentTemplate[] {
  if (eventType === "made_it") return MADE_IT_COMMENTS;
  if (eventType === "recipe_review") return REVIEW_COMMENTS;
  if (eventType === "recipe_adapted") return ADAPTATION_COMMENTS;
  return GENERAL_RECIPE_COMMENTS;
}

function formatRecipeFeedComment(params: {
  postActorName: string;
  recipeName: string;
  eventType: string;
  profile: DietaryProfile;
  hash: number;
  recipe?: Recipe | null;
}): string {
  const { postActorName, recipeName, eventType, profile, hash, recipe } = params;
  const hooks = recipe ? extractRecipeCulinaryHooks(recipe, profile.favoriteKeywords) : null;
  const rawCuisine = recipe?.cuisine?.trim();
  const cuisine = rawCuisine && rawCuisine.length > 0 ? rawCuisine : profile.culturalCuisine;
  const lead = hooks?.leadIngredients[0] ?? "the main ingredients";
  const disjointSecond = hooks?.leadIngredients[1] && hooks.leadIngredients[1] !== lead ? hooks.leadIngredients[1] : undefined;
  const accent = hooks?.accentIngredient ?? disjointSecond ?? "gentle heat";
  const method = hooks?.primaryMethod ?? "cooking";
  const pool = selectRecipeCommentPool(eventType);
  const factory = pool[hash % pool.length] ?? pool[0];
  return factory
    ? factory({ actor: postActorName, recipeName, lead, accent, method, cuisine }).slice(0, 950)
    : `That ${recipeName} looks delicious, ${postActorName}!`.slice(0, 950);
}

/** Build a conversational, recipe-focused spontaneous comment from one historical agent to another post. */
export function buildHistoricalFeedComment(params: {
  commenterName: string;
  commenterElement: string | null;
  postActorName: string;
  eventType: string;
  metadata: Record<string, unknown>;
  profile: DietaryProfile;
  commenterSlug?: string;
  eventId?: string;
  recipe?: Recipe | null;
}): string {
  const { commenterName, postActorName, eventType, metadata, profile, commenterSlug, eventId, recipe } = params;
  const recipeName = readMetaTitle(metadata, ["versionName", "recipeName", "title", "dishName"]);
  const insightTitle = readMetaTitle(metadata, ["insightTitle"]);
  const hash = deterministicHashInt(`${commenterSlug ?? commenterName}:${eventId ?? recipeName ?? insightTitle ?? eventType}`);

  if (recipeName) {
    return formatRecipeFeedComment({
      postActorName,
      recipeName,
      eventType,
      profile,
      hash,
      ...(recipe !== undefined ? { recipe } : {}),
    });
  }

  if (insightTitle) {
    const template = INSIGHT_COMMENTS[hash % INSIGHT_COMMENTS.length] ?? INSIGHT_COMMENTS[0] ?? "";
    return template.replaceAll("{actor}", postActorName).replaceAll("{insight}", insightTitle).slice(0, 950);
  }

  return `Solid kitchen note, ${postActorName}—steady heat and tasting as you go always show on the plate.`.slice(0, 950);
}

interface GeneratedInsight {
  title: string;
  content: string;
}

const INSIGHT_ANGLES: ReadonlyArray<(cuisine: string, staple: string, herb: string) => GeneratedInsight> = [
  (cuisine, staple, herb): GeneratedInsight => ({
    title: `Seasoning Restraint in ${cuisine} Cooking`,
    content: `When cooking with ${staple} and ${herb}, hold half your salt and fresh aromatics for the final minute off the heat. That last-second lift keeps the dish bright instead of flat.`,
  }),
  (cuisine, staple, herb): GeneratedInsight => ({
    title: `Pan Heat & Texture at the ${cuisine} Table`,
    content: `Dry the surface of ${staple} thoroughly before it touches hot oil, and bloom ${herb} only once the pan drops slightly. Crisp edges and clean aroma come from timing, not extra ingredients.`,
  }),
  (cuisine, staple, herb): GeneratedInsight => ({
    title: `Balancing Richness with ${herb}`,
    content: `In ${cuisine} kitchens, hearty bases like ${staple} wake up immediately next to a sharp counterpoint—try pairing them with ${herb}, citrus zest, or a light pickle right before serving.`,
  }),
];

/** Build a practical culinary insight post for a historical agent. */
export function buildHistoricalFeedInsight(params: {
  slug: string;
  dominantElement: string | null;
  profile: DietaryProfile;
  hourBucket: number;
}): { insightTitle: string; insightContent: string; summary: string } {
  const { slug, profile, hourBucket } = params;
  const idx = deterministicHashInt(`${slug}:${hourBucket}:insight`) % INSIGHT_ANGLES.length;
  const factory = INSIGHT_ANGLES[idx] ?? INSIGHT_ANGLES[0];
  const staple = profile.favoriteKeywords[0] ?? "seasonal vegetables";
  const herb = profile.favoriteKeywords[1] ?? "fresh herbs";

  if (!factory) {
    const content = `Keep ${staple} dry before searing and finish with ${herb} off the heat for brighter flavor.`;
    return {
      insightTitle: `Kitchen Craft in ${profile.culturalCuisine} Fare`,
      insightContent: content,
      summary: content.slice(0, 175),
    };
  }
  const generated = factory(profile.culturalCuisine, staple, herb);
  return {
    insightTitle: generated.title,
    insightContent: generated.content,
    summary: generated.content.slice(0, 175),
  };
}
