/**
 * PostgreSQL refuses U+0000 in text, and in jsonb also unpaired surrogates.
 * Neither may stop a recipe or an error from being stored.
 *
 * @file src/lib/cooking/cosmicStorable.ts
 */

export function storableText(text: string): string {
  return text.replaceAll("\u0000", "").replace(/\p{Surrogate}/gu, "�");
}

/** `JSON.stringify` for a jsonb column. */
export function storableJson(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) => {
    if (typeof entry === "string") return storableText(entry);
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return entry;
    return Object.fromEntries(
      Object.entries(entry).map(([name, item]: [string, unknown]) => [storableText(name), item]),
    );
  });
}
