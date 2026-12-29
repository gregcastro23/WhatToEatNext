/**
 * Chart Rendering Utilities
 *
 * Utilities for rendering planetary charts in SVG format.
 * Converts astronomical coordinates to SVG coordinates.
 */

import type {
  Planet as _Planet,
  ZodiacSignType,
  PlanetaryAspect as _PlanetaryAspect,
  AspectType,
} from "@/types/celestial";

/**
 * Convert ecliptic longitude (0-360°) to SVG coordinates
 * @param longitude - Ecliptic longitude in degrees (0 = 0° Aries)
 * @param radius - Radius of the circle
 * @param centerX - X coordinate of circle center
 * @param centerY - Y coordinate of circle center
 * @returns {x, y} coordinates
 */
export function degreesToSVGCoords(
  longitude: number,
  radius: number,
  centerX = 250,
  centerY = 250,
): { x: number; y: number } {
  // Convert to radians, adjusting so 0° Aries is at top (90° in standard coords)
  const radians = ((longitude - 90) * Math.PI) / 180;

  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians),
  };
}

/**
 * Get zodiac sign starting longitude
 * @param sign - Zodiac sign
 * @returns Starting longitude in degrees
 */
export function getZodiacStartDegree(sign: ZodiacSignType): number {
  const signs: ZodiacSignType[] = [
    "aries",
    "taurus",
    "gemini",
    "cancer",
    "leo",
    "virgo",
    "libra",
    "scorpio",
    "sagittarius",
    "capricorn",
    "aquarius",
    "pisces",
  ];

  const index = signs.indexOf(sign);
  return index * 30; // Each sign is 30°
}

/**
 * Calculate absolute ecliptic longitude from sign + degree
 * @param sign - Zodiac sign
 * @param degree - Degree within sign (0-30)
 * @returns Absolute longitude (0-360)
 */
export function calculateAbsoluteLongitude(
  sign: ZodiacSignType,
  degree: number,
): number {
  const signStart = getZodiacStartDegree(sign);
  return signStart + degree;
}

/**
 * Get color for aspect type
 * @param type - Aspect type
 * @returns CSS color string
 */
export function getAspectColor(type: AspectType | undefined): string {
  const colors: Record<AspectType, string> = {
    conjunction: "#fbbf24", // Amber - fusion
    opposition: "#fb923c", // Orange - polarity
    trine: "#34d399", // Emerald - harmony
    square: "#f87171", // Red - tension
    sextile: "#2dd4bf", // Teal - opportunity
  };

  return type ? colors[type] || "#9ca3af" : "#9ca3af";
}

/**
 * Get aspect line style (stroke-dasharray)
 * @param type - Aspect type
 * @returns Dasharray pattern
 */
export function getAspectLineStyle(type: AspectType | undefined): string {
  const styles: Record<AspectType, string> = {
    conjunction: "none", // Solid
    opposition: "5,5", // Dashed
    trine: "none", // Solid
    square: "3,3", // Short dashed
    sextile: "2,2", // Dotted
  };

  return type ? styles[type] || "none" : "none";
}

/**
 * Get planet symbol (Unicode)
 * @param planet - Planet name
 * @returns Unicode symbol
 */
export function getPlanetSymbol(planet: string): string {
  const symbols: Record<string, string> = {
    Sun: "☉",
    Moon: "☽",
    Mercury: "☿",
    Venus: "♀",
    Mars: "♂",
    Jupiter: "♃",
    Saturn: "♄",
    Uranus: "♅",
    Neptune: "♆",
    Pluto: "♇",
    Ascendant: "AC",
  };

  return symbols[planet] || planet.charAt(0);
}

/**
 * Get zodiac glyph (Unicode)
 * @param sign - Zodiac sign
 * @returns Unicode symbol
 */
export function getZodiacGlyph(sign: ZodiacSignType): string {
  const glyphs: Record<ZodiacSignType, string> = {
    aries: "♈",
    taurus: "♉",
    gemini: "♊",
    cancer: "♋",
    leo: "♌",
    virgo: "♍",
    libra: "♎",
    scorpio: "♏",
    sagittarius: "♐",
    capricorn: "♑",
    aquarius: "♒",
    pisces: "♓",
  };

  return glyphs[sign] || sign.charAt(0).toUpperCase();
}

export function getZodiacAbbrev(sign: ZodiacSignType): string {
  const abbrevs: Record<ZodiacSignType, string> = {
    aries: "ARI",
    taurus: "TAU",
    gemini: "GEM",
    cancer: "CAN",
    leo: "LEO",
    virgo: "VIR",
    libra: "LIB",
    scorpio: "SCO",
    sagittarius: "SAG",
    capricorn: "CAP",
    aquarius: "AQU",
    pisces: "PIS",
  };

  return abbrevs[sign];
}

/**
 * Get planet color for visualization
 * @param planet - Planet name
 * @returns CSS color string
 */
export function getPlanetColor(planet: string): string {
  const colors: Record<string, string> = {
    Sun: "#f59e0b",
    Moon: "#d6cfe8",
    Mercury: "#fcd34d",
    Venus: "#f472b6",
    Mars: "#ef4444",
    Jupiter: "#fb923c",
    Saturn: "#94a3b8",
    Uranus: "#22d3ee",
    Neptune: "#818cf8",
    Pluto: "#c084fc",
    Ascendant: "#f2edff",
  };

  return colors[planet] || "#9ca3af";
}

/**
 * Get element color
 * @param element - Element name
 * @returns CSS color string
 */
export function getElementColor(element: string): string {
  const colors: Record<string, string> = {
    Fire: "#f87171",
    Earth: "#34d399",
    Air: "#c084fc",
    Water: "#60a5fa",
  };

  return colors[element] || "#9ca3af";
}

/**
 * Format degree string with zodiac sign
 * @param sign - Zodiac sign
 * @param degree - Degree within sign
 * @param minute - Minute within degree
 * @returns Formatted string like "15°32' Aries"
 */
export function formatDegreeString(
  sign: ZodiacSignType,
  degree: number,
  minute = 0,
): string {
  const signName = sign.charAt(0).toUpperCase() + sign.slice(1);
  const degreeInt = Math.floor(degree);
  const minuteInt = Math.floor(minute);

  return `${degreeInt}°${minuteInt.toString().padStart(2, "0")}' ${signName}`;
}

/**
 * Calculate arc path for zodiac sign segment
 * @param signIndex - Sign index (0-11)
 * @param innerRadius - Inner radius of arc
 * @param outerRadius - Outer radius of arc
 * @param centerX - Center X
 * @param centerY - Center Y
 * @returns SVG path data
 */
export function getZodiacArcPath(
  signIndex: number,
  innerRadius: number,
  outerRadius: number,
  centerX = 250,
  centerY = 250,
): string {
  const startAngle = signIndex * 30 - 90; // -90 to start at top
  const endAngle = startAngle + 30;

  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;

  const x1 = centerX + outerRadius * Math.cos(startRad);
  const y1 = centerY + outerRadius * Math.sin(startRad);
  const x2 = centerX + outerRadius * Math.cos(endRad);
  const y2 = centerY + outerRadius * Math.sin(endRad);
  const x3 = centerX + innerRadius * Math.cos(endRad);
  const y3 = centerY + innerRadius * Math.sin(endRad);
  const x4 = centerX + innerRadius * Math.cos(startRad);
  const y4 = centerY + innerRadius * Math.sin(startRad);

  return `
    M ${x1} ${y1}
    A ${outerRadius} ${outerRadius} 0 0 1 ${x2} ${y2}
    L ${x3} ${y3}
    A ${innerRadius} ${innerRadius} 0 0 0 ${x4} ${y4}
    Z
  `;
}

const CHART_ZODIAC_SIGNS: readonly ZodiacSignType[] = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
];

/** Narrow an untyped sign value to a canonical lowercase `ZodiacSignType`. */
export function toChartZodiacSign(sign: unknown): ZodiacSignType {
  if (typeof sign === "string") {
    const normalized = sign.toLowerCase();
    const matched = CHART_ZODIAC_SIGNS.find((s) => s === normalized);
    if (matched) return matched;
  }
  return "aries";
}

/**
 * Get retrograde symbol
 * @returns Unicode symbol for retrograde
 */
export function getRetrogradeSymbol(): string {
  return "℞";
}

function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Resolve a planetary position to a normalized absolute ecliptic longitude (0–360°).
 * Prefers `exactLongitude` when present and non-placeholder (ignoring 0 on non-Aries
 * or non-zero-degree positions), otherwise falls back to sign + degree + minutes.
 */
export function resolvePlanetLongitude(position: {
  sign: unknown;
  degree?: number;
  minute?: number;
  minutes?: number;
  exactLongitude?: number;
}): number {
  const sign = toChartZodiacSign(position.sign);
  const rawDegree =
    typeof position.degree === "number" && Number.isFinite(position.degree)
      ? position.degree
      : 0;
  const rawMinute =
    typeof position.minute === "number" && Number.isFinite(position.minute)
      ? position.minute
      : typeof position.minutes === "number" && Number.isFinite(position.minutes)
        ? position.minutes
        : 0;

  if (
    typeof position.exactLongitude === "number" &&
    Number.isFinite(position.exactLongitude) &&
    (position.exactLongitude !== 0 || (sign === "aries" && rawDegree === 0))
  ) {
    return normalizeDegrees(position.exactLongitude);
  }

  return normalizeDegrees(calculateAbsoluteLongitude(sign, rawDegree + rawMinute / 60));
}

export interface SpreadAngleItem {
  key: string;
  trueLongitude: number;
}

export interface SpreadAngleResult<T extends SpreadAngleItem> {
  item: T;
  displayLongitude: number;
  radialTier: 0 | 1;
}

function unwrapAtLargestGap<T extends SpreadAngleItem>(
  items: readonly T[],
): Array<{ item: T; trueUnwrapped: number; angle: number }> {
  const sorted = items
    .map((item) => ({
      item,
      angle: normalizeDegrees(item.trueLongitude),
    }))
    .sort((a, b) => a.angle - b.angle);

  const count = sorted.length;
  let maxGap = -1;
  let maxGapIdx = count - 1;

  for (let i = 0; i < count; i++) {
    const curr = sorted[i];
    const next = sorted[(i + 1) % count];
    if (!curr || !next) continue;
    const gap = i + 1 < count ? next.angle - curr.angle : next.angle + 360 - curr.angle;
    if (gap > maxGap) {
      maxGap = gap;
      maxGapIdx = i;
    }
  }

  const startIdx = (maxGapIdx + 1) % count;
  const unwrapped: Array<{ item: T; trueUnwrapped: number; angle: number }> = [];
  for (let k = 0; k < count; k++) {
    const idx = (startIdx + k) % count;
    const entry = sorted[idx];
    if (!entry) continue;
    const val = idx < startIdx ? entry.angle + 360 : entry.angle;
    unwrapped.push({ item: entry.item, trueUnwrapped: val, angle: val });
  }
  return unwrapped;
}

function relaxUnwrappedInPlace(angles: number[], effectiveGap: number): void {
  const count = angles.length;
  if (count < 2) return;

  for (let pass = 0; pass < 32; pass++) {
    for (let i = 0; i < count - 1; i++) {
      const a = angles[i];
      const b = angles[i + 1];
      if (a === undefined || b === undefined) continue;
      const gap = b - a;
      if (gap < effectiveGap) {
        const half = (effectiveGap - gap) * 0.5;
        angles[i] = a - half;
        angles[i + 1] = b + half;
      }
    }

    const [first] = angles;
    const last = angles[count - 1];
    if (first !== undefined && last !== undefined) {
      const wrapGap = first + 360 - last;
      if (wrapGap < effectiveGap) {
        const half = (effectiveGap - wrapGap) * 0.5;
        angles[count - 1] = last - half;
        angles[0] = first + half;
      }
    }
  }
}

/**
 * Spread circularly placed items (e.g. planets in a stellium or conjunct pair)
 * so glyphs maintain at least `minGapDeg` angular separation around the 360° ring.
 * Cuts the circle at the largest empty arc before relaxing so clusters spanning
 * the 359°/0° boundary preserve cyclic ecliptic order without crossing over.
 */
export function spreadCircularAngles<T extends SpreadAngleItem>(
  items: readonly T[],
  minGapDeg = 12,
): Array<SpreadAngleResult<T>> {
  if (items.length === 0) return [];
  if (items.length === 1) {
    const [only] = items;
    if (!only) return [];
    return [
      {
        item: only,
        displayLongitude: normalizeDegrees(only.trueLongitude),
        radialTier: 0,
      },
    ];
  }

  const effectiveGap = Math.min(minGapDeg, 360 / items.length);
  const unwrapped = unwrapAtLargestGap(items);
  const angles = unwrapped.map((u) => u.angle);
  relaxUnwrappedInPlace(angles, effectiveGap);

  const tiers: Array<0 | 1> = unwrapped.map(() => 0);
  for (let i = 1; i < unwrapped.length; i++) {
    const prevTrue = unwrapped[i - 1]?.trueUnwrapped;
    const currTrue = unwrapped[i]?.trueUnwrapped;
    const prevAngle = angles[i - 1];
    const currAngle = angles[i];
    if (
      prevTrue === undefined ||
      currTrue === undefined ||
      prevAngle === undefined ||
      currAngle === undefined
    ) {
      continue;
    }
    if (currTrue - prevTrue < minGapDeg * 0.5 || currAngle - prevAngle < minGapDeg * 0.9) {
      tiers[i] = tiers[i - 1] === 0 ? 1 : 0;
    }
  }

  return unwrapped.map((entry, idx) => ({
    item: entry.item,
    displayLongitude: normalizeDegrees(angles[idx] ?? entry.angle),
    radialTier: tiers[idx] ?? 0,
  }));
}
