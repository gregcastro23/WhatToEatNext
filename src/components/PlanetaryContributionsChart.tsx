"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  dignityFoldsAtLongitude,
  MANIFEST_PLANETS,
  toLegacyDignityType,
  type DignityFoldSummary,
  type LegacyDignityType,
  type ManifestPlanet,
} from "@/calculations/dignityManifest";
import { PlanetaryChart } from "@/components/PlanetaryChart";
import { planetColor, planetGlyph } from "@/components/ui/alchm/planetColors";
import { useAlchemicalSafe } from "@/contexts/AlchemicalContext/hooks";
import { readJson } from "@/lib/api/json";
import {
  parsePlanetaryContributionsResponse,
  type PlanetaryContributionData,
  type PlanetaryContributionsData,
} from "@/lib/api/parsers/alchmTelemetryWireParsers";
import type {
  AspectType as CelestialAspectType,
  PlanetaryAspect,
  PlanetaryPosition,
} from "@/types/celestial";
import {
  calculateComprehensiveAspects,
  type PlanetaryPositionData,
} from "@/utils/aspectCalculator";
import {
  getAspectColor,
  getElementColor,
  getRetrogradeSymbol,
  getZodiacGlyph,
  resolvePlanetLongitude,
  toChartZodiacSign,
} from "@/utils/chartRendering";
import {
  getPlanetarySectElement,
  getZodiacQuality,
  PLANETARY_ALCHEMY,
} from "@/utils/planetaryAlchemyMapping";
import {
  capitalizeFirstLetter,
  formatTransitionTime,
} from "@/utils/planetaryTransitions";

export interface PlanetaryContributionsChartProps {
  showWheel?: boolean;
  defaultView?: "cards" | "table";
}

type ElementFilter = "all" | "Fire" | "Earth" | "Air" | "Water" | "retrograde";
type ElementName = "Fire" | "Earth" | "Air" | "Water";

const ELEMENT_ORDER: readonly ElementName[] = ["Fire", "Earth", "Air", "Water"];
const PLANET_ORDER: readonly string[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

/**
 * Alchemical sigils for the four planetary quantities (ESMS).
 * Quantities are derived from planets — never from zodiac signs/elements.
 * Canonical palette: Spirit amber, Essence blue, Matter emerald, Substance purple.
 */
const ESMS_META = [
  { key: "Spirit", glyph: "🝇", color: "#fbbf24", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.28)" },
  { key: "Essence", glyph: "🝑", color: "#60a5fa", bg: "rgba(59,130,246,0.12)", border: "rgba(59,130,246,0.28)" },
  { key: "Matter", glyph: "🝙", color: "#34d399", bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.28)" },
  { key: "Substance", glyph: "🝉", color: "#c084fc", bg: "rgba(168,85,247,0.12)", border: "rgba(168,85,247,0.28)" },
] as const;

const ASPECT_GLYPHS: Record<CelestialAspectType, string> = {
  conjunction: "☌",
  opposition: "☍",
  trine: "△",
  square: "□",
  sextile: "✶",
};

function isCelestialAspectType(value: string): value is CelestialAspectType {
  return (
    value === "conjunction" ||
    value === "sextile" ||
    value === "square" ||
    value === "trine" ||
    value === "opposition"
  );
}

function isManifestPlanet(name: string): name is ManifestPlanet {
  return MANIFEST_PLANETS.some((p) => p === name);
}

function isElementName(value: string | undefined): value is ElementName {
  return (
    value === "Fire" ||
    value === "Earth" ||
    value === "Air" ||
    value === "Water"
  );
}

function lookupSignElement(sign: string): ElementName | null {
  switch (sign.toLowerCase()) {
    case "aries":
    case "leo":
    case "sagittarius":
      return "Fire";
    case "taurus":
    case "virgo":
    case "capricorn":
      return "Earth";
    case "gemini":
    case "libra":
    case "aquarius":
      return "Air";
    case "cancer":
    case "scorpio":
    case "pisces":
      return "Water";
    default:
      return null;
  }
}

function lookupPlanetaryAlchemy(name: string): {
  Spirit: number;
  Essence: number;
  Matter: number;
  Substance: number;
} | null {
  switch (name) {
    case "Sun":
      return PLANETARY_ALCHEMY.Sun;
    case "Moon":
      return PLANETARY_ALCHEMY.Moon;
    case "Mercury":
      return PLANETARY_ALCHEMY.Mercury;
    case "Venus":
      return PLANETARY_ALCHEMY.Venus;
    case "Mars":
      return PLANETARY_ALCHEMY.Mars;
    case "Jupiter":
      return PLANETARY_ALCHEMY.Jupiter;
    case "Saturn":
      return PLANETARY_ALCHEMY.Saturn;
    case "Uranus":
      return PLANETARY_ALCHEMY.Uranus;
    case "Neptune":
      return PLANETARY_ALCHEMY.Neptune;
    case "Pluto":
      return PLANETARY_ALCHEMY.Pluto;
    default:
      return null;
  }
}

function formatDegMin(degree: number, minute: number): string {
  const degInt = Math.floor(((degree % 30) + 30) % 30);
  const minInt = Math.max(0, Math.min(59, Math.floor(minute)));
  return `${String(degInt).padStart(2, "0")}°${String(minInt).padStart(2, "0")}′`;
}

function formatTransitionDate(value: Date | string): string {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatActiveFolds(folds: DignityFoldSummary): string {
  const parts: string[] = [];
  if (folds.domicile !== 0) parts.push(`Domicile ${folds.domicile > 0 ? "+" : ""}${Number(folds.domicile.toFixed(2))}`);
  if (folds.exaltation !== 0) parts.push(`Exaltation ${folds.exaltation > 0 ? "+" : ""}${Number(folds.exaltation.toFixed(2))}`);
  if (folds.triplicity !== 0) parts.push(`Triplicity ${folds.triplicity > 0 ? "+" : ""}${Number(folds.triplicity.toFixed(2))}`);
  if (folds.term !== 0) parts.push(`Term ${folds.term > 0 ? "+" : ""}${Number(folds.term.toFixed(2))}`);
  if (folds.face !== 0) parts.push(`Face ${folds.face > 0 ? "+" : ""}${Number(folds.face.toFixed(2))}`);
  if (folds.detriment !== 0) parts.push(`Detriment ${Number(folds.detriment.toFixed(2))}`);
  if (folds.fall !== 0) parts.push(`Fall ${Number(folds.fall.toFixed(2))}`);
  return parts.join(" · ");
}

function dignityBadgeColors(dignity: LegacyDignityType): { text: string; bg: string; border: string } {
  switch (dignity) {
    case "Domicile":
      return { text: "#6ee7b7", bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.34)" };
    case "Exaltation":
      return { text: "#fcd34d", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.34)" };
    case "Detriment":
      return { text: "#fdba74", bg: "rgba(249,115,22,0.12)", border: "rgba(249,115,22,0.34)" };
    case "Fall":
      return { text: "#fca5a5", bg: "rgba(239,68,68,0.12)", border: "rgba(239,68,68,0.34)" };
    case "Neutral":
    default:
      return { text: "var(--fg-dim)", bg: "rgba(255,255,255,0.04)", border: "var(--line)" };
  }
}

function elementPillStyle(element: ElementName): React.CSSProperties {
  const color = getElementColor(element);
  return {
    color,
    background: `color-mix(in srgb, ${color} 12%, transparent)`,
    border: `1px solid color-mix(in srgb, ${color} 32%, transparent)`,
  };
}

interface EnrichedPlanetRow {
  data: PlanetaryContributionData;
  signElement: ElementName | null;
  sectElement: ElementName | null;
  zodiacGlyph: string;
  degMinText: string;
  longitude: number;
  dignityType: LegacyDignityType;
  dignityFolds: DignityFoldSummary | null;
  hasTransition: boolean;
}

export default function PlanetaryContributionsChart({
  showWheel = true,
  defaultView = "cards",
}: PlanetaryContributionsChartProps = {}): React.JSX.Element {
  const alch = useAlchemicalSafe();
  const [data, setData] = useState<PlanetaryContributionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>("Sun");
  const [filter, setFilter] = useState<ElementFilter>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">(defaultView);
  const [showAspects, setShowAspects] = useState(true);
  const [showDegrees, setShowDegrees] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const hasDataRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    setHydrated(true);
    mountedRef.current = true;
    return (): void => {
      mountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async (isManual = false): Promise<void> => {
    try {
      if (isManual || hasDataRef.current) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const response = await fetch("/api/alchm-quantities/planetary", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Unable to load planetary placements (HTTP ${response.status})`);
      }
      const result = await readJson(response, parsePlanetaryContributionsResponse);
      if (!mountedRef.current) return;
      hasDataRef.current = result.planets.length > 0;
      setData(result);
      setError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load planetary placements");
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchData(false).catch(() => {});
    const interval = window.setInterval(() => {
      fetchData(false).catch(() => {});
    }, 60_000);
    return (): void => {
      window.clearInterval(interval);
    };
  }, [fetchData]);

  // Immediate fallback from AlchemicalContext when API response hasn't landed yet
  const fallbackFromContext = useMemo((): {
    planets: PlanetaryContributionData[];
    isDiurnal: boolean;
    timestamp: string | null;
    isFallback: boolean;
  } | null => {
    if (!hydrated || !alch?.planetaryPositions) return null;
    const isDiurnal = alch.isDaytime ?? true;
    const rows: PlanetaryContributionData[] = [];
    for (const planetName of PLANET_ORDER) {
      const pos = alch.planetaryPositions[planetName];
      if (!pos?.sign) continue;
      const esms = lookupPlanetaryAlchemy(planetName);
      if (!esms) continue;
      const signEl = lookupSignElement(pos.sign);
      const deg = typeof pos.degree === "number" && Number.isFinite(pos.degree) ? pos.degree : 0;
      const rawMin =
        typeof pos.minute === "number" && Number.isFinite(pos.minute)
          ? pos.minute
          : typeof pos.minutes === "number" && Number.isFinite(pos.minutes)
            ? pos.minutes
            : Math.floor((((deg % 1) + 1) % 1) * 60);
      const exactLongitude = resolvePlanetLongitude({
        sign: pos.sign,
        degree: deg,
        minute: rawMin,
        ...(pos.exactLongitude !== undefined ? { exactLongitude: pos.exactLongitude } : {}),
      });
      const row: PlanetaryContributionData = {
        name: planetName,
        position: {
          sign: pos.sign.toLowerCase(),
          degree: Math.floor(((deg % 30) + 30) % 30),
          minute: Math.max(0, Math.min(59, Math.floor(rawMin))),
          exactLongitude,
          isRetrograde: Boolean(pos.isRetrograde),
        },
        esms: {
          Spirit: esms.Spirit,
          Essence: esms.Essence,
          Matter: esms.Matter,
          Substance: esms.Substance,
        },
        ...(signEl ? { signElement: signEl } : {}),
        sectElement: getPlanetarySectElement(planetName, isDiurnal),
        signQuality: getZodiacQuality(pos.sign),
        transition: {
          nextSign: "",
          estimatedDate: "",
          daysUntil: 0,
          direction: pos.isRetrograde ? "retrograde" : "forward",
        },
      };
      rows.push(row);
    }
    if (rows.length === 0) return null;
    return {
      planets: rows,
      isDiurnal,
      timestamp: null,
      isFallback: true,
    };
  }, [hydrated, alch?.planetaryPositions, alch?.isDaytime]);

  const effectiveSource = useMemo(
    () =>
      data
        ? {
            planets: data.planets,
            isDiurnal: data.isDiurnal,
            timestamp: data.timestamp,
            isFallback: false,
          }
        : fallbackFromContext,
    [data, fallbackFromContext],
  );

  const effectiveIsDiurnal = effectiveSource?.isDiurnal ?? true;

  const enrichedRows = useMemo((): EnrichedPlanetRow[] => {
    if (!effectiveSource) return [];
    const sect = effectiveSource.isDiurnal ? "diurnal" : "nocturnal";
    return effectiveSource.planets.map((planet) => {
      const signEl = isElementName(planet.signElement)
        ? planet.signElement
        : lookupSignElement(planet.position.sign);
      const sectEl = isElementName(planet.sectElement) ? planet.sectElement : null;
      const longitude = resolvePlanetLongitude(planet.position);
      const folds = isManifestPlanet(planet.name)
        ? dignityFoldsAtLongitude(planet.name, longitude, sect)
        : null;
      const dignityType: LegacyDignityType = folds ? toLegacyDignityType(folds) : "Neutral";
      return {
        data: planet,
        signElement: signEl,
        sectElement: sectEl,
        zodiacGlyph: getZodiacGlyph(toChartZodiacSign(planet.position.sign)),
        degMinText: formatDegMin(planet.position.degree, planet.position.minute),
        longitude,
        dignityType,
        dignityFolds: folds,
        hasTransition: planet.transition.nextSign.trim().length > 0 && planet.transition.daysUntil > 0,
      };
    });
  }, [effectiveSource]);

  const positionsMap = useMemo((): Record<string, PlanetaryPosition> => {
    const map: Record<string, PlanetaryPosition> = {};
    for (const row of enrichedRows) {
      map[row.data.name] = {
        sign: row.data.position.sign,
        degree: row.data.position.degree,
        minute: row.data.position.minute,
        exactLongitude: row.longitude,
        isRetrograde: row.data.position.isRetrograde,
        ...(row.signElement ? { element: row.signElement } : {}),
        dignity: row.dignityType,
      };
    }
    return map;
  }, [enrichedRows]);

  const majorAspects = useMemo((): PlanetaryAspect[] => {
    const input: Record<string, PlanetaryPositionData> = {};
    for (const row of enrichedRows) {
      input[row.data.name] = {
        sign: row.data.position.sign,
        degree: row.data.position.degree,
        exactLongitude: row.longitude,
        isRetrograde: row.data.position.isRetrograde,
      };
    }
    const rawAspects = calculateComprehensiveAspects(input);
    const out: PlanetaryAspect[] = [];
    for (const a of rawAspects) {
      if (!isCelestialAspectType(a.type)) continue;
      out.push({
        planet1: a.planet1,
        planet2: a.planet2,
        type: a.type,
        orb: a.orb,
        strength: a.strength,
        ...(a.influence !== undefined ? { influence: a.influence } : {}),
      });
    }
    return out;
  }, [enrichedRows]);

  const elementCounts = useMemo((): Record<ElementName, number> => {
    const counts: Record<ElementName, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    for (const row of enrichedRows) {
      if (row.signElement) {
        counts[row.signElement] += 1;
      }
    }
    return counts;
  }, [enrichedRows]);

  const dominantElement = useMemo((): ElementName => {
    let best: ElementName = "Fire";
    let max = -1;
    for (const el of ELEMENT_ORDER) {
      if (elementCounts[el] > max) {
        max = elementCounts[el];
        best = el;
      }
    }
    return best;
  }, [elementCounts]);

  const retrogradeRows = useMemo(
    () => enrichedRows.filter((row) => row.data.position.isRetrograde),
    [enrichedRows],
  );

  const filteredRows = useMemo(() => {
    if (filter === "all") return enrichedRows;
    if (filter === "retrograde") return retrogradeRows;
    return enrichedRows.filter((row) => row.signElement === filter);
  }, [enrichedRows, filter, retrogradeRows]);

  const sunRow = enrichedRows.find((r) => r.data.name === "Sun") ?? null;
  const moonRow = enrichedRows.find((r) => r.data.name === "Moon") ?? null;
  const inspectedRow =
    enrichedRows.find((r) => r.data.name === selectedPlanet) ??
    sunRow ??
    enrichedRows[0] ??
    null;

  const inspectedAspects = useMemo(() => {
    if (!inspectedRow) return [];
    const target = inspectedRow.data.name;
    return majorAspects
      .filter((a) => a.planet1 === target || a.planet2 === target)
      .slice(0, 6);
  }, [inspectedRow, majorAspects]);

  if (loading && enrichedRows.length === 0) {
    return (
      <div className="alchm-panel" style={{ padding: 24 }}>
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }} />
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-5 h-80 rounded-2xl" style={{ background: "rgba(255,255,255,0.04)" }} />
            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-28 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && enrichedRows.length === 0) {
    return (
      <div
        className="alchm-panel"
        style={{
          padding: 20,
          borderColor: "rgba(248,113,113,0.35)",
          background: "rgba(248,113,113,0.08)",
        }}
      >
        <p style={{ color: "#fca5a5", fontSize: 13, margin: "0 0 12px" }}>{error}</p>
        <button
          type="button"
          className="alchm-btn"
          onClick={() => {
            fetchData(true).catch(() => {});
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (enrichedRows.length === 0) {
    return (
      <div className="alchm-panel" style={{ padding: 24, textAlign: "center" }}>
        <p style={{ color: "var(--fg-mute)", fontSize: 13, margin: 0 }}>
          No live planetary placement data is available right now.
        </p>
      </div>
    );
  }

  const totalPlanets = enrichedRows.length;
  const updatedTimeText =
    hydrated && effectiveSource?.timestamp
      ? new Date(effectiveSource.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "Live";

  return (
    <div className="space-y-5">
      <style>{`
        .pcp-table-wrap {
          overflow: auto;
          max-inline-size: 100%;
          max-block-size: min(560px, 75vh);
          container: pcp-ledger / inline-size;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: rgba(7, 6, 11, 0.55);
        }
        .pcp-table-wrap:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
          border-color: var(--accent);
        }
        .pcp-table tbody tr:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: -2px;
        }
        .pcp-cell-val {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          flex-wrap: wrap;
        }
        .pcp-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          font-size: 12px;
        }
        .pcp-table thead {
          position: sticky;
          inset-block-start: 0;
          z-index: 2;
          background: #120f1c;
        }
        .pcp-table th {
          text-align: left;
          padding: 10px 12px;
          border-bottom: 1px solid var(--line-hi);
          color: var(--fg-mute);
          font-family: var(--f-mono);
          font-size: 10px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          font-weight: 500;
          white-space: nowrap;
        }
        .pcp-table tbody th {
          position: sticky;
          inset-inline-start: 0;
          z-index: 1;
          background: #0d0a16;
          padding: 10px 12px;
          border-bottom: 1px solid var(--line);
          color: var(--fg);
          font-family: var(--f-body);
          font-size: 12.5px;
          font-weight: 600;
          letter-spacing: 0;
          text-transform: none;
        }
        .pcp-table tbody td {
          padding: 10px 12px;
          border-bottom: 1px solid var(--line);
          color: var(--fg-dim);
          vertical-align: middle;
          white-space: nowrap;
        }
        .pcp-table tbody tr {
          cursor: pointer;
          transition: background 140ms ease;
        }
        .pcp-table tbody tr:hover td,
        .pcp-table tbody tr:hover th {
          background: rgba(255, 255, 255, 0.045);
        }
        .pcp-table tbody tr[data-selected="true"] td,
        .pcp-table tbody tr[data-selected="true"] th {
          background: color-mix(in oklch, var(--accent), transparent 88%);
        }
        @container pcp-ledger (width < 640px) {
          .pcp-table,
          .pcp-table thead,
          .pcp-table tbody,
          .pcp-table tr,
          .pcp-table th,
          .pcp-table td {
            display: block;
          }
          .pcp-table thead {
            display: none;
          }
          .pcp-table tbody tr {
            margin: 10px;
            border: 1px solid var(--line);
            border-radius: 10px;
            overflow: hidden;
          }
          .pcp-table tbody th {
            position: static;
            background: #141122;
            border-bottom: 1px solid var(--line);
          }
          .pcp-table tbody td {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            white-space: normal;
            border-bottom: 1px solid rgba(255,255,255,0.04);
          }
          .pcp-table tbody td .pcp-cell-val {
            justify-content: flex-end;
            text-align: right;
          }
          .pcp-table tbody td::before {
            font-family: var(--f-mono);
            font-size: 9.5px;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--fg-mute);
          }
          .pcp-table tbody td:nth-child(2)::before { content: "Sign & Degree"; }
          .pcp-table tbody td:nth-child(3)::before { content: "Motion"; }
          .pcp-table tbody td:nth-child(4)::before { content: "Elements"; }
          .pcp-table tbody td:nth-child(5)::before { content: "Dignity"; }
          .pcp-table tbody td:nth-child(6)::before { content: "ESMS"; }
          .pcp-table tbody td:nth-child(7)::before { content: "Next Ingress"; }
        }
      `}</style>

      {/* Non-blocking warning if refresh failed while showing cached/fallback data */}
      {error && (
        <div
          className="t-mono"
          style={{
            fontSize: 10.5,
            color: "#fcd34d",
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid rgba(245,158,11,0.3)",
            background: "rgba(245,158,11,0.08)",
          }}
        >
          Showing last available placements — refresh failed ({error})
        </div>
      )}

      {/* 1. Explicit Sky Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {/* Sun Now */}
        <button
          type="button"
          onClick={() => sunRow && setSelectedPlanet("Sun")}
          className="text-left rounded-xl p-3.5 transition"
          style={{
            background: "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(255,255,255,0.02))",
            border:
              selectedPlanet === "Sun"
                ? "1px solid rgba(245,158,11,0.55)"
                : "1px solid var(--line)",
            cursor: "pointer",
          }}
        >
          <div className="t-tag" style={{ color: "#fcd34d" }}>
            ☉ Sun Now
          </div>
          {sunRow ? (
            <>
              <div style={{ fontSize: 17, fontWeight: 700, color: "var(--fg)", marginTop: 4 }}>
                <span style={{ color: sunRow.signElement ? getElementColor(sunRow.signElement) : "#fcd34d", marginRight: 5 }}>
                  {sunRow.zodiacGlyph}
                </span>
                {capitalizeFirstLetter(sunRow.data.position.sign)}
              </div>
              <div className="t-mono" style={{ fontSize: 11.5, color: "var(--fg-dim)", marginTop: 2 }}>
                {sunRow.degMinText}
              </div>
            </>
          ) : (
            <div className="t-mono" style={{ fontSize: 12, color: "var(--fg-mute)", marginTop: 6 }}>—</div>
          )}
        </button>

        {/* Moon Now */}
        <button
          type="button"
          onClick={() => moonRow && setSelectedPlanet("Moon")}
          className="text-left rounded-xl p-3.5 transition"
          style={{
            background: "linear-gradient(135deg, rgba(214,207,232,0.10), rgba(255,255,255,0.02))",
            border:
              selectedPlanet === "Moon"
                ? "1px solid rgba(214,207,232,0.55)"
                : "1px solid var(--line)",
            cursor: "pointer",
          }}
        >
          <div className="t-tag" style={{ color: "#d6cfe8" }}>
            ☽ Moon Now
          </div>
          {moonRow ? (
            <>
              <div style={{ fontSize: 17, fontWeight: 700, color: "var(--fg)", marginTop: 4 }}>
                <span style={{ color: moonRow.signElement ? getElementColor(moonRow.signElement) : "#d6cfe8", marginRight: 5 }}>
                  {moonRow.zodiacGlyph}
                </span>
                {capitalizeFirstLetter(moonRow.data.position.sign)}
              </div>
              <div className="t-mono" style={{ fontSize: 11.5, color: "var(--fg-dim)", marginTop: 2 }}>
                {moonRow.degMinText}
              </div>
            </>
          ) : (
            <div className="t-mono" style={{ fontSize: 12, color: "var(--fg-mute)", marginTop: 6 }}>—</div>
          )}
        </button>

        {/* Sect */}
        <div
          className="rounded-xl p-3.5"
          style={{
            background: effectiveIsDiurnal
              ? "linear-gradient(135deg, rgba(251,191,36,0.08), rgba(255,255,255,0.015))"
              : "linear-gradient(135deg, rgba(129,140,248,0.10), rgba(255,255,255,0.015))",
            border: "1px solid var(--line)",
          }}
        >
          <div className="t-tag">Chart Sect</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: effectiveIsDiurnal ? "#fcd34d" : "#a5b4fc", marginTop: 4 }}>
            {effectiveIsDiurnal ? "☀ Day Sect" : "☾ Night Sect"}
          </div>
          <div className="t-mono" style={{ fontSize: 10.5, color: "var(--fg-mute)", marginTop: 2 }}>
            {effectiveIsDiurnal ? "Diurnal rulerships" : "Nocturnal rulerships"}
          </div>
        </div>

        {/* Dominant Sky Element + 4-element bar */}
        <div
          className="rounded-xl p-3.5"
          style={{
            background: "rgba(255,255,255,0.025)",
            border: "1px solid var(--line)",
          }}
        >
          <div className="t-tag">Elemental Sky</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: getElementColor(dominantElement), marginTop: 4 }}>
            {dominantElement} ({elementCounts[dominantElement]}/{totalPlanets})
          </div>
          <div
            aria-label={`Element distribution: Fire ${elementCounts.Fire}, Earth ${elementCounts.Earth}, Air ${elementCounts.Air}, Water ${elementCounts.Water}`}
            style={{
              display: "flex",
              height: 6,
              borderRadius: 999,
              overflow: "hidden",
              background: "rgba(255,255,255,0.06)",
              marginTop: 7,
              gap: 1,
            }}
          >
            {ELEMENT_ORDER.map((el) => {
              const pct = totalPlanets > 0 ? (elementCounts[el] / totalPlanets) * 100 : 0;
              if (pct <= 0) return null;
              return (
                <span
                  key={el}
                  title={`${el}: ${elementCounts[el]} planets`}
                  style={{ width: `${pct}%`, background: getElementColor(el), display: "block" }}
                />
              );
            })}
          </div>
          <div className="t-mono" style={{ fontSize: 9.5, color: "var(--fg-mute)", marginTop: 5, display: "flex", gap: 6, flexWrap: "wrap" }}>
            {ELEMENT_ORDER.map((el) => (
              <span key={el} style={{ color: getElementColor(el) }}>
                {el[0]}:{elementCounts[el]}
              </span>
            ))}
          </div>
        </div>

        {/* Retrograde Watch */}
        <button
          type="button"
          onClick={() => {
            if (retrogradeRows.length > 0) {
              setFilter((prev) => (prev === "retrograde" ? "all" : "retrograde"));
            }
          }}
          className="col-span-2 md:col-span-2 xl:col-span-1 text-left rounded-xl p-3.5 transition"
          style={{
            background:
              retrogradeRows.length > 0
                ? "linear-gradient(135deg, rgba(251,113,133,0.10), rgba(255,255,255,0.015))"
                : "rgba(255,255,255,0.025)",
            border:
              filter === "retrograde"
                ? "1px solid rgba(251,113,133,0.55)"
                : "1px solid var(--line)",
            cursor: retrogradeRows.length > 0 ? "pointer" : "default",
          }}
        >
          <div className="t-tag" style={{ color: retrogradeRows.length > 0 ? "#fda4af" : "var(--fg-mute)" }}>
            {`${getRetrogradeSymbol()} Motion Watch`}
          </div>
          {retrogradeRows.length > 0 ? (
            <>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fda4af", marginTop: 4 }}>
                {`${retrogradeRows.length} Retrograde`}
              </div>
              <div className="t-mono" style={{ fontSize: 10.5, color: "var(--fg-dim)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {retrogradeRows.map((r) => `${planetGlyph(r.data.name)} ${r.data.name}`).join(" · ")}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#6ee7b7", marginTop: 4 }}>
                {`All ${totalPlanets} Direct`}
              </div>
              <div className="t-mono" style={{ fontSize: 10.5, color: "var(--fg-mute)", marginTop: 2 }}>
                No active retrogrades
              </div>
            </>
          )}
        </button>
      </div>

      {/* 2. Toolbar: Filters + View Toggle + Chart Options + Refresh */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3"
        style={{ borderBottom: "1px solid var(--line)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter placements by element or motion">
          <button
            type="button"
            onClick={() => setFilter("all")}
            aria-pressed={filter === "all"}
            className={`alchm-chip ${filter === "all" ? "alchm-chip-active" : ""}`}
            style={{ cursor: "pointer" }}
          >
            {`All (${totalPlanets})`}
          </button>
          {ELEMENT_ORDER.map((el) => {
            const active = filter === el;
            const color = getElementColor(el);
            return (
              <button
                key={el}
                type="button"
                onClick={() => setFilter(el)}
                aria-pressed={active}
                className="alchm-chip"
                style={{
                  cursor: "pointer",
                  color: active ? color : "var(--fg-dim)",
                  borderColor: active ? color : "var(--line)",
                  background: active ? `color-mix(in srgb, ${color} 16%, transparent)` : "rgba(255,255,255,0.03)",
                }}
              >
                {`${el} (${elementCounts[el]})`}
              </button>
            );
          })}
          {retrogradeRows.length > 0 && (
            <button
              type="button"
              onClick={() => setFilter("retrograde")}
              aria-pressed={filter === "retrograde"}
              className="alchm-chip"
              style={{
                cursor: "pointer",
                color: filter === "retrograde" ? "#fda4af" : "var(--fg-dim)",
                borderColor: filter === "retrograde" ? "rgba(251,113,133,0.6)" : "var(--line)",
                background: filter === "retrograde" ? "rgba(251,113,133,0.16)" : "rgba(255,255,255,0.03)",
              }}
            >
              {`${getRetrogradeSymbol()} Retrograde (${retrogradeRows.length})`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {showWheel && (
            <div className="flex items-center gap-3 t-mono" style={{ fontSize: 10.5, color: "var(--fg-dim)" }}>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAspects}
                  onChange={(e) => setShowAspects(e.target.checked)}
                />
                <span>Aspects</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDegrees}
                  onChange={(e) => setShowDegrees(e.target.checked)}
                />
                <span>Degrees</span>
              </label>
            </div>
          )}

          {/* View Switcher */}
          <div
            role="group"
            aria-label="Placements view"
            style={{
              display: "inline-flex",
              padding: 3,
              borderRadius: 8,
              border: "1px solid var(--line)",
              background: "rgba(255,255,255,0.025)",
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-pressed={viewMode === "cards"}
              className="t-mono"
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                fontSize: 10,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                background: viewMode === "cards" ? "rgba(255,255,255,0.11)" : "transparent",
                color: viewMode === "cards" ? "var(--fg)" : "var(--fg-mute)",
              }}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className="t-mono"
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                fontSize: 10,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                background: viewMode === "table" ? "rgba(255,255,255,0.11)" : "transparent",
                color: viewMode === "table" ? "var(--fg)" : "var(--fg-mute)",
              }}
            >
              Ledger
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              fetchData(true).catch(() => {});
            }}
            disabled={refreshing}
            className="alchm-chip"
            style={{ cursor: refreshing ? "wait" : "pointer", color: "var(--fg-dim)" }}
            aria-label="Refresh current planetary placements"
          >
            {refreshing ? "Updating…" : "Refresh"}
          </button>

          <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
            {updatedTimeText}
          </span>
        </div>
      </div>

      {/* Note distinguishing sign elements from planetary ESMS quantities */}
      <div className="flex flex-wrap items-center justify-between gap-2 t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
        <div className="flex flex-wrap items-center gap-3">
          <span style={{ letterSpacing: "0.12em", textTransform: "uppercase" }}>Planetary quantities:</span>
          {ESMS_META.map((item) => (
            <span key={item.key} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <span style={{ color: item.color, fontSize: 12 }}>{item.glyph}</span>
              <span>{item.key}</span>
            </span>
          ))}
        </div>
        <span>Sign elements come from zodiac signs; sect elements follow day/night rulership.</span>
      </div>

      {/* 3. Main Split Grid: Interactive Wheel + Roster */}
      <div className={showWheel ? "grid grid-cols-1 xl:grid-cols-12 gap-6 items-start" : ""}>
        {showWheel && (
          <div className="xl:col-span-5 space-y-4">
            <div
              className="rounded-2xl p-4 flex flex-col items-center"
              style={{
                background: "radial-gradient(circle at 50% 45%, rgba(139,92,246,0.08), rgba(7,6,11,0.7))",
                border: "1px solid var(--line)",
              }}
            >
              <PlanetaryChart
                positions={positionsMap}
                aspects={majorAspects}
                size={440}
                showAspects={showAspects}
                showDegrees={showDegrees}
                selectedPlanet={selectedPlanet}
                onSelectPlanet={setSelectedPlanet}
                isDiurnal={effectiveIsDiurnal}
              />
              <p className="t-mono" style={{ fontSize: 9.5, color: "var(--fg-mute)", margin: "10px 0 0", textAlign: "center" }}>
                Click or focus any planet medallion to spotlight its aspects and exact placement.
              </p>
            </div>

            {/* Selected Planet Inspector Card */}
            {inspectedRow && (
              <div
                className="rounded-2xl p-4 space-y-3"
                style={{
                  background: "rgba(255,255,255,0.025)",
                  border: `1px solid color-mix(in srgb, ${planetColor(inspectedRow.data.name)} 35%, transparent)`,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="t-tag" style={{ color: planetColor(inspectedRow.data.name) }}>
                      Selected Placement
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--fg)", marginTop: 3 }}>
                      <span style={{ color: planetColor(inspectedRow.data.name), marginRight: 6 }}>
                        {planetGlyph(inspectedRow.data.name)}
                      </span>
                      {inspectedRow.data.name} in{" "}
                      <span style={{ color: inspectedRow.signElement ? getElementColor(inspectedRow.signElement) : "var(--fg)" }}>
                        {inspectedRow.zodiacGlyph} {capitalizeFirstLetter(inspectedRow.data.position.sign)}
                      </span>
                    </div>
                    <div className="t-mono" style={{ fontSize: 11.5, color: "var(--fg-dim)", marginTop: 2 }}>
                      {`${inspectedRow.degMinText} (${inspectedRow.longitude.toFixed(2)}° ecliptic)`}
                      {inspectedRow.data.position.isRetrograde ? ` · ${getRetrogradeSymbol()} Retrograde` : " · Direct"}
                    </div>
                  </div>
                  {inspectedRow.dignityFolds && (
                    <span
                      className="t-mono"
                      style={{
                        fontSize: 10,
                        padding: "3px 8px",
                        borderRadius: 999,
                        color: dignityBadgeColors(inspectedRow.dignityType).text,
                        background: dignityBadgeColors(inspectedRow.dignityType).bg,
                        border: `1px solid ${dignityBadgeColors(inspectedRow.dignityType).border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {`${inspectedRow.dignityType} ×${inspectedRow.dignityFolds.multiplier.toFixed(2)}`}
                    </span>
                  )}
                </div>

                {inspectedRow.dignityFolds && (
                  <div className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
                    {formatActiveFolds(inspectedRow.dignityFolds) || "No essential dignity or debility fold active at this degree."}
                  </div>
                )}

                {inspectedAspects.length > 0 && (
                  <div>
                    <div className="t-tag" style={{ marginBottom: 6 }}>
                      {`Active Aspects (${inspectedAspects.length})`}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectedAspects.map((aspect) => {
                        const other =
                          aspect.planet1 === inspectedRow.data.name
                            ? aspect.planet2
                            : aspect.planet1;
                        const kind = aspect.type ?? aspect.aspectType ?? "conjunction";
                        const aspectColor = getAspectColor(kind);
                        return (
                          <button
                            key={`${aspect.planet1}-${aspect.planet2}-${kind}`}
                            type="button"
                            onClick={() => setSelectedPlanet(other)}
                            className="t-mono"
                            style={{
                              fontSize: 10,
                              padding: "3px 8px",
                              borderRadius: 999,
                              cursor: "pointer",
                              color: aspectColor,
                              background: `color-mix(in srgb, ${aspectColor} 12%, transparent)`,
                              border: `1px solid color-mix(in srgb, ${aspectColor} 32%, transparent)`,
                            }}
                          >
                            {`${ASPECT_GLYPHS[kind]} ${other} (${aspect.orb.toFixed(1)}°)`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {inspectedRow.hasTransition && (
                  <div className="t-mono" style={{ fontSize: 10.5, color: "var(--fg-dim)", paddingTop: 6, borderTop: "1px solid var(--line)" }}>
                    {`Next ingress: enters ${capitalizeFirstLetter(inspectedRow.data.transition.nextSign)} in ${formatTransitionTime(inspectedRow.data.transition.daysUntil)} (${formatTransitionDate(inspectedRow.data.transition.estimatedDate)})`}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Roster Column */}
        <div className={showWheel ? "xl:col-span-7" : ""}>
          {filteredRows.length === 0 ? (
            <div className="rounded-xl p-6 text-center" style={{ border: "1px solid var(--line)", background: "rgba(255,255,255,0.02)" }}>
              <p style={{ color: "var(--fg-mute)", fontSize: 13, margin: "0 0 10px" }}>
                No planets match the selected filter right now.
              </p>
              <button
                type="button"
                className="alchm-btn"
                onClick={() => setFilter("all")}
              >
                Show all planets
              </button>
            </div>
          ) : viewMode === "cards" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredRows.map((row) => {
                const { data: planet } = row;
                const isSelected = selectedPlanet === planet.name;
                const pColor = planetColor(planet.name);
                const digStyle = dignityBadgeColors(row.dignityType);
                const showDignityPill =
                  row.dignityFolds !== null &&
                  (row.dignityType !== "Neutral" || Math.abs(row.dignityFolds.multiplier - 1) >= 0.03);

                return (
                  <button
                    key={planet.name}
                    type="button"
                    onClick={() => setSelectedPlanet(planet.name)}
                    aria-pressed={isSelected}
                    className="text-left rounded-xl p-3.5 transition space-y-2.5"
                    style={{
                      background: isSelected
                        ? "linear-gradient(135deg, rgba(168,85,247,0.14), rgba(255,255,255,0.03))"
                        : "rgba(255,255,255,0.025)",
                      border: isSelected
                        ? `1px solid color-mix(in srgb, ${pColor} 65%, white 10%)`
                        : "1px solid var(--line)",
                      cursor: "pointer",
                    }}
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 14,
                            color: pColor,
                            background: `color-mix(in srgb, ${pColor} 14%, transparent)`,
                            border: `1px solid color-mix(in srgb, ${pColor} 35%, transparent)`,
                            flexShrink: 0,
                          }}
                        >
                          {planetGlyph(planet.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>
                              {planet.name}
                            </span>
                            {planet.position.isRetrograde && (
                              <span
                                className="t-mono"
                                style={{
                                  fontSize: 9,
                                  padding: "1px 5px",
                                  borderRadius: 4,
                                  color: "#fda4af",
                                  background: "rgba(251,113,133,0.14)",
                                  border: "1px solid rgba(251,113,133,0.34)",
                                }}
                              >
                                {`${getRetrogradeSymbol()} Rx`}
                              </span>
                            )}
                          </div>
                          <div className="t-mono" style={{ fontSize: 9.5, color: "var(--fg-mute)" }}>
                            {planet.signQuality}
                          </div>
                        </div>
                      </div>

                      {showDignityPill && row.dignityFolds && (
                        <span
                          className="t-mono"
                          style={{
                            fontSize: 9,
                            padding: "2px 6px",
                            borderRadius: 999,
                            color: digStyle.text,
                            background: digStyle.bg,
                            border: `1px solid ${digStyle.border}`,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {`${row.dignityType} ×${row.dignityFolds.multiplier.toFixed(2)}`}
                        </span>
                      )}
                    </div>

                    {/* Explicit Sign + Degree Headline */}
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <div style={{ fontSize: 18, fontWeight: 700, color: "var(--fg)" }}>
                        <span
                          style={{
                            color: row.signElement ? getElementColor(row.signElement) : "var(--fg-dim)",
                            marginRight: 6,
                          }}
                        >
                          {row.zodiacGlyph}
                        </span>
                        {capitalizeFirstLetter(planet.position.sign)}{" "}
                        <span className="t-mono" style={{ fontSize: 15, fontWeight: 600, color: "var(--fg)" }}>
                          {row.degMinText}
                        </span>
                      </div>
                      <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
                        {`${row.longitude.toFixed(2)}°`}
                      </span>
                    </div>

                    {/* Element pills + ESMS quantity contributions */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {row.signElement && (
                          <span
                            className="t-mono"
                            style={{
                              fontSize: 9.5,
                              padding: "2px 6px",
                              borderRadius: 5,
                              ...elementPillStyle(row.signElement),
                            }}
                          >
                            {`Sign: ${row.signElement}`}
                          </span>
                        )}
                        {row.sectElement && row.sectElement !== row.signElement && (
                          <span
                            className="t-mono"
                            style={{
                              fontSize: 9.5,
                              padding: "2px 6px",
                              borderRadius: 5,
                              ...elementPillStyle(row.sectElement),
                            }}
                          >
                            {`Sect: ${row.sectElement}`}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {ESMS_META.map((item) => {
                          const val = planet.esms[item.key];
                          if (!val || val <= 0) return null;
                          return (
                            <span
                              key={item.key}
                              title={`${item.key}: ${val}`}
                              className="t-mono"
                              style={{
                                fontSize: 10,
                                padding: "2px 5px",
                                borderRadius: 5,
                                color: item.color,
                                background: item.bg,
                                border: `1px solid ${item.border}`,
                              }}
                            >
                              {`${item.glyph} ${val}`}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer: Next ingress */}
                    {row.hasTransition && (
                      <div
                        className="t-mono"
                        style={{
                          fontSize: 10,
                          color: "var(--fg-mute)",
                          paddingTop: 6,
                          borderTop: "1px solid rgba(255,255,255,0.06)",
                        }}
                      >
                        {`→ Enters ${capitalizeFirstLetter(planet.transition.nextSign)} in ${formatTransitionTime(planet.transition.daysUntil)}`}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Current planetary placements ledger"
              className="pcp-table-wrap"
            >
              <table className="pcp-table">
                <thead>
                  <tr>
                    <th scope="col">Planet</th>
                    <th scope="col">Sign &amp; Degree</th>
                    <th scope="col">Motion</th>
                    <th scope="col">Elements</th>
                    <th scope="col">Dignity</th>
                    <th scope="col">ESMS</th>
                    <th scope="col">Next Ingress</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => {
                    const { data: planet } = row;
                    const isSelected = selectedPlanet === planet.name;
                    const digStyle = dignityBadgeColors(row.dignityType);
                    return (
                      <tr
                        key={planet.name}
                        data-selected={isSelected}
                        onClick={() => setSelectedPlanet(planet.name)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedPlanet(planet.name);
                          }
                        }}
                        tabIndex={0}
                      >
                        <th scope="row">
                          <span style={{ color: planetColor(planet.name), marginRight: 6 }}>
                            {planetGlyph(planet.name)}
                          </span>
                          {planet.name}
                        </th>
                        <td>
                          <span className="pcp-cell-val">
                            <span
                              style={{
                                color: row.signElement ? getElementColor(row.signElement) : "var(--fg)",
                                marginRight: 2,
                              }}
                            >
                              {row.zodiacGlyph}
                            </span>
                            <span style={{ color: "var(--fg)", fontWeight: 600 }}>
                              {capitalizeFirstLetter(planet.position.sign)}
                            </span>
                            <span className="t-mono" style={{ color: "var(--fg-dim)" }}>
                              {row.degMinText}
                            </span>
                          </span>
                        </td>
                        <td>
                          <span className="pcp-cell-val">
                            {planet.position.isRetrograde ? (
                              <span className="t-mono" style={{ color: "#fda4af", fontSize: 11 }}>
                                {`${getRetrogradeSymbol()} Rx`}
                              </span>
                            ) : (
                              <span className="t-mono" style={{ color: "#6ee7b7", fontSize: 11 }}>
                                Direct
                              </span>
                            )}
                          </span>
                        </td>
                        <td>
                          <span className="pcp-cell-val t-mono" style={{ fontSize: 10.5 }}>
                            {row.signElement ? (
                              <span style={{ color: getElementColor(row.signElement) }}>
                                {row.signElement}
                              </span>
                            ) : (
                              "—"
                            )}
                            {row.sectElement && row.sectElement !== row.signElement && (
                              <>
                                {" / "}
                                <span style={{ color: getElementColor(row.sectElement) }}>
                                  {row.sectElement}
                                </span>
                              </>
                            )}
                          </span>
                        </td>
                        <td>
                          <span className="pcp-cell-val">
                            {row.dignityFolds ? (
                              <span className="t-mono" style={{ fontSize: 10.5, color: digStyle.text }}>
                                {`${row.dignityType} ×${row.dignityFolds.multiplier.toFixed(2)}`}
                              </span>
                            ) : (
                              "—"
                            )}
                          </span>
                        </td>
                        <td>
                          <span className="pcp-cell-val t-mono" style={{ fontSize: 10.5 }}>
                            {ESMS_META.map((item) => {
                              const val = planet.esms[item.key];
                              if (!val || val <= 0) return null;
                              return (
                                <span key={item.key} style={{ color: item.color }} title={item.key}>
                                  {item.glyph}
                                </span>
                              );
                            })}
                          </span>
                        </td>
                        <td className="t-mono" style={{ fontSize: 10.5, color: "var(--fg-mute)" }}>
                          <span className="pcp-cell-val">
                            {row.hasTransition
                              ? `${capitalizeFirstLetter(planet.transition.nextSign)} · ${formatTransitionTime(planet.transition.daysUntil)}`
                              : "—"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 4. Quick Deep-Links Footer */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pt-3"
        style={{ borderTop: "1px solid var(--line)" }}
      >
        <Link
          href="/celestial-lab/mechanics"
          className="t-mono"
          style={{
            fontSize: 10.5,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--fg-dim)",
            textDecoration: "none",
          }}
        >
          Full Free-Body Mechanics →
        </Link>
        <Link
          href="/celestial-lab/current-chart"
          className="t-mono"
          style={{
            fontSize: 10.5,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--accent)",
            textDecoration: "none",
          }}
        >
          Compare Live Sky × My Natal Chart →
        </Link>
      </div>
    </div>
  );
}
