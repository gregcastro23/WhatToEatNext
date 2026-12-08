/**
 * What a feed row may store: a share keeps only the fields its composer sends,
 * and agent ingest keeps link, photo and audio fields only when they pass the
 * feed address rules. Renderers check again, since older and live rows do not
 * come through here.
 *
 * @file src/lib/feed/feedPayloadRules.ts
 */

import { z } from "zod";
import { feedAudioUrl, feedPhotoUrl, feedVersionPath, plainFeedId } from "@/lib/feed/safeFeedUrls";

const text = z.string().max(500);
const textList = z.array(z.string().max(200)).max(200);
const recipeId = z.string().refine((value) => plainFeedId(value) !== null);

/** Per share type, the composer's fields; anything else is dropped. */
export const FEED_SHARE_PAYLOADS = {
  menu: z.object({
    menuTitle: text.optional(),
    weekStartDate: z.string().max(40).optional(),
    mealCount: z.number().int().min(0).max(1000).optional(),
  }),
  recipe: z.object({ recipeName: text.optional(), recipeId: recipeId.optional() }),
  preferences: z.object({ dietaryRestrictions: textList.optional(), preferredCuisines: textList.optional() }),
  cooked: z.object({
    recipeName: text.optional(),
    recipeId: recipeId.optional(),
    rating: z.number().min(0).max(5).optional(),
  }),
};

/** The value to store for a field, or undefined to drop it. */
type FieldRule = (value: unknown) => unknown;

const keepWhen =
  (allowed: (value: unknown) => boolean): FieldRule =>
  (value) =>
    allowed(value) ? value : undefined;

const isPlainId = (value: unknown): boolean => plainFeedId(value) !== null;
const isAudio = (value: unknown): boolean => feedAudioUrl(value) !== null;

function storedPhotos(value: unknown): unknown {
  const photos = Array.isArray(value) ? value.filter((photo) => feedPhotoUrl(photo) !== null) : [];
  return photos.length > 0 ? photos : undefined;
}

const AGENT_FIELD_RULES: ReadonlyMap<string, FieldRule> = new Map([
  ["recipeId", keepWhen(isPlainId)],
  ["recipe_id", keepWhen(isPlainId)],
  ["tableId", keepWhen(isPlainId)],
  ["versionId", keepWhen(isPlainId)],
  ["versionPath", keepWhen((value) => feedVersionPath(value, undefined) === value)],
  // Written only by saved-adaptation publication, which does not use ingest.
  ["originalPath", (): undefined => undefined],
  ["photoUrl", keepWhen((value) => feedPhotoUrl(value) !== null)],
  ["photoUrls", storedPhotos],
  ["audioUrl", keepWhen(isAudio)],
  ["audio_url", keepWhen(isAudio)],
]);

export function sanitizeAgentFeedPayload(payload: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(payload).flatMap(([key, value]) => {
      const rule = AGENT_FIELD_RULES.get(key);
      const kept = rule ? rule(value) : value;
      return kept === undefined ? [] : [[key, kept]];
    }),
  );
}
