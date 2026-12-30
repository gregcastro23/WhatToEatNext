"use client";

/**
 * Interactive half of the planetary-chart page: the chart wheel with
 * date/location controls, live positions table, and alchemical/kinetics
 * displays. The page shell (server) renders the free-body-diagram grid from
 * per-request data; this component keeps the exploratory tooling.
 */

import dynamic from "next/dynamic";
import React, { useState } from "react";
import AlchemicalDisplay from "@/components/AlchemicalDisplay";
import KineticsDisplay from "@/components/KineticsDisplay";
import PlanetaryChartControls from "@/components/PlanetaryChartControls";
import { planetColor, planetGlyph } from "@/components/ui/alchm/planetColors";
import { useChartData } from "@/hooks/useChartData";
import {
  getRetrogradeSymbol,
  getZodiacGlyph,
  toChartZodiacSign,
} from "@/utils/chartRendering";

const PlanetaryChart = dynamic(() => import("@/components/PlanetaryChart"), {
  ssr: false,
});

export default function PlanetaryChartClient(): React.JSX.Element {
  const [dateTime, setDateTime] = useState<Date | undefined>(undefined);
  const [location, setLocation] = useState({
    latitude: 40.7128,
    longitude: -74.006,
  });
  const [zodiacSystem, setZodiacSystem] = useState<"tropical" | "sidereal">(
    "tropical",
  );
  const [showAspects, setShowAspects] = useState(true);
  const [showDegrees, setShowDegrees] = useState(true);
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);

  const chartData = useChartData({
    dateTime,
    location,
    zodiacSystem,
    autoRefresh: !dateTime, // Auto-refresh only when using current moment
    refreshInterval: 60000, // 1 minute
  });

  const {
    positions,
    aspects,
    alchemical,
    kinetics,
    timestamp,
    isLoading,
    error,
    refetch,
  } = chartData;

  return (
    <div className="max-w-7xl mx-auto">
      {timestamp && (
        <p className="text-sm text-gray-400 mb-4 text-center">
          Interactive chart calculated for: {new Date(timestamp).toLocaleString()}
        </p>
      )}

      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
          <p className="text-red-300">
            <strong>Error:</strong> {error}
          </p>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Controls */}
        <div className="lg:col-span-1 space-y-6">
          <PlanetaryChartControls
            onDateTimeChange={setDateTime}
            onLocationChange={setLocation}
            onZodiacSystemChange={setZodiacSystem}
            onRefresh={refetch}
            {...(dateTime ? { currentDateTime: dateTime } : {})}
            currentLocation={location}
            currentZodiacSystem={zodiacSystem}
            isLoading={isLoading}
          />

          {/* Chart Options */}
          <div className="p-4 bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-lg border border-blue-500/30">
            <h3 className="text-lg font-semibold text-blue-300 mb-3">
              Chart Options
            </h3>

            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAspects}
                  onChange={(e) => setShowAspects(e.target.checked)}
                  className="w-4 h-4 rounded border-blue-500/50 bg-blue-900/30 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300">Show Aspects</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDegrees}
                  onChange={(e) => setShowDegrees(e.target.checked)}
                  className="w-4 h-4 rounded border-blue-500/50 bg-blue-900/30 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300">Show Degrees</span>
              </label>
            </div>
          </div>

          {/* Aspect Legend */}
          {showAspects && aspects && aspects.length > 0 && (
            <div className="p-4 bg-gradient-to-br from-green-900/20 to-teal-900/20 rounded-lg border border-green-500/30">
              <h3 className="text-lg font-semibold text-green-300 mb-3">
                Active Aspects ({aspects.length})
              </h3>

              <div className="space-y-1 max-h-64 overflow-y-auto">
                {aspects.map((aspect, index) => (
                  <div
                    key={index}
                    className="text-xs text-gray-300 py-1 px-2 bg-green-900/20 rounded"
                  >
                    <span className="font-semibold">{aspect.planet1}</span>{" "}
                    <span className="text-green-400">{aspect.type}</span>{" "}
                    <span className="font-semibold">{aspect.planet2}</span>
                    {aspect.orb !== undefined && (
                      <span className="text-gray-500 ml-2">
                        ({aspect.orb.toFixed(2)}°)
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Center Column: Chart Visualization */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 bg-gradient-to-br from-indigo-900/20 to-purple-900/20 rounded-lg border border-indigo-500/30">
            {isLoading && !positions ? (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-500 mx-auto mb-4" />
                  <p className="text-gray-300">
                    Calculating planetary positions...
                  </p>
                </div>
              </div>
            ) : positions ? (
              <div className="flex justify-center">
                <PlanetaryChart
                  positions={positions}
                  aspects={showAspects ? aspects : []}
                  size={600}
                  showAspects={showAspects}
                  showDegrees={showDegrees}
                  selectedPlanet={selectedPlanet}
                  onSelectPlanet={setSelectedPlanet}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-96">
                <p className="text-gray-400 italic">
                  No chart data available
                </p>
              </div>
            )}
          </div>

          {/* Current Planetary Placements */}
          {positions && (
            <div className="alchm-panel p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <h3 className="text-xl font-bold" style={{ color: "var(--fg)" }}>
                  Current Planetary Placements
                </h3>
                <span className="t-mono text-xs" style={{ color: "var(--fg-mute)" }}>
                  Click any planet to spotlight it on the wheel
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(positions).map(([planet, position]) => {
                  const degInt = Math.floor(((position.degree % 30) + 30) % 30);
                  const rawMin = position.minute ?? position.minutes ?? (((position.degree % 1) + 1) % 1) * 60;
                  const minInt = Math.max(0, Math.min(59, Math.floor(Number.isFinite(rawMin) ? rawMin : 0)));
                  const pColor = planetColor(planet);
                  const isSelected = selectedPlanet === planet;
                  return (
                    <button
                      key={planet}
                      type="button"
                      onClick={() => setSelectedPlanet((prev) => (prev === planet ? null : planet))}
                      aria-pressed={isSelected}
                      className="text-left p-3.5 rounded-xl transition"
                      style={{
                        background: isSelected ? "rgba(168,85,247,0.12)" : "rgba(255,255,255,0.03)",
                        border: isSelected ? `1px solid color-mix(in srgb, ${pColor} 65%, white 10%)` : "1px solid var(--line)",
                        cursor: "pointer",
                      }}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-semibold flex items-center gap-2" style={{ color: pColor }}>
                          <span>{planetGlyph(planet)}</span>
                          <span>{planet}</span>
                        </span>
                        {position.isRetrograde && (
                          <span className="t-mono text-[10px] px-1.5 py-0.5 rounded" style={{ color: "#fda4af", background: "rgba(251,113,133,0.14)", border: "1px solid rgba(251,113,133,0.34)" }}>
                            {`${getRetrogradeSymbol()} Rx`}
                          </span>
                        )}
                      </div>
                      <div className="text-base font-semibold capitalize mt-1.5" style={{ color: "var(--fg)" }}>
                        <span className="mr-1.5" style={{ color: "var(--accent-2)" }}>{getZodiacGlyph(toChartZodiacSign(position.sign))}</span>
                        {position.sign}{" "}
                        <span className="t-mono text-sm" style={{ color: "var(--fg-dim)" }}>{`${String(degInt).padStart(2, "0")}°${String(minInt).padStart(2, "0")}′`}</span>
                      </div>
                      <div className="t-mono text-[11px] mt-0.5" style={{ color: "var(--fg-mute)" }}>
                        {`Ecliptic: ${(position.exactLongitude ?? 0).toFixed(2)}°`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Alchemical Display */}
          <AlchemicalDisplay alchemical={alchemical} isLoading={isLoading} />

          {/* Kinetics Display */}
          <KineticsDisplay kinetics={kinetics} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}
