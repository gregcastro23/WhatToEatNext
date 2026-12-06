/**
 * The amount a generated recipe's quantity states, for showing it: "2", "1.5",
 * "1,000", "1/2", "1 1/2", "1-1/2" or "1½", with any unit after it. A range gives
 * its low end. 0 when the number cannot be read with confidence.
 *
 * The culinary safety gate keeps its own reading (`parseFractionalQuantity`):
 * this one never changes what passes it.
 *
 * @file src/utils/recipeAmount.ts
 */

const UNICODE_FRACTIONS: Record<string, string> = {
  "¼": "1/4", "½": "1/2", "¾": "3/4", "⅐": "1/7", "⅑": "1/9", "⅒": "1/10", "⅓": "1/3", "⅔": "2/3",
  "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8",
  "⅝": "5/8", "⅞": "7/8",
};

/** "3/4", or a whole number before it: "1 3/4". */
const FRACTION = /^(?:(\d+) )?(\d+) ?\/ ?(\d+)/;
const DECIMAL = /^(?:\d+(?:\.\d+)?|\.\d+)/;
/** What shows the leading number was only part of one: "1,5", "1¹/₂". */
const UNREAD_AFTER = /^(?:,\d|[¹²³⁰-₟])/;

/** The text with its mixed numbers written one way: "1 1/2". */
function normalized(quantity: string): string {
  return (
    quantity
      .replace(/[¼-¾⅐-⅞]/g, (glyph) => ` ${UNICODE_FRACTIONS[glyph] ?? ""} `)
      .replace(/⁄/g, "/")
      .replace(/^\s*([1-9]\d{0,2}(?:,\d{3})+)(?!\d)/, (grouped) => grouped.replace(/,/g, "")) // "1,000"
      // "1-1/2", "1 and 1/2", "1 & 1/2", "1+1/2"
      .replace(/(\d)\s*(?:[-‐‑‒–]|and|&|\+)\s*(?=\d+\s*\/)/gi, "$1 ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

export function recipeAmount(quantity: string): number {
  const text = normalized(quantity);
  const fraction = FRACTION.exec(text);
  if (fraction) {
    const denominator = Number(fraction[3]);
    return denominator > 0 ? Number(fraction[1] ?? 0) + Number(fraction[2]) / denominator : 0;
  }
  const [amount] = DECIMAL.exec(text) ?? [];
  if (amount === undefined || UNREAD_AFTER.test(text.slice(amount.length))) return 0;
  return Number(amount);
}
