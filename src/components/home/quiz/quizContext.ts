import { isPlainObject, readFiniteNumber } from "@/lib/api/parsers/wirePrimitives";
import type { QuizContext } from "./types";

export interface QuizSkyPayload {
  success: true;
  quantities: {
    Spirit: number;
    Essence: number;
    Matter: number;
    Substance: number;
  };
  circuit: {
    elementalBalance: {
      Fire: number;
      Water: number;
      Earth: number;
      Air: number;
    };
  };
  degraded?: { reasons: string[] };
}

function readNonNegativeFinite(value: unknown): number | undefined {
  const n = readFiniteNumber(value);
  return n !== undefined && n >= 0 ? n : undefined;
}

function parseQuizSky(raw: unknown): QuizSkyPayload | null {
  if (!isPlainObject(raw) || raw.success !== true) return null;
  if (!isPlainObject(raw.quantities) || !isPlainObject(raw.circuit)) return null;
  if (!isPlainObject(raw.circuit.elementalBalance)) return null;

  const Spirit = readNonNegativeFinite(raw.quantities.Spirit);
  const Essence = readNonNegativeFinite(raw.quantities.Essence);
  const Matter = readNonNegativeFinite(raw.quantities.Matter);
  const Substance = readNonNegativeFinite(raw.quantities.Substance);

  const eb = raw.circuit.elementalBalance;
  const Fire = readNonNegativeFinite(eb.Fire);
  const Water = readNonNegativeFinite(eb.Water);
  const Earth = readNonNegativeFinite(eb.Earth);
  const Air = readNonNegativeFinite(eb.Air);

  if (
    Spirit === undefined ||
    Essence === undefined ||
    Matter === undefined ||
    Substance === undefined ||
    Fire === undefined ||
    Water === undefined ||
    Earth === undefined ||
    Air === undefined
  ) {
    return null;
  }

  let degraded: { reasons: string[] } | undefined;
  if (raw.degraded !== undefined) {
    if (!isPlainObject(raw.degraded) || !Array.isArray(raw.degraded.reasons)) return null;
    const reasons: string[] = [];
    for (const r of raw.degraded.reasons) {
      if (typeof r !== "string") return null;
      reasons.push(r);
    }
    degraded = { reasons };
  }

  return {
    success: true,
    quantities: { Spirit, Essence, Matter, Substance },
    circuit: { elementalBalance: { Fire, Water, Earth, Air } },
    ...(degraded !== undefined ? { degraded } : {}),
  };
}

export const quizSkySchema = {
  safeParse(
    raw: unknown,
  ): { success: true; data: QuizSkyPayload } | { success: false; error: Error } {
    const data = parseQuizSky(raw);
    return data
      ? { success: true, data }
      : { success: false, error: new Error("Invalid quiz sky payload") };
  },
};

export function localQuizTime(
  date: Date,
): Pick<QuizContext, "timeOfDay" | "season"> {
  const hour = date.getHours();
  const month = date.getMonth();
  return {
    timeOfDay:
      hour < 6
        ? "night"
        : hour < 12
          ? "morning"
          : hour < 18
            ? "afternoon"
            : hour < 22
              ? "evening"
              : "night",
    season:
      month >= 2 && month <= 4
        ? "spring"
        : month >= 5 && month <= 7
          ? "summer"
          : month >= 8 && month <= 10
            ? "autumn"
            : "winter",
  };
}
