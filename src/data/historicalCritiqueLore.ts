import {
  formatCuisineLabel,
  normalizeHistoricalAgentSlug,
  type CritiqueCulinaryHooks,
  type CritiqueDishKind,
} from "@/lib/recipes/historicalReviewUpgrade";

export type { CritiqueCulinaryHooks };

type LoreCritiqueFn = (recipeName: string, cuisine?: string, hooks?: CritiqueCulinaryHooks) => string;

function formatHookIngredients(hooks?: CritiqueCulinaryHooks): string {
  const items = hooks?.leadIngredients ?? [];
  if (items.length === 0) return "the core ingredients";
  if (items.length === 1) return items[0] ?? "the core ingredients";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items[0]}, ${items[1]}, and ${items[2]}`;
}

function accentClause(hooks: CritiqueCulinaryHooks | undefined, withAccent: (accent: string) => string, fallback: string): string {
  const accent = hooks?.accentIngredient;
  return accent ? withAccent(accent) : fallback;
}

function dishKindOf(hooks?: CritiqueCulinaryHooks): CritiqueDishKind {
  return hooks?.dishKind ?? "savory";
}

/** Curated historical-style reflection text; never a live provider response. */
export const HISTORICAL_LORE_CRITIQUES: Record<string, LoreCritiqueFn> = {
  "leonardo-da-vinci": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const kind = dishKindOf(hooks);
    const finish =
      kind === "sweet" || kind === "sauce"
        ? accentClause(hooks, (a) => `Letting ${a} round out the finish keeps the flavors clean and balanced.`, "Gentle heat lets the texture set cleanly without turning heavy.")
        : accentClause(hooks, (a) => `Let ${a} finish the plate lightly so the flavors stay bright and lively.`, "Keeping the finish light leaves every aroma bright and lively.");
    return `The body should never be a tomb for other living creatures. In "${name}", ${ing} fall into crisp proportion. ${finish}`;
  },
  socrates: (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "cooking";
    return `Good cooking asks for attention rather than excess. "${name}" lets ${ing} speak clearly when ${method} is unhurried and each element is balanced step by step.`;
  },
  "carl-jung": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const close = accentClause(
      hooks,
      (a) => `bring depth while ${a} lifts the finish`,
      "bring quiet depth and cohesive balance",
    );
    return `Every memorable dish balances contrast—here ${ing} ${close}. Give the aromas a quiet minute to settle before serving "${name}" at the table.`;
  },
  cleopatra: (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const tail = accentClause(
      hooks,
      (a) => `A measured note of ${a} makes the finish feel refined and restorative.`,
      "Unhurried pacing preserves every fragrant note cleanly.",
    );
    return `"${name}" shines when ${ing} are handled gently so nothing turns dull or heavy. ${tail}`;
  },
  "hildegard-of-bingen": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const tail = accentClause(
      hooks,
      (a) => `Let ${a} infuse gently rather than scorching so the result stays soothing.`,
      "Keep heat gentle rather than harsh so the dish stays soothing.",
    );
    return `I look for steady vitality and honest warmth in the kitchen. In "${name}", ${ing} come together comfortably. ${tail}`;
  },
  "isaac-newton": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "heat";
    const end = dishKindOf(hooks) === "sweet" || dishKindOf(hooks) === "sauce" ? "meld smoothly without scorching." : "brown and meld cleanly rather than steaming.";
    return `Flavor extraction rewards steady control of time and temperature. In "${name}", keeping ${method} even helps ${ing} ${end}`;
  },
  aristotle: (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const tail = accentClause(
      hooks,
      (a) => `Holding back a measure of ${a} until the end keeps the finish poised.`,
      "Restraint with heat and timing keeps the final balance poised.",
    );
    return `"${name}" finds the golden mean between richness and lightness when ${ing} stay evenly proportioned. ${tail}`;
  },
  paracelsus: (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const tail = accentClause(
      hooks,
      (a) => `while a quiet touch of ${a} wakes up the aroma without overpowering it.`,
      "while patient timing lets the aroma open naturally.",
    );
    return `Balance is all about the right measure at the right moment. In "${name}", ${ing} build the core body ${tail}`;
  },
  "charles-dickens": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const kind = dishKindOf(hooks);
    if (kind === "sweet") {
      return `"${name}" has real warmth at the table—${ing} fill the room with comforting aroma as it cools. Slice cleanly and serve alongside hot tea or coffee.`;
    }
    if (kind === "sauce") {
      return `"${name}" brings generous warmth to whatever meets it at the table, binding ${ing} into a glossy coat. Keep it gently warm and spoon it straight over the plate.`;
    }
    const tail = accentClause(hooks, (a) => `Finish generously with ${a} and serve piping hot.`, "Serve it piping hot straight from the hearth.");
    return `"${name}" is pure hearthside generosity—${ing} fill the kitchen before the first bite even lands. ${tail}`;
  },
  "lewis-carroll": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "preparation";
    const close =
      dishKindOf(hooks) === "sweet"
        ? "Give it time to chill or set cleanly so every edge stays neat."
        : "Keep the heat measured so the textures stay crisp and distinct.";
    return `There is neat logic to "${name}": ${ing} look straightforward on paper, yet careful ${method} turns them into a layered dish. ${close}`;
  },
  "claude-monet-1840": (name, cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const kind = dishKindOf(hooks);
    const label = formatCuisineLabel(cuisine, kind);
    const tail =
      kind === "sweet" || kind === "sauce"
        ? accentClause(hooks, (a) => `Let ${a} clarify the finish at the very end.`, "Let the color turn just golden before pulling it from the heat.")
        : accentClause(hooks, (a) => `Finish with ${a} at the very last second.`, "Pull from the heat as soon as the color turns lively and golden.");
    return `A ${label} preparation like "${name}" lives on clarity and color across ${ing}. ${tail}`;
  },
  confucius: (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const kind = dishKindOf(hooks);
    const tail =
      kind === "sweet" || kind === "sauce"
        ? accentClause(hooks, (a) => `In "${name}", measuring ${ing} evenly lets ${a} round out a composed finish.`, `In "${name}", measuring ${ing} carefully yields a poised, cohesive texture.`)
        : accentClause(hooks, (a) => `In "${name}", even cuts across ${ing} let everything cook together while ${a} ties the plate neatly.`, `In "${name}", even preparation across ${ing} ensures every bite cooks in harmony.`);
    return `Harmony at the table begins with orderly prep and steady heat. ${tail}`;
  },
  "benjamin-franklin": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "cooking";
    return `Practical and worth repeating: "${name}" makes smart use of ${ing} without fussy steps. Keep your ${method} temperature honest and measure everything before starting.`;
  },
  "marie-curie": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "simmering";
    return `Precision makes "${name}" effortlessly repeatable—measuring ${ing} carefully keeps the ratio right on target. Steady ${method} yields clean flavor without rushing.`;
  },
  "nikola-tesla": (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const kind = dishKindOf(hooks);
    const focusPhrase = kind === "sweet" ? "clean sweetness" : kind === "sauce" ? "focused depth" : "focused flavor";
    const tail = accentClause(
      hooks,
      (a) => `Finishing with ${a} off direct heat keeps the brightest notes intact.`,
      "Controlled heat keeps the composition light and disciplined.",
    );
    return `Clean energy at the table comes from clarity: ${ing} give "${name}" ${focusPhrase} without clutter. ${tail}`;
  },
  rumi: (name, _cuisine, hooks) => {
    const ing = formatHookIngredients(hooks);
    const tail = accentClause(hooks, (a) => `Let ${a} linger on the finish before sharing it.`, "Give it a quiet moment to settle before sharing at the table.");
    return `When "${name}" is prepared slowly and attentively, ${ing} meld into something far richer than the sum of their parts. ${tail}`;
  },
};

/** Resolve a bespoke critique generator by exact slug or birth-year-trimmed fallback (`-YYYY`). */
export function resolveHistoricalLoreCritique(agentSlug: string): LoreCritiqueFn | undefined {
  const normalized = agentSlug.trim().toLowerCase();
  if (!normalized) return undefined;
  return HISTORICAL_LORE_CRITIQUES[normalized] ?? HISTORICAL_LORE_CRITIQUES[normalizeHistoricalAgentSlug(normalized)];
}
