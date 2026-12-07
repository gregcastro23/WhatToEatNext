/**
 * Reading prices on a scraped menu page: decoding the entities that carry them,
 * and telling a price from a time or a date.
 *
 * @file src/services/menuPriceText.ts
 */

const NAMED_CODES = new Map([
  ["nbsp", 160], ["dollar", 36], ["pound", 163], ["yen", 165], ["euro", 8364], ["ndash", 8211], ["mdash", 8212],
]);

/** The character a numeric or named entity writes; spaces for control and invalid codes. */
function character(code: number): string {
  if (code === 128) return "€"; // Windows-1252, as browsers read it
  const invisible = code < 32 || (code >= 127 && code <= 160) || (code >= 0xd800 && code <= 0xdfff);
  return invisible || code > 0x10ffff ? " " : String.fromCodePoint(code);
}

/**
 * `text` with every numeric entity decoded, whose digits would otherwise read as
 * a price, and the named ones that write prices and time ranges.
 */
export function decodePriceEntities(text: string): string {
  return text.replace(
    /&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,6}));/gi,
    (entity: string, hex?: string, decimal?: string, name?: string) => {
      if (hex) return character(Number.parseInt(hex, 16));
      if (decimal) return character(Number(decimal));
      const code = NAMED_CODES.get(name?.toLowerCase() ?? "");
      return code === undefined ? entity : character(code);
    },
  );
}

/** A currency sign or code. */
const CURRENCY = /\p{Sc}|usd(?![a-z])/iu;
/** An amount with two decimals that is not part of a longer number, a date or an address. */
const CENTS = /(?<!\d[.,]?)\d{1,4}[.,]\d{2}(?![.,]?\d)/;
const DAY =
  "(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekday|weekend|evening|bank holiday)s?" +
  "|(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)\\b\\.?";
const TIME = "\\d{1,2}[.:]\\d{2}";
/** What makes an amount a time or a date: hours, opening days and events. */
const TIMES_AND_DATES = new RegExp(
  [
    // A day then a time, as in "Sunday: 12.00", not "Sunday roast beef 18.50".
    `\\b(?:${DAY})\\W{0,12}${TIME}`,
    // A time written as one: "12.00pm", "19.00h", "10 pm".
    `${TIME}\\s?(?:[ap]\\.?m|uhr|h)\\b`,
    "\\b\\d{1,2}\\s?[ap]\\.?m\\b",
    `\\b(?:from|until|till|bis|ab)\\s+${TIME}`,
    "\\b(?:closed|closes|opens|opening)\\b",
    `\\b(?:breakfast|brunch|lunch(?:time)?s?|dinner|kitchen|daily|happy hour|served)\\b\\D*${TIME}\\s*(?:[-–—]|to)\\s*${TIME}`,
  ].join("|"),
  "i",
);

/**
 * Whether a short menu line shows a price: a currency sign, or an amount with
 * cents after a dish's name that is not a time or a date.
 */
export function showsPrice(line: string): boolean {
  if (CURRENCY.test(line)) return true;
  const amount = CENTS.exec(line);
  if (!amount) return false;
  return /\p{L}{3}/u.test(line.slice(0, amount.index)) && !TIMES_AND_DATES.test(line);
}
