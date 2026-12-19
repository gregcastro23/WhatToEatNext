/**
 * Pure data contracts for the Guided Pan-First Cooking Simulator.
 *
 * Every interface here is plain JSON-serializable so the server component can
 * build the compact 1,213-recipe corpus once and hand it to the client UI
 * without importing recipe/cuisine data modules into client bundles.
 *
 * @file src/lib/cooking/simulator/types.ts
 */

export type CulinaryRole =
  | "fat"
  | "aromatic"
  | "anchor"
  | "liquid_sauce"
  | "herb_spice_finish";

export type SimulationStage = "method" | "fat" | "aromatic" | "build";

export type MethodFamily =
  | "dry_pan"
  | "oven_radiant"
  | "wet_gentle"
  | "wet_intense"
  | "cold_prep";

export type ComponentKind = "sauce" | "dip_condiment" | "dough_crust" | "prep_base";

export type MethodBadge = "exact" | "chained" | "adjacent" | "flexible";

export type MoistureFlux = "into-food" | "out-of-food" | "neutral" | "held";

export type HermeticOpId =
  | "calcination"
  | "dissolution"
  | "digestion"
  | "circulatio"
  | "distillation"
  | "fermentation"
  | "coagulation";

export interface ElementalQuad {
  readonly Fire: number;
  readonly Water: number;
  readonly Earth: number;
  readonly Air: number;
}

export interface EsmsQuad {
  readonly Spirit: number;
  readonly Essence: number;
  readonly Matter: number;
  readonly Substance: number;
}

export interface NutritionQuad {
  readonly calories: number;
  readonly protein: number;
  readonly carbs: number;
  readonly fat: number;
  readonly fiber: number;
}

export interface SimulatorMethodSpec {
  readonly id: string;
  readonly canonicalMethodKey: string;
  readonly builderMethodLabel: string;
  readonly label: string;
  readonly shortCue: string;
  readonly family: MethodFamily;
  readonly isFeaturedStarter: boolean;
  readonly mediumC: number;
  readonly mediumKind: string;
  readonly surfaceCanBrown: boolean;
  readonly moistureFlux: MoistureFlux;
  readonly hTypical: number | null;
  readonly prefersFatStart: boolean;
  readonly hermeticOp: HermeticOpId;
  readonly elementalEffect: ElementalQuad;
  readonly recipeMethodTokens: readonly string[];
}

export interface SimulatorIngredientSpec {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly category: string;
  readonly role: CulinaryRole;
  readonly isZeroSignalStaple: boolean;
  readonly isKeptAromatic: boolean;
  readonly smokePointC: number | null;
  readonly defaultGrams: number;
  readonly idf: number;
  readonly docFreq: number;
  readonly nutritionPer100g: NutritionQuad;
  readonly elemental: ElementalQuad;
  readonly esms: EsmsQuad;
}

export interface SimulatorRecipeSpec {
  readonly id: string;
  readonly name: string;
  readonly cuisine: string;
  readonly mealTypes: readonly string[];
  readonly methodTokens: readonly string[];
  readonly ingredientIds: readonly string[];
  readonly coreIngredientIds: readonly string[];
  readonly headlineIngredientIds: readonly string[];
  readonly totalMinutes: number | null;
  readonly servings: number;
  readonly caloriesPerServing: number | null;
  readonly isComponent: boolean;
  readonly componentKind: ComponentKind | null;
}

export interface SimulatorCorpus {
  readonly totalRecipes: number;
  readonly methods: readonly SimulatorMethodSpec[];
  readonly ingredients: readonly SimulatorIngredientSpec[];
  readonly recipes: readonly SimulatorRecipeSpec[];
}

export interface SimulatedIngredient {
  readonly ingredientId: string;
  readonly role: CulinaryRole;
  readonly grams: number;
  readonly addedOrder: number;
}

export interface PanSimulationState {
  readonly primaryMethodId: string | null;
  readonly secondaryMethodIds: readonly string[];
  readonly activeIngredients: readonly SimulatedIngredient[];
  readonly excludedIngredientIds: readonly string[];
  readonly fatSkipped: boolean;
}

export type PanAction =
  | { readonly type: "SET_PRIMARY_METHOD"; readonly methodId: string }
  | { readonly type: "TOGGLE_SECONDARY_METHOD"; readonly methodId: string }
  | { readonly type: "REMOVE_SECONDARY_METHOD"; readonly methodId: string }
  | { readonly type: "ADD_INGREDIENT"; readonly ingredientId: string; readonly grams?: number }
  | { readonly type: "REMOVE_INGREDIENT"; readonly ingredientId: string }
  | { readonly type: "EXCLUDE_INGREDIENT"; readonly ingredientId: string }
  | { readonly type: "UNEXCLUDE_INGREDIENT"; readonly ingredientId: string }
  | { readonly type: "SKIP_FAT_STAGE"; readonly skipped?: boolean }
  | {
      readonly type: "APPLY_FORK";
      readonly ingredientIds: readonly string[];
      readonly secondaryMethodId?: string;
    }
  | { readonly type: "RESET_PAN"; readonly keepMethod?: boolean };

export interface GuidedIngredientPrompt {
  readonly ingredientId: string;
  readonly name: string;
  readonly slug: string;
  readonly role: CulinaryRole;
  readonly score: number;
  readonly reason: string;
  readonly smokePointC: number | null;
}

export interface ScoredRecipeMatch {
  readonly recipeId: string;
  readonly name: string;
  readonly cuisine: string;
  readonly score: number;
  readonly panUtilization: number;
  readonly recipeCoverage: number;
  readonly methodAffinity: number;
  readonly methodBadge: MethodBadge;
  readonly matchedIngredientIds: readonly string[];
  readonly missingCoreIds: readonly string[];
  readonly totalMinutes: number | null;
  readonly caloriesPerServing: number | null;
}

export interface BridgeIngredientChip {
  readonly ingredientId: string;
  readonly name: string;
  readonly role: CulinaryRole;
}

export interface DishForkCard {
  readonly recipeId: string;
  readonly name: string;
  readonly cuisine: string;
  readonly score: number;
  readonly methodBadge: MethodBadge;
  readonly bridgeIngredients: readonly BridgeIngredientChip[];
  readonly suggestedSecondaryMethodId: string | null;
  readonly suggestedSecondaryMethodLabel: string | null;
  readonly remainingMissingCount: number;
  readonly panUtilizationPct: number;
  readonly totalMinutes: number | null;
}

export interface CulinaryCallout {
  readonly id: string;
  readonly tone: "warn" | "tip" | "info";
  readonly title: string;
  readonly detail: string;
}

export interface PanThermodynamics {
  readonly heat: number;
  readonly entropy: number;
  readonly reactivity: number;
  readonly gregsEnergy: number;
  readonly kalchm: number;
  readonly monica: number;
}

export interface PanTelemetry {
  readonly effectiveMediumC: number;
  readonly effectiveMediumF: number;
  readonly hTypical: number | null;
  readonly moistureFlux: MoistureFlux;
  readonly surfaceCanBrown: boolean;
  readonly hermeticOperationLabel: string;
  readonly hermeticPrinciple: string;
  readonly totalGrams: number;
  readonly estimatedServings: number;
  readonly nutritionTotal: NutritionQuad;
  readonly nutritionPerServing: NutritionQuad;
  readonly elemental: ElementalQuad;
  readonly esms: EsmsQuad;
  readonly thermodynamics: PanThermodynamics;
  readonly callouts: readonly CulinaryCallout[];
}

export interface PanSimulationEvaluation {
  readonly stage: SimulationStage;
  readonly stageTitle: string;
  readonly stageSubtitle: string;
  readonly prompts: readonly GuidedIngredientPrompt[];
  readonly forks: readonly DishForkCard[];
  readonly closestRecipes: readonly ScoredRecipeMatch[];
  readonly telemetry: PanTelemetry;
}

export interface InitialSimulatorQuery {
  readonly method?: string;
  readonly secondary?: readonly string[];
  readonly ingredients?: readonly string[];
  readonly exclude?: readonly string[];
}
