"use client";

import React, { useId, useMemo, useState } from "react";
import type { AspectType, PlanetaryAspect, PlanetaryPosition } from "@/types/celestial";
import {
  degreesToSVGCoords,
  getAspectColor,
  getAspectLineStyle,
  getElementColor,
  getPlanetColor,
  getPlanetSymbol,
  getRetrogradeSymbol,
  getZodiacAbbrev,
  getZodiacArcPath,
  getZodiacGlyph,
  resolvePlanetLongitude,
  spreadCircularAngles,
  toChartZodiacSign,
} from "@/utils/chartRendering";

/**
 * PlanetaryChart Component
 *
 * Interactive SVG zodiac wheel showing real-time planetary placements,
 * collision-spread medallions with leader lines to true ecliptic degree ticks,
 * spotlightable aspect chords, and an adaptive center readout hub.
 */
export interface PlanetaryChartProps {
  positions: Record<string, PlanetaryPosition>;
  aspects?: PlanetaryAspect[];
  size?: number;
  showAspects?: boolean;
  showDegrees?: boolean;
  highlightPlanets?: string[];
  selectedPlanet?: string | null;
  onSelectPlanet?: (planet: string | null) => void;
  isDiurnal?: boolean;
  interactive?: boolean;
  className?: string;
}

const ZODIAC_SIGNS = [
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
] as const;

const ZODIAC_ELEMENTS: Record<(typeof ZODIAC_SIGNS)[number], "Fire" | "Earth" | "Air" | "Water"> = {
  aries: "Fire",
  taurus: "Earth",
  gemini: "Air",
  cancer: "Water",
  leo: "Fire",
  virgo: "Earth",
  libra: "Air",
  scorpio: "Water",
  sagittarius: "Fire",
  capricorn: "Earth",
  aquarius: "Air",
  pisces: "Water",
};

interface PlanetNodeItem {
  key: string;
  planet: string;
  position: PlanetaryPosition;
  trueLongitude: number;
  sign: (typeof ZODIAC_SIGNS)[number];
  degreeInt: number;
  minuteInt: number;
}

function extractDegreeMinute(position: PlanetaryPosition): { degreeInt: number; minuteInt: number } {
  const rawDeg = Number.isFinite(position.degree) ? position.degree : 0;
  const degreeInt = Math.floor(((rawDeg % 30) + 30) % 30);
  const explicitMin =
    typeof position.minute === "number" && Number.isFinite(position.minute)
      ? position.minute
      : typeof position.minutes === "number" && Number.isFinite(position.minutes)
        ? position.minutes
        : undefined;
  const minuteInt =
    explicitMin !== undefined
      ? Math.max(0, Math.min(59, Math.floor(explicitMin)))
      : Math.max(0, Math.min(59, Math.floor((((rawDeg % 1) + 1) % 1) * 60)));
  return { degreeInt, minuteInt };
}

function formatCompactDegree(degreeInt: number, minuteInt: number): string {
  return `${degreeInt}°${String(minuteInt).padStart(2, "0")}′`;
}

function resolveAspectType(aspect: PlanetaryAspect): AspectType | undefined {
  return aspect.type ?? aspect.aspectType;
}

function formatPlanetAriaLabel(item: PlanetNodeItem): string {
  const retroSuffix = item.position.isRetrograde ? ", retrograde" : "";
  return `${item.planet}: ${item.degreeInt} degrees ${item.minuteInt} minutes ${item.sign}${retroSuffix}`;
}

function renderCenterHubContent(
  centerX: number,
  centerY: number,
  hubRadius: number,
  activeEntry: PlanetNodeItem | null,
  bodyCount: number,
  isDiurnal: boolean | undefined,
): React.JSX.Element {
  if (activeEntry) {
    return (
      <g pointerEvents="none">
        <text
          x={centerX}
          y={centerY - hubRadius * 0.42}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(14, hubRadius * 0.44)}
          fill={getPlanetColor(activeEntry.planet)}
          fontWeight={700}
        >
          {getPlanetSymbol(activeEntry.planet)}
        </text>
        <text
          x={centerX}
          y={centerY}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(8, hubRadius * 0.2)}
          fill="#f2edff"
          fontFamily="var(--f-mono), ui-monospace, monospace"
          fontWeight={700}
          letterSpacing="0.1em"
        >
          {activeEntry.planet.toUpperCase()}
        </text>
        <text
          x={centerX}
          y={centerY + hubRadius * 0.29}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(7.5, hubRadius * 0.18)}
          fill="rgba(242,237,255,0.78)"
          fontFamily="var(--f-mono), ui-monospace, monospace"
        >
          {`${formatCompactDegree(activeEntry.degreeInt, activeEntry.minuteInt)} ${getZodiacAbbrev(activeEntry.sign)}`}
        </text>
        <text
          x={centerX}
          y={centerY + hubRadius * 0.54}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(6.8, hubRadius * 0.15)}
          fill={getElementColor(ZODIAC_ELEMENTS[activeEntry.sign])}
          fontFamily="var(--f-mono), ui-monospace, monospace"
          letterSpacing="0.08em"
        >
          {`${ZODIAC_ELEMENTS[activeEntry.sign].toUpperCase()}${activeEntry.position.isRetrograde ? " · ℞" : ""}`}
        </text>
      </g>
    );
  }
  return (
    <g pointerEvents="none">
      <text
        x={centerX}
        y={centerY - hubRadius * 0.24}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={Math.max(7.5, hubRadius * 0.17)}
        fill="var(--accent-2, #d6a46c)"
        fontFamily="var(--f-mono), ui-monospace, monospace"
        fontWeight={700}
        letterSpacing="0.14em"
      >
        LIVE SKY
      </text>
      <text
        x={centerX}
        y={centerY + hubRadius * 0.08}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={Math.max(8, hubRadius * 0.19)}
        fill="#f2edff"
        fontFamily="var(--f-mono), ui-monospace, monospace"
      >
        {`${bodyCount} BODIES`}
      </text>
      {isDiurnal !== undefined && (
        <text
          x={centerX}
          y={centerY + hubRadius * 0.36}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(6.8, hubRadius * 0.145)}
          fill="rgba(242,237,255,0.58)"
          fontFamily="var(--f-mono), ui-monospace, monospace"
          letterSpacing="0.1em"
        >
          {isDiurnal ? "☀ DAY SECT" : "☾ NIGHT SECT"}
        </text>
      )}
    </g>
  );
}

function planetAriaAndTitle(item: PlanetNodeItem): {
  ariaLabel: string;
  titleText: string;
  degText: string;
} {
  const degText = formatCompactDegree(item.degreeInt, item.minuteInt);
  return {
    ariaLabel: formatPlanetAriaLabel(item),
    titleText: `${item.planet} · ${degText} ${item.sign}${item.position.isRetrograde ? " ℞" : ""}`,
    degText,
  };
}

export const PlanetaryChart: React.FC<PlanetaryChartProps> = ({
  positions,
  aspects = [],
  size = 460,
  showAspects = true,
  showDegrees = true,
  highlightPlanets = [],
  selectedPlanet,
  onSelectPlanet,
  isDiurnal,
  interactive = true,
  className = "",
}) => {
  const reactId = useId();
  const safeId = reactId.replace(/:/g, "");
  const bgGradId = `planetary-bg-${safeId}`;
  const hubGradId = `planetary-hub-${safeId}`;

  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const [internalSelected, setInternalSelected] = useState<string | null>(null);

  const effectiveSelected = selectedPlanet !== undefined ? selectedPlanet : internalSelected;
  const activePlanet = hoveredPlanet ?? effectiveSelected ?? null;

  const centerX = size / 2;
  const centerY = size / 2;
  const r = size / 2;

  const outerRadius = r * 0.92;
  const zodiacInnerRadius = r * 0.74;
  const tickInnerRadius = r * 0.70;
  const planetOuterTrack = r * 0.59;
  const planetInnerTrack = r * 0.49;
  const aspectRadius = r * 0.41;
  const hubRadius = r * 0.19;
  const nodeRadius = Math.max(11, r * 0.056);

  const planetEntries = useMemo((): PlanetNodeItem[] => {
    const items: PlanetNodeItem[] = [];
    for (const [planet, position] of Object.entries(positions)) {
      if (!position.sign) continue;
      const sign = toChartZodiacSign(position.sign);
      const { degreeInt, minuteInt } = extractDegreeMinute(position);
      items.push({
        key: planet,
        planet,
        position,
        trueLongitude: resolvePlanetLongitude(position),
        sign,
        degreeInt,
        minuteInt,
      });
    }
    return items;
  }, [positions]);

  const spreadNodes = useMemo(
    () => spreadCircularAngles(planetEntries, 13),
    [planetEntries],
  );

  const trueLongitudesByPlanet = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of planetEntries) {
      map.set(entry.planet, entry.trueLongitude);
    }
    return map;
  }, [planetEntries]);

  const activeEntry = useMemo(() => {
    if (!activePlanet) return null;
    return planetEntries.find((entry) => entry.planet === activePlanet) ?? null;
  }, [activePlanet, planetEntries]);

  const activeSign = activeEntry?.sign ?? null;

  const handleToggleSelect = (planet: string): void => {
    if (!interactive) return;
    const next = effectiveSelected === planet ? null : planet;
    if (selectedPlanet === undefined) {
      setInternalSelected(next);
    }
    onSelectPlanet?.(next);
  };

  const highlightSet = useMemo(() => new Set(highlightPlanets), [highlightPlanets]);

  const summaryLabel = `Interactive planetary zodiac wheel with ${planetEntries.length} bodies${
    activeEntry
      ? `. Focused: ${activeEntry.planet} at ${formatCompactDegree(activeEntry.degreeInt, activeEntry.minuteInt)} ${activeEntry.sign}`
      : ""
  }`;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={summaryLabel}
      className={className}
      style={{ maxWidth: "100%", height: "auto", display: "block" }}
    >
      <defs>
        <radialGradient id={bgGradId} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#191429" />
          <stop offset="70%" stopColor="#0e0b18" />
          <stop offset="100%" stopColor="#07060b" />
        </radialGradient>
        <radialGradient id={hubGradId} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#1e1833" />
          <stop offset="100%" stopColor="#0b0914" />
        </radialGradient>
      </defs>

      {/* Outer atmospheric ring */}
      <circle
        cx={centerX}
        cy={centerY}
        r={outerRadius}
        fill={`url(#${bgGradId})`}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={1.5}
      />

      {/* Zodiac sectors */}
      {ZODIAC_SIGNS.map((sign, index) => {
        const element = ZODIAC_ELEMENTS[sign];
        const color = getElementColor(element);
        const path = getZodiacArcPath(
          index,
          zodiacInnerRadius,
          outerRadius,
          centerX,
          centerY,
        );
        const isActiveSign = activeSign === sign;
        const midLon = index * 30 + 15;
        const glyphPos = degreesToSVGCoords(
          midLon,
          (zodiacInnerRadius + outerRadius) * 0.525,
          centerX,
          centerY,
        );
        const abbrevPos = degreesToSVGCoords(
          midLon,
          (zodiacInnerRadius + outerRadius) * 0.455,
          centerX,
          centerY,
        );

        return (
          <g key={sign}>
            <path
              d={path}
              fill={color}
              fillOpacity={isActiveSign ? 0.22 : 0.09}
              stroke="rgba(255,255,255,0.10)"
              strokeWidth={1}
              style={{ transition: "fill-opacity 180ms ease" }}
            />
            <text
              x={glyphPos.x}
              y={glyphPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={Math.max(12, size * 0.036)}
              fill={color}
              fillOpacity={isActiveSign ? 1 : 0.85}
              fontWeight={600}
            >
              {getZodiacGlyph(sign)}
            </text>
            <text
              x={abbrevPos.x}
              y={abbrevPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={Math.max(7.5, size * 0.017)}
              fill={isActiveSign ? "#f2edff" : "rgba(242,237,255,0.52)"}
              fontFamily="var(--f-mono), ui-monospace, monospace"
              letterSpacing="0.08em"
            >
              {getZodiacAbbrev(sign)}
            </text>

            {/* Ecliptic degree ticks every 5° */}
            {[0, 5, 10, 15, 20, 25].map((deg) => {
              const tickLon = index * 30 + deg;
              const tickLen =
                deg === 0
                  ? 7
                  : deg === 10 || deg === 20
                    ? 4.5
                    : 2.5;
              const tickStart = degreesToSVGCoords(
                tickLon,
                zodiacInnerRadius,
                centerX,
                centerY,
              );
              const tickEnd = degreesToSVGCoords(
                tickLon,
                zodiacInnerRadius - tickLen,
                centerX,
                centerY,
              );
              return (
                <line
                  key={`${sign}-${deg}`}
                  x1={tickStart.x}
                  y1={tickStart.y}
                  x2={tickEnd.x}
                  y2={tickEnd.y}
                  stroke={
                    deg === 0
                      ? "rgba(255,255,255,0.34)"
                      : deg === 10 || deg === 20
                        ? "rgba(255,255,255,0.20)"
                        : "rgba(255,255,255,0.10)"
                  }
                  strokeWidth={deg === 0 ? 1.2 : 0.75}
                />
              );
            })}
          </g>
        );
      })}

      {/* Inner reference tracks */}
      <circle
        cx={centerX}
        cy={centerY}
        r={zodiacInnerRadius}
        fill="none"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth={1}
      />
      <circle
        cx={centerX}
        cy={centerY}
        r={planetOuterTrack}
        fill="none"
        stroke="rgba(255,255,255,0.04)"
        strokeWidth={0.75}
      />
      <circle
        cx={centerX}
        cy={centerY}
        r={aspectRadius}
        fill="#08060e"
        fillOpacity={0.72}
        stroke="rgba(255,255,255,0.10)"
        strokeWidth={0.9}
      />

      {/* Aspect chords */}
      {showAspects &&
        aspects.map((aspect, index) => {
          const long1 = trueLongitudesByPlanet.get(aspect.planet1);
          const long2 = trueLongitudesByPlanet.get(aspect.planet2);
          if (long1 === undefined || long2 === undefined) return null;

          const pos1 = degreesToSVGCoords(long1, aspectRadius, centerX, centerY);
          const pos2 = degreesToSVGCoords(long2, aspectRadius, centerX, centerY);
          const aspectKind = resolveAspectType(aspect);
          const color = getAspectColor(aspectKind);
          const dashArray = getAspectLineStyle(aspectKind);
          const involvesActive =
            activePlanet !== null &&
            (aspect.planet1 === activePlanet || aspect.planet2 === activePlanet);
          const isDimmed = activePlanet !== null && !involvesActive;
          const orbText = Number.isFinite(aspect.orb) ? aspect.orb.toFixed(1) : "0.0";

          return (
            <line
              key={`aspect-${aspect.planet1}-${aspect.planet2}-${aspectKind ?? index}`}
              x1={pos1.x}
              y1={pos1.y}
              x2={pos2.x}
              y2={pos2.y}
              stroke={color}
              strokeWidth={involvesActive ? 2.2 : 1.1}
              strokeDasharray={dashArray === "none" ? undefined : dashArray}
              strokeOpacity={involvesActive ? 0.92 : isDimmed ? 0.12 : 0.44}
              strokeLinecap="round"
              style={{ transition: "stroke-opacity 180ms ease, stroke-width 180ms ease" }}
            >
              <title>{`${aspect.planet1} ${aspectKind ?? "aspect"} ${aspect.planet2} (${orbText}° orb)`}</title>
            </line>
          );
        })}

      {/* Planet ticks, leader lines, medallions, and labels */}
      {spreadNodes.map(({ item, displayLongitude, radialTier }) => {
        const trackRadius = radialTier === 0 ? planetOuterTrack : planetInnerTrack;
        const color = getPlanetColor(item.planet);
        const symbol = getPlanetSymbol(item.planet);
        const isSelected = effectiveSelected === item.planet;
        const isHovered = hoveredPlanet === item.planet;
        const isHighlighted = highlightSet.has(item.planet);
        const isActive = isSelected || isHovered || isHighlighted;

        const tickOuter = degreesToSVGCoords(
          item.trueLongitude,
          zodiacInnerRadius,
          centerX,
          centerY,
        );
        const tickInner = degreesToSVGCoords(
          item.trueLongitude,
          tickInnerRadius,
          centerX,
          centerY,
        );
        const nodePos = degreesToSVGCoords(
          displayLongitude,
          trackRadius,
          centerX,
          centerY,
        );
        const leaderStart = degreesToSVGCoords(
          displayLongitude,
          trackRadius + nodeRadius,
          centerX,
          centerY,
        );
        const degreePos = degreesToSVGCoords(
          displayLongitude,
          trackRadius - nodeRadius - Math.max(8, size * 0.022),
          centerX,
          centerY,
        );

        const { ariaLabel, titleText, degText } = planetAriaAndTitle(item);
        const isOffset = Math.abs(displayLongitude - item.trueLongitude) > 2;

        return (
          <g key={item.planet}>
            {/* True ecliptic tick */}
            <line
              x1={tickOuter.x}
              y1={tickOuter.y}
              x2={tickInner.x}
              y2={tickInner.y}
              stroke={color}
              strokeWidth={isActive ? 2.6 : 1.8}
              strokeLinecap="round"
            />
            {/* Leader line from true tick to spread medallion */}
            <line
              x1={tickInner.x}
              y1={tickInner.y}
              x2={leaderStart.x}
              y2={leaderStart.y}
              stroke={color}
              strokeWidth={isActive ? 1.2 : 0.75}
              strokeOpacity={isActive ? 0.75 : 0.34}
              strokeDasharray={isOffset ? "2 2" : undefined}
            />

            {/* Interactive planet node */}
            <g
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={ariaLabel}
              aria-pressed={interactive ? isSelected : undefined}
              onClick={() => handleToggleSelect(item.planet)}
              onKeyDown={(e) => {
                if (!interactive) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleToggleSelect(item.planet);
                }
              }}
              onMouseEnter={() => setHoveredPlanet(item.planet)}
              onMouseLeave={() =>
                setHoveredPlanet((prev) => (prev === item.planet ? null : prev))
              }
              onFocus={() => setHoveredPlanet(item.planet)}
              onBlur={() =>
                setHoveredPlanet((prev) => (prev === item.planet ? null : prev))
              }
              style={{ cursor: interactive ? "pointer" : "default", outline: "none" }}
            >
              <title>{titleText}</title>

              {/* Soft glow halo when active */}
              {isActive && (
                <circle
                  cx={nodePos.x}
                  cy={nodePos.y}
                  r={nodeRadius + 4}
                  fill={color}
                  fillOpacity={0.2}
                />
              )}

              {/* Medallion */}
              <circle
                cx={nodePos.x}
                cy={nodePos.y}
                r={nodeRadius}
                fill="#110e1b"
                stroke={isActive ? "#f2edff" : color}
                strokeWidth={isActive ? 2.2 : 1.5}
              />

              {/* Planet symbol */}
              <text
                x={nodePos.x}
                y={nodePos.y + 0.5}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={Math.max(10, nodeRadius * 1.05)}
                fill={isActive ? "#ffffff" : color}
                fontWeight={700}
              >
                {symbol}
              </text>

              {/* Retrograde badge */}
              {item.position.isRetrograde && (
                <text
                  x={nodePos.x + nodeRadius * 0.88}
                  y={nodePos.y - nodeRadius * 0.72}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={Math.max(8, size * 0.02)}
                  fill="#fb7185"
                  fontWeight={700}
                >
                  {getRetrogradeSymbol()}
                </text>
              )}

              {/* Compact degree label along inner radial line */}
              {showDegrees && (
                <text
                  x={degreePos.x}
                  y={degreePos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={Math.max(7.2, size * 0.017)}
                  fill={isActive ? "#f2edff" : "rgba(242,237,255,0.68)"}
                  fontFamily="var(--f-mono), ui-monospace, monospace"
                >
                  {degText}
                </text>
              )}
            </g>
          </g>
        );
      })}

      {/* Center hub readout */}
      <circle
        cx={centerX}
        cy={centerY}
        r={hubRadius}
        fill={`url(#${hubGradId})`}
        stroke={activeEntry ? getPlanetColor(activeEntry.planet) : "rgba(255,255,255,0.14)"}
        strokeOpacity={activeEntry ? 0.65 : 1}
        strokeWidth={1.2}
      />

      {renderCenterHubContent(centerX, centerY, hubRadius, activeEntry, planetEntries.length, isDiurnal)}
    </svg>
  );
};

export default PlanetaryChart;
