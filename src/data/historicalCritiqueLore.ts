import type { CritiqueCulinaryHooks } from "@/lib/recipes/historicalReviewUpgrade";

export type { CritiqueCulinaryHooks };

function formatHookIngredients(hooks?: CritiqueCulinaryHooks): string {
  const items = hooks?.leadIngredients ?? [];
  if (items.length === 0) return "the core ingredients";
  if (items.length === 1) return items[0] ?? "the core ingredients";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items[0]}, ${items[1]}, and ${items[2]}`;
}

/** Curated historical-style reflection text; never a live provider response. */
export const HISTORICAL_LORE_CRITIQUES: Record<
  string,
  (recipeName: string, cuisine?: string, hooks?: CritiqueCulinaryHooks) => string
> = {
  "leonardo-da-vinci": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "pure olive oil";
    return `The body should never be a tomb for other living creatures. In "${name}", ${ingPhrase} fall into crisp proportion—let ${accent} finish the plate lightly so the flavors stay bright and lively.`;
  },
  socrates: (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "cooking";
    return `Good cooking asks for attention rather than excess. "${name}" lets ${ingPhrase} speak clearly when the ${method} is unhurried and the seasoning is tasted step by step.`;
  },
  "carl-jung": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "roasted aromatics";
    return `Every memorable dish balances contrast—here ${ingPhrase} bring comforting depth while ${accent} lifts the finish. Give the aromas a quiet minute to settle before serving "${name}" at the table.`;
  },
  cleopatra: (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "fragrant herbs";
    return `"${name}" shines when ${ingPhrase} are treated gently so nothing turns dull or heavy. A bright touch of ${accent} right before plating makes every bite feel vibrant and restorative.`;
  },
  "hildegard-of-bingen": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "warming spices";
    return `I look for green vitality and honest warmth at the stove. In "${name}", ${ingPhrase} come together comfortably—let ${accent} infuse gently rather than scorching so the whole dish stays soothing.`;
  },
  "isaac-newton": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "heat";
    return `Flavor extraction rewards steady control of time and temperature. In "${name}", keeping ${method} even helps ${ingPhrase} brown and meld cleanly instead of steaming in the pan.`;
  },
  aristotle: (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "seasoning";
    return `"${name}" hits the sweet spot between richness and restraint when ${ingPhrase} stay evenly proportioned. Hold back a little ${accent} until the final taste so the balance stays crisp.`;
  },
  paracelsus: (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "aromatic spice";
    return `Seasoning is all about the right measure at the right moment. In "${name}", ${ingPhrase} build hearty body while a pinch of ${accent} wakes up the aroma without overpowering the plate.`;
  },
  "charles-dickens": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "pan drippings";
    return `"${name}" is pure hearthside generosity—${ingPhrase} fill the kitchen with warmth before the first forkful even lands. Spoon plenty of the ${accent} glaze back over the top and serve it piping hot.`;
  },
  "lewis-carroll": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "preparation";
    return `There is a neat bit of kitchen logic to "${name}": ${ingPhrase} sound simple on paper, yet careful ${method} turns them into a surprisingly crisp, layered bite. Keep the portions tidy and contrast it with something fresh on the side.`;
  },
  "claude-monet-1840": (name, cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "fresh herbs";
    return `A ${cuisine ?? "rustic"} plate like "${name}" lives on color and garden freshness as much as seasoning. Let ${ingPhrase} catch just enough golden color, then scatter ${accent} at the very last second.`;
  },
  confucius: (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "clean aromatics";
    return `Harmony at the table begins with thoughtful knife work and clean heat. In "${name}", cutting ${ingPhrase} to an even size lets every piece cook together while ${accent} ties the sauce neatly.`;
  },
  "benjamin-franklin": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "cooking";
    return `Practical, hearty, and worth repeating: "${name}" makes smart use of ${ingPhrase} without fussy steps. Keep your ${method} temperature honest and have everything chopped before the pan gets hot.`;
  },
  "marie-curie": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const method = hooks?.primaryMethod ?? "simmering";
    return `Precision makes "${name}" effortlessly repeatable—measuring ${ingPhrase} carefully keeps the savory-sweet ratio right on target. Steady ${method} draws out deep flavor without crowding the pan.`;
  },
  "nikola-tesla": (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "aromatics";
    return `Clean energy in a meal comes from clarity of flavor: ${ingPhrase} give "${name}" focused savoriness without clutter. Finish with ${accent} off the heat so the brightest notes stay intact.`;
  },
  rumi: (name, _cuisine, hooks) => {
    const ingPhrase = formatHookIngredients(hooks);
    const accent = hooks?.accentIngredient ?? "fragrant spice";
    return `When "${name}" is cooked slowly and attentively, ${ingPhrase} soften into something far richer than the sum of their parts. Let ${accent} linger on the finish and share it warm.`;
  },
};
