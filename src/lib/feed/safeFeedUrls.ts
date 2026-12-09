/**
 * The only addresses feed data may send a browser to: pages of this app, other
 * sites' pages over https, and files in our public media storage. Payloads come
 * from other users, agents and live rows, so every renderer and writer passes
 * them through here. Client-safe.
 *
 * @file src/lib/feed/safeFeedUrls.ts
 */

import { PUBLIC_MEDIA_BASE } from "@/lib/media/publicMediaBase";
import { safeAppPath } from "@/lib/security/safeAppPath";

const MAX_ID_LENGTH = 200;
/** Characters that would let an id leave its path segment. */
const RESERVED_CHARACTERS = "/\\?#%";
const LONE_SURROGATE = /\p{Surrogate}/u;
const PHOTO_FOLDERS = ["cook-photos/", "table-photos/"] as const;
const ANY_FOLDER = [""] as const;
const VERSION_PREFIX = "/recipes/versions/";

function hasReservedCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f || RESERVED_CHARACTERS.includes(character)) return true;
  }
  return false;
}

/** A record id that stays one path segment: no separators, query, escapes or dot segments. */
export function plainFeedId(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_ID_LENGTH) return null;
  if (raw === "." || raw === ".." || hasReservedCharacter(raw) || LONE_SURROGATE.test(raw)) return null;
  return raw;
}

type FeedPageBase = "/recipes" | "/generated-recipe" | "/tables" | "/recipes/versions" | "/profile";

/** `base/<id>` for a plain id. */
export function feedIdPath(base: FeedPageBase, raw: unknown): string | undefined {
  const id = plainFeedId(raw);
  return id === null ? undefined : `${base}/${encodeURIComponent(id)}`;
}

function parseUrl(raw: unknown): URL | null {
  if (typeof raw !== "string") return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

/** A file of ours: https on the media storage origin, under one of `folders`, without credentials. */
function mediaUrl(raw: unknown, folders: readonly string[]): string | null {
  const url = parseUrl(raw);
  const base = parseUrl(PUBLIC_MEDIA_BASE);
  if (!url || !base || url.protocol !== "https:" || url.origin !== base.origin) return null;
  if (url.username !== "" || url.password !== "") return null;
  const root = `${base.pathname.replace(/\/$/, "")}/`;
  return folders.some((folder) => url.pathname.startsWith(`${root}${folder}`)) ? url.href : null;
}

/** A cook or table photo the app stored. */
export function feedPhotoUrl(raw: unknown): string | null {
  return mediaUrl(raw, PHOTO_FOLDERS);
}

/** An audio file in media storage. */
export function feedAudioUrl(raw: unknown): string | null {
  return mediaUrl(raw, ANY_FOLDER);
}

/** A link from a producer: a page of this app, or an https page that is not an API or framework path. */
export function feedLinkHref(raw: unknown): string | null {
  const path = safeAppPath(raw);
  if (path !== null) return path;
  const url = parseUrl(raw);
  if (url?.protocol !== "https:" || safeAppPath(url.href, { origin: url.origin }) === null) return null;
  return url.href;
}

/** The saved-version page a payload names: its exact in-app path, or one built from its version id. */
export function feedVersionPath(versionPath: unknown, versionId: unknown): string | undefined {
  const path = safeAppPath(versionPath);
  if (path?.startsWith(VERSION_PREFIX) && plainFeedId(path.slice(VERSION_PREFIX.length)) !== null) return path;
  return feedIdPath("/recipes/versions", versionId);
}
