import type {
  CookingMethod,
  ElementalProperties,
  ZodiacSignType as _ZodiacSignType,
  ThermodynamicProperties,
} from "./shared";

/**
 * P=IV Circuit Model parameters for a cooking method.
 *
 * Maps physical cooking properties to an electrical circuit analogy:
 * - Voltage (V): Temperature differential / intensity of heat source
 * - Current (I): Rate of heat transfer to food
 * - Resistance (R): Insulation / surface area factors that impede transfer
 * - Power (P = V × I): Total energy transfer rate
 *
 * Kinetic properties describe the method's transformative dynamics:
 * - Velocity: Speed of food state transformation
 * - Momentum retention: Carry-over cooking potential after heat removal
 * - Force impact: Structural impact on food (how much the method changes texture/structure)
 */
export interface CookingMethodKineticProfile {
  /** Temperature differential intensity (0-1). Voltage in P=IV model. */
  voltage: number;
  /** Heat transfer rate (0-1). Current in P=IV model. */
  current: number;
  /** Insulation/surface area resistance (0-1). Higher = more energy loss. */
  resistance: number;
  /** Speed of food transformation (0-1). */
  velocityFactor: number;
  /** Carry-over cooking potential (0-1). How much cooking continues after removal from heat. */
  momentumRetention: number;
  /** Structural impact on food (0-1). How much the method changes food structure. */
  forceImpact: number;
}

/** A pillar's direction on one ESMS quantity: decreases, leaves alone, or increases. */
export type PillarDirection = -1 | 0 | 1;

/**
 * The alchemical pillar a cooking method belongs to, as the method data files
 * record it (frying, braising, poaching, sous-vide). This replaces a
 * `Record<string, Record<string, string>>` type that matched none of them:
 * each file had to cast to it, and frying stored its numbers as strings to fit.
 */
export interface MethodAlchemicalAspects {
  pillarName: string;
  pillarNumber: number;
  alchemicalProcess: string;
  effects: {
    spirit: PillarDirection;
    essence: PillarDirection;
    matter: PillarDirection;
    substance: PillarDirection;
  };
  symbolicMeaning: string;
  associatedElements: { primary: string; secondary: string };
}

/**
 * Interface defining the structure of cooking method data
 */
export interface CookingMethodData {
  name:
    | CookingMethod
    | "braising"
    | "sous_vide"
    | "stewing"
    | "smoking"
    | "Smoking";
  description: string;
  /** 1-sentence "Alchemist's Hook" for quick visual scanning */
  shortDescription?: string;
  /** Archetypal identity (e.g., "The Forger", "The Purifier") */
  culinaryArchetype?: string;
  /** Optional override photo path under /public; defaults to /images/methods/<id>.webp */
  imageUrl?: string;
  elementalEffect: ElementalProperties;
  elementalProperties?: ElementalProperties; // Some methods use this property name instead
  duration: {
    min: number;
    max: number;
  };
  suitable_for: string[];
  benefits: string[];

  // Optional properties
  astrologicalInfluences?: {
    favorableZodiac?: string[];
    unfavorableZodiac?: string[];
    lunarPhaseEffect?: Record<string, number>;
    dominantPlanets?: string[];
    rulingPlanets?: string[];
  };

  thermodynamicProperties?: ThermodynamicProperties;

  toolsRequired?: string[];
  commonMistakes?: string[];
  pairingSuggestions?: string[];
  chemicalChanges?: Record<string, boolean | string>;
  optimalTemperatures?: Record<string, number>;
  nutrientRetention?: Record<string, number>;
  regionalVariations?: Record<string, string[]>;
  safetyFeatures?: string[];

  // Additional fields that may be used in the application
  culturalOrigin?: string;
  bestFor?: string[];
  seasonalPreference?: string[];
  variations?: CookingMethodData[];
  relatedToMainMethod?: string;

  // Fields used for scoring and recommendations
  score?: number;
  scoreDetails?: Record<string, number>;
  planetaryAffinity?: number;

  // Additional metadata
  history?: string;
  science?: string;
  modernVariations?: string[];
  scientificPrinciples?: string[];
  advancedTechniques?: string[];
  culturalSignificance?: string[];
  sustainabilityRating?: number;
  equipmentComplexity?: number;
  healthConsiderations?: string[];
  famous_dishes?: string[];
  health_benefits?: string[];
  health_considerations?: string[];
  temperature_range?: Record<string, { min: number; max: number }>;
  alchemical_properties?: {
    element: string;
    planetary_influence: string;
    effect_on_ingredients: string;
  };

  // Detailed cooking technique information
  expertTips?: string[];
  extendedNotes?: Record<string, string[]>;
  ingredientPreparation?: Record<string, string>;
  timingConsiderations?: Record<string, string>;
  doneness_indicators?: Record<string, string>;
  ingredientInteractions?: Record<string, string>;
  technicalNotes?: Record<string, Record<string, string>>;

  // Alchemical aspects for advanced cooking methods
  alchemicalAspects?: MethodAlchemicalAspects;

  // P=IV Circuit Model kinetic profile
  kineticProfile?: CookingMethodKineticProfile;
}

// ============================================================================
// Alchemical Method Profiles — "Molecular Alchemy" presentation layer
// (content model for the stitch-designed cooking-methods surfaces)
// ============================================================================

/** Accent palette key for a method's themed surfaces. */
export type MethodAccent =
  | "plasma" // cyan — phase shifts, vapor, precision
  | "ember" // volcanic orange — combustion, radiant heat
  | "emerald" // bioluminescent green — biological/structural transmutation
  | "aqueous" // deep cyan-teal — wet convection, dissolution
  | "solar" // orange-red — radiant desiccation
  | "violet"; // spirit violet — esoteric/infusion methods

export interface MethodEquation {
  /** e.g. "Reaction_Rate = k[Enzyme][Substrate]" */
  expression: string;
  /** e.g. "FUNDAMENTAL_EQUATION", "GOVERNING_EQUATION" */
  label?: string;
  /** e.g. "Where L = Latent Heat of Sublimation, m = Mass" */
  note?: string;
}

export interface MolecularInteractionEntry {
  title: string;
  prose: string;
  /** Chemical formula string, e.g. "C6H12O6 → 2 CH3CHOHCOOH" */
  formula?: string;
  /** Process tag chips, e.g. ["Protease Activity", "Peptide Cleavage"] */
  tags?: string[];
  /** Telemetry-style stat footer, e.g. { label: "LATTICE_DENSITY", value: "0.84 ρ" } */
  dataPoint?: { label: string; value: string };
  /** Activation window, e.g. "120°C – 160°C" */
  temperatureRange?: string;
}

export interface PlanetaryRulerEntry {
  /** Planet name, e.g. "Venus" */
  planet: string;
  rank?: "primary" | "secondary";
  /** Domain caption, e.g. "FLUID DYNAMICS, RECEPTIVITY" */
  governs?: string;
}

/**
 * Editorial "alchemical kinetics" profile for a cooking method — the
 * narrative/scientific content layer rendered by the Molecular Alchemy
 * cooking-methods surfaces. Live numbers (ESMS, Monica, P=IV kinetics)
 * are computed at runtime; this profile holds the curated content.
 */
export interface AlchemicalMethodProfile {
  /** Display name override; defaults to the method data's name. */
  displayName?: string;
  /** Grand epithet, e.g. "The Temporal Synthesis". */
  epithet: string;
  /** Classification badge, e.g. "BIOLOGICAL_TRANSMUTATION". */
  classification: string;
  /** Hero tagline prose (1–2 sentences). */
  tagline: string;
  /** Hero state chips, e.g. [{ label: "PHASE", value: "ANAEROBIC" }]. */
  stateChips?: Array<{ label: string; value: string }>;
  kinetics: {
    /** Qualitative voltage descriptor, e.g. "LOW / CONSTANT". */
    voltage: string;
    /** Qualitative current descriptor, e.g. "FLUID (CONVECTION)". */
    current: string;
    /** Optional third kinetic variable, e.g. "THERMAL_SHOCK". */
    catalyst?: string;
    prose: string;
    equations: MethodEquation[];
  };
  /** Per-element parenthetical roles, e.g. { Water: "Solvent", Earth: "Substrate" }. */
  elementalRoles?: Partial<Record<"Fire" | "Water" | "Earth" | "Air", string>>;
  /** Descriptor tag chips, e.g. ["Vaporous", "Expanding", "Ascending"]. */
  descriptorTags?: string[];
  planetaryRulers: PlanetaryRulerEntry[];
  /** Prose footnote under the rulership panel. */
  rulershipNote?: string;
  molecularInteractions: MolecularInteractionEntry[];
  /** Verified-outcome checklist, e.g. ["Cellular integrity maintained >94%"]. */
  checklist?: string[];
  /** Hero diagram path under /public, e.g. "/images/methods/fermentation.webp". */
  image?: string;
  imageAlt?: string;
  accent: MethodAccent;
}

// Export alias for compatibility
export type { CookingMethod } from "./shared";
