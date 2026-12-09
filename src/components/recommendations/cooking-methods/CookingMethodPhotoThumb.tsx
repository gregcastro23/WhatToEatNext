"use client";

import Image from "next/image";
import type { JSX } from "react";

export interface CookingMethodPhotoThumbProps {
  methodId: string;
  methodName: string;
  imageUrl?: string;
  accentColor?: string;
}

/**
 * Deterministic 1:1 photo path resolver (`/images/methods/<slug>.webp`) so the
 * main-page recommender renders culinary photography with zero lookup-map JS bloat.
 */
export function resolveCookingMethodPhotoSrc(methodId: string, imageUrl?: string): string {
  if (imageUrl && imageUrl.trim().length > 0) return imageUrl;
  return `/images/methods/${methodId}.webp`;
}

export function formatCookingMethodAlt(methodName: string): string {
  const readable = methodName.replace(/_/g, " ").trim();
  return `${readable} culinary cooking technique photograph`;
}

export function CookingMethodPhotoThumb({
  methodId,
  methodName,
  imageUrl,
  accentColor,
}: CookingMethodPhotoThumbProps): JSX.Element {
  const src = resolveCookingMethodPhotoSrc(methodId, imageUrl);
  return (
    <div
      className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg border border-alchm-line bg-[#12101e] md:aspect-[4/3] md:w-40"
      style={accentColor ? { borderBottomColor: accentColor } : undefined}
    >
      <Image
        src={src}
        alt={formatCookingMethodAlt(methodName)}
        fill
        sizes="(max-width: 768px) 92vw, 160px"
        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c0c14]/85 via-[#0c0c14]/25 to-transparent"
      />
    </div>
  );
}
