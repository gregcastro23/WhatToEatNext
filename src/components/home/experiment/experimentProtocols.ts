/**
 * Curated ESMS-aligned cooking experiment protocols, dynamic 4-stage
 * procedure generation from real IAPWS-IF97 + vessel telemetry, and
 * Markdown lab dossier formatting.
 */

import type { VesselDerived } from "@/data/cooking/vessels";
import type { VesselReading } from "@/lib/cooking/thermoVessel";
import type { VesselState } from "@/lib/cooking/vesselState";
import type { TransformationState } from "@/utils/cauldronTransformation";
import type {
  EsmsCatalystAxis,
  ExperimentProcedureStep,
  ExperimentSessionRecord,
} from "./experimentTypes";

export interface EsmsCatalystMeta {
  readonly symbol: string;
  readonly tagline: string;
  readonly culinaryPromise: string;
  readonly sensoryLabel: string;
  readonly accentHex: string;
  readonly borderClass: string;
  readonly bgClass: string;
}

export const ESMS_CATALYST_META: Record<EsmsCatalystAxis, EsmsCatalystMeta> = {
  Spirit: {
    symbol: "🝇",
    tagline: "Volatile Lift & Aromatic Clarity",
    culinaryPromise: "Low-pressure capture of floral esters, citrus oils, and delicate terpenes.",
    sensoryLabel: "Aromatic Lift",
    accentHex: "#fbbf24",
    borderClass: "border-amber-400/40",
    bgClass: "bg-amber-400/10",
  },
  Essence: {
    symbol: "🝑",
    tagline: "Sub-Boiling Infusion & Emulsion",
    culinaryPromise: "Gentle aqueous extraction that preserves silkiness without turbulent rupture.",
    sensoryLabel: "Infusion & Emulsion",
    accentHex: "#60a5fa",
    borderClass: "border-sky-400/40",
    bgClass: "bg-sky-400/10",
  },
  Matter: {
    symbol: "🝙",
    tagline: "Collagen Structure & Reflux Body",
    culinaryPromise: "Pressurized closed-loop hydrolysis turning tough connective tissue into gelatin.",
    sensoryLabel: "Texture & Body",
    accentHex: "#34d399",
    borderClass: "border-emerald-400/40",
    bgClass: "bg-emerald-400/10",
  },
  Substance: {
    symbol: "🝉",
    tagline: "Maillard Fond & Viscous Glaze",
    culinaryPromise: "Dry high-heat browning followed by open reduction into savory depth.",
    sensoryLabel: "Maillard & Glaze",
    accentHex: "#c084fc",
    borderClass: "border-purple-400/40",
    bgClass: "bg-purple-400/10",
  },
};

export interface ExperimentProtocolPreset {
  readonly id: string;
  readonly catalystAxis: EsmsCatalystAxis;
  readonly vesselId: string;
  readonly defaultTitle: string;
  readonly hypothesis: string;
  readonly sampleIngredients: readonly string[];
  readonly vesselState: VesselState;
}

export const EXPERIMENT_PROTOCOLS: readonly ExperimentProtocolPreset[] = [
  {
    id: "spirit-hydrosol",
    catalystAxis: "Spirit",
    vesselId: "saucier_2qt_copper",
    defaultTitle: "Citrus-Herb Hydrosol & Brown-Butter Beurre Monté",
    hypothesis:
      "Lowering vessel pressure to 28 kPa drops the boiling ceiling so volatile citrus and thyme aromatics distill into the emulsion with > 90% retention.",
    sampleIngredients: ["Meyer lemon peel", "Fresh thyme", "Cultured butter", "White wine"],
    vesselState: {
      temperatureC: 68,
      pressureKpa: 28,
      humidityPct: 35,
      headspaceC: 25,
      sealMode: "vacuum_pumped",
      durationMinutes: 20,
    },
  },
  {
    id: "essence-veloute",
    catalystAxis: "Essence",
    vesselId: "saucepan_3qt_clad",
    defaultTitle: "Saffron-Fennel Sub-Boiling Infusion & Velouté",
    hypothesis:
      "Holding 92 °C in a narrow clad saucepan keeps extraction laminar below saturation, pulling saffron crocin and sweet fennel notes without bitterness.",
    sampleIngredients: ["Saffron threads", "Shaved fennel", "Shallot", "Vegetable stock"],
    vesselState: {
      temperatureC: 92,
      pressureKpa: 101.3,
      humidityPct: 78,
      headspaceC: 82,
      sealMode: "open",
      durationMinutes: 30,
    },
  },
  {
    id: "matter-circulatio",
    catalystAxis: "Matter",
    vesselId: "dutch_oven_55qt",
    defaultTitle: "Hermetic Short-Rib & Shallot Reflux Braise",
    hypothesis:
      "Sealing the Dutch oven at 198 kPa drives closed-loop Circulatio reflux, accelerating Arrhenius collagen-to-gelatin conversion while locking moisture inside.",
    sampleIngredients: ["Beef short rib", "Shallots", "Black garlic", "Red wine"],
    vesselState: {
      temperatureC: 118,
      pressureKpa: 198,
      humidityPct: 100,
      headspaceC: 118,
      sealMode: "hermetic_sealed",
      durationMinutes: 45,
    },
  },
  {
    id: "substance-maillard",
    catalystAxis: "Substance",
    vesselId: "skillet_10in_cast_iron",
    defaultTitle: "Cast-Iron Seared Duck Breast & Demi-Glace Reduction",
    hypothesis:
      "Using cast iron's high thermal mass at 190 °C and 14% RH accelerates dry-surface Maillard pyrazines before reducing fond into a glossy pan glaze.",
    sampleIngredients: ["Duck breast", "Cracked coriander", "Aged balsamic", "Rich duck stock"],
    vesselState: {
      temperatureC: 190,
      pressureKpa: 101.3,
      humidityPct: 14,
      headspaceC: 28,
      sealMode: "open",
      durationMinutes: 16,
    },
  },
];

export function getProtocolByAxis(axis: EsmsCatalystAxis): ExperimentProtocolPreset {
  return (
    EXPERIMENT_PROTOCOLS.find((p) => p.catalystAxis === axis) ?? EXPERIMENT_PROTOCOLS[0]
  ) ?? {
    id: "spirit-hydrosol",
    catalystAxis: "Spirit",
    vesselId: "saucier_2qt_copper",
    defaultTitle: "Citrus-Herb Hydrosol & Brown-Butter Beurre Monté",
    hypothesis: "Lowering pressure preserves volatile aromatics.",
    sampleIngredients: ["Lemon peel", "Thyme"],
    vesselState: {
      temperatureC: 68,
      pressureKpa: 45,
      humidityPct: 35,
      headspaceC: 25,
      sealMode: "vacuum_pumped",
      durationMinutes: 20,
    },
  };
}

export interface ProcedureBuildInput {
  readonly vessel: VesselDerived;
  readonly state: VesselState;
  readonly reading: VesselReading;
  readonly transformation: TransformationState;
  readonly catalystAxis: EsmsCatalystAxis;
}

export function buildExperimentProcedure(input: ProcedureBuildInput): ExperimentProcedureStep[] {
  const { vessel, state, reading, transformation, catalystAxis } = input;
  const totalSec = Math.max(240, Math.round((state.durationMinutes ?? 20) * 60));
  const s1 = Math.max(60, Math.round(totalSec * 0.2));
  const s2 = Math.max(60, Math.round(totalSec * 0.15));
  const s3 = Math.max(60, Math.round(totalSec * 0.45));
  const s4 = Math.max(60, totalSec - s1 - s2 - s3);
  const seal = (state.sealMode ?? "open").replace(/_/g, " ");
  const meta = ESMS_CATALYST_META[catalystAxis];
  const mx = transformation.matrix;
  return [
    { index: 0, phaseTag: "STAGE I · APPARATUS CHARGE", title: `Preheat ${vessel.name}`, hermeticLatin: "Calefactio", durationSeconds: s1, instruction: `Bring the empty ${vessel.name} (${(vessel.thermalMassJperK / 1000).toFixed(2)} kJ/K, ${vessel.material.name}) toward ${state.temperatureC}°C so stored heat prevents stalling.`, sensoryCue: "Steady radiant warmth 5 cm above the floor; wisps begin only at the dry-sear band." },
    { index: 1, phaseTag: "STAGE II · MATRIX COUPLING", title: `Engage ${seal} boundary`, hermeticLatin: "Conjunctio", durationSeconds: s2, instruction: `Load aromatics and primary ingredients; set boundary to ${seal} at ${state.pressureKpa.toFixed(1)} kPa and ${state.humidityPct}% RH (T_sat ${reading.saturation.tsatC.toFixed(1)}°C).`, sensoryCue: "Immediate sizzle or gentle meniscus shimmer — watch headspace mist settle." },
    { index: 2, phaseTag: "STAGE III · CORE TRANSMUTATION", title: `Hold ${transformation.operation.latinName}`, hermeticLatin: transformation.operation.latinName, durationSeconds: s3, instruction: `${transformation.operation.culinaryEffect}. Hold Δp_v near ${reading.vaporDeficitKpa.toFixed(2)} kPa (${reading.transfer}) with ${meta.symbol} ${catalystAxis} focus.`, sensoryCue: `Predicted: ${mx.collagenHydrolysisPct.toFixed(0)}% hydrolysis · ${mx.volatileAromaticRetentionPct.toFixed(0)}% volatiles · ${mx.maillardFondIndex.toFixed(0)} fond.` },
    { index: 3, phaseTag: "STAGE IV · COAGULATION & LOG", title: "Rest, taste & score ESMS outcome", hermeticLatin: "Coagulatio", durationSeconds: s4, instruction: "Remove from heat, equalize carryover temperature, check sheen and viscosity, then score 1–5 against the sealed Inception Chart.", sensoryCue: "Clean aromatic release, balanced gloss, and cohesive finish across the palate." },
  ];
}

export function formatExperimentMarkdownDossier(
  session: ExperimentSessionRecord,
  vesselName: string,
): string {
  const chart = session.inceptionChart;
  const meta = ESMS_CATALYST_META[session.catalystAxis];
  const header = [
    `# ${session.title}`,
    `- **Experiment ID:** \`${session.id}\``,
    `- **Status:** ${session.status.toUpperCase()}`,
    `- **ESMS Catalyst:** ${meta.symbol} ${session.catalystAxis} (${session.committedEsmsAmount}× focus)`,
    `- **Vessel:** ${vesselName} (${session.vesselState.sealMode ?? "open"}, ${session.vesselState.temperatureC}°C, ${session.vesselState.pressureKpa} kPa, ${session.vesselState.humidityPct}% RH)`,
    `- **Hypothesis:** ${session.hypothesis}`,
  ];
  const chartLines = chart
    ? [
        "",
        "## Sealed Inception Chart",
        `- **Ignited At:** ${chart.capturedAtIso}`,
        `- **Sect / Hour:** ${chart.isDiurnal ? "Diurnal" : "Nocturnal"} · ${chart.planetaryHour} Hour`,
        `- **ESMS Snapshot:** Spirit ${chart.esms.Spirit.toFixed(2)} · Essence ${chart.esms.Essence.toFixed(2)} · Matter ${chart.esms.Matter.toFixed(2)} · Substance ${chart.esms.Substance.toFixed(2)}`,
        ...chart.placements.map(
          (p) => `- **${p.planet}:** ${p.sign} ${String(p.degree).padStart(2, "0")}°${String(p.minute).padStart(2, "0")}′${p.isRetrograde ? " ℞" : ""}`,
        ),
      ]
    : ["", "_Inception Chart not yet sealed._"];
  const stepLines = [
    "",
    "## Procedure",
    ...session.steps.map(
      (s) => `- [${s.completedAtIso ? "x" : " "}] **${s.title}** (${s.hermeticLatin}, ${Math.round(s.durationSeconds / 60)} min) — ${s.instruction}`,
    ),
  ];
  const scoreLines = [
    "",
    "## Sensory Outcome (1–5)",
    `- Spirit: ${session.sensoryScores.Spirit}/5 · Essence: ${session.sensoryScores.Essence}/5 · Matter: ${session.sensoryScores.Matter}/5 · Substance: ${session.sensoryScores.Substance}/5`,
    session.notes.trim() ? `\n**Bench Notes:** ${session.notes.trim()}` : "",
  ];
  return [...header, ...chartLines, ...stepLines, ...scoreLines].filter(Boolean).join("\n");
}
