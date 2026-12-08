/**
 * Public base address of the app's uploaded files (R2). Client-safe: Next
 * inlines `NEXT_PUBLIC_*` values, so uploaders and URL checks share it.
 *
 * @file src/lib/media/publicMediaBase.ts
 */
export const PUBLIC_MEDIA_BASE = (process.env.NEXT_PUBLIC_R2_DOMAIN ?? "https://assets.alchm.kitchen").replace(
  /\/$/,
  "",
);
