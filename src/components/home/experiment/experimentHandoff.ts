/**
 * One-click handoff URL builders from a Vas Hermeticum Vessel Experiment
 * into /kitchen-lab/simulator and /cosmic-recipe.
 * Zero `as`, zero `!`, zero `any`.
 *
 * @file src/components/home/experiment/experimentHandoff.ts
 */

import { getProtocolByAxis } from "./experimentProtocols";
import type { ExperimentSessionRecord } from "./experimentTypes";

export function resolveSimulatorMethodForExperiment(
  session: ExperimentSessionRecord,
): string {
  const { temperatureC, sealMode, humidityPct } = session.vesselState;
  if (sealMode === "hermetic_sealed" || sealMode === "pressure_regulated") {
    return "braising";
  }
  if (temperatureC >= 165 && humidityPct <= 35) return "pan_sear";
  if (sealMode === "vacuum_pumped" || temperatureC <= 82) return "poaching";
  if (humidityPct >= 88 && temperatureC >= 98) return "steaming";
  return "simmering";
}

export function buildSimulatorHandoffUrl(session: ExperimentSessionRecord): string {
  const params = new URLSearchParams();
  params.set("method", resolveSimulatorMethodForExperiment(session));
  const preset = getProtocolByAxis(session.catalystAxis);
  if (preset.sampleIngredients.length > 0) {
    params.set("ingredients", preset.sampleIngredients.join(","));
  }
  params.set("source", "vessel-experiment");
  params.set("expId", session.id);
  params.set("expTitle", session.title.slice(0, 72));
  params.set("tempC", String(Math.round(session.vesselState.temperatureC)));
  params.set("pressureKpa", String(Math.round(session.vesselState.pressureKpa)));
  return `/kitchen-lab/simulator?${params.toString()}`;
}

export function buildCosmicRecipeHandoffUrl(session: ExperimentSessionRecord): string {
  const params = new URLSearchParams();
  const preset = getProtocolByAxis(session.catalystAxis);
  const seal = (session.vesselState.sealMode ?? "open").replace(/_/g, " ");
  const chartPart = session.inceptionChart
    ? ` Sealed Inception Chart: ${session.inceptionChart.isDiurnal ? "Diurnal" : "Nocturnal"} ${session.inceptionChart.planetaryHour} hour, dominant sky axis ${session.inceptionChart.dominantSkyAxis}.`
    : "";
  const prompt = `Create a recipe for "${session.title}" tuned for ${session.catalystAxis} catalyst (${seal}, ${session.vesselState.temperatureC}°C, ${session.vesselState.pressureKpa} kPa, ${session.vesselState.humidityPct}% RH). Hypothesis: ${session.hypothesis}.${chartPart}`;
  params.set("prompt", prompt.slice(0, 480));
  if (preset.sampleIngredients.length > 0) {
    params.set("ingredients", preset.sampleIngredients.join(", "));
  }
  params.set("experimentId", session.id);
  return `/cosmic-recipe?${params.toString()}`;
}
