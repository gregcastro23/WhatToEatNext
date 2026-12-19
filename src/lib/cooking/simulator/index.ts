/**
 * Public client-safe barrel for the Guided Pan-First Cooking Simulator engine.
 *
 * Note: `corpusBuilder` and `corpusServer` are intentionally NOT re-exported
 * here so client components importing from `@/lib/cooking/simulator` never pull
 * server recipe catalogs into the browser bundle.
 *
 * @file src/lib/cooking/simulator/index.ts
 */

export { evaluatePanSimulation } from "./evaluate";
export {
  computeMethodAffinity,
  normalizeMethodToken,
  QUICK_SECONDARY_IDS,
  resolveSimulatorMethodId,
} from "./methods";
export { determineSimulationStage, recommendNextIngredients } from "./recommender";
export {
  createEmptyPanState,
  createInitialPanState,
  reducePanState,
  resolveSimulatorIngredientId,
  SIMULATOR_PRESETS,
  type SimulatorPreset,
} from "./reducer";
export {
  classifyIngredientRole,
  defaultGramsForIngredient,
  ingredientMatchCredit,
  isAcidOrDeglazeLiquid,
  KEPT_AROMATICS,
  smokePointForFat,
  THICKENER_KEYS,
  ZERO_SIGNAL_STAPLES,
} from "./roleClassifier";
export { scoreRecipesForPan, selectDishForks } from "./scoring";
export { computePanTelemetry } from "./telemetry";
export type {
  BridgeIngredientChip,
  ComponentKind,
  CulinaryCallout,
  CulinaryRole,
  DishForkCard,
  ElementalQuad,
  EsmsQuad,
  GuidedIngredientPrompt,
  HermeticOpId,
  InitialSimulatorQuery,
  MethodBadge,
  MethodFamily,
  MoistureFlux,
  NutritionQuad,
  PanAction,
  PanSimulationEvaluation,
  PanSimulationState,
  PanTelemetry,
  PanThermodynamics,
  ScoredRecipeMatch,
  SimulatedIngredient,
  SimulationStage,
  SimulatorCorpus,
  SimulatorIngredientSpec,
  SimulatorMethodSpec,
  SimulatorRecipeSpec,
} from "./types";
