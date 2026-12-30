import type { InitialSimulatorQuery } from "@/lib/cooking/simulator";
import { getSimulatorCorpus } from "@/lib/cooking/simulator/corpusServer";
import { CookingSimulatorApp } from "./_simulator/CookingSimulatorApp";
import "./_simulator/simulator.css";
import type { JSX } from "react";

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function readAll(params: SearchParamsRecord, key: string): string[] {
  const raw = params[key];
  if (typeof raw === "string") return raw.split(",").map((v) => v.trim()).filter(Boolean);
  if (Array.isArray(raw)) {
    return raw.flatMap((item) => item.split(",")).map((v) => v.trim()).filter(Boolean);
  }
  return [];
}

function readFirst(params: SearchParamsRecord, key: string): string | undefined {
  const raw = params[key];
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === "string" && raw[0].trim()) return raw[0].trim();
  return undefined;
}

function parseInitialQuery(params: SearchParamsRecord): InitialSimulatorQuery {
  const method = readFirst(params, "method");
  const secondary = readAll(params, "secondary");
  const ingredients = [...readAll(params, "ingredient"), ...readAll(params, "ingredients")];
  const exclude = readAll(params, "exclude");
  return {
    ...(method ? { method } : {}),
    ...(secondary.length > 0 ? { secondary } : {}),
    ...(ingredients.length > 0 ? { ingredients } : {}),
    ...(exclude.length > 0 ? { exclude } : {}),
  };
}

function parseExperimentContext(params: SearchParamsRecord): {
  readonly expId?: string;
  readonly expTitle?: string;
  readonly tempC?: string;
  readonly pressureKpa?: string;
} | undefined {
  if (readFirst(params, "source") !== "vessel-experiment") return undefined;
  const expId = readFirst(params, "expId");
  const expTitle = readFirst(params, "expTitle");
  const tempC = readFirst(params, "tempC");
  const pressureKpa = readFirst(params, "pressureKpa");
  return {
    ...(expId ? { expId } : {}),
    ...(expTitle ? { expTitle } : {}),
    ...(tempC ? { tempC } : {}),
    ...(pressureKpa ? { pressureKpa } : {}),
  };
}

export default async function PanSimulatorPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}): Promise<JSX.Element> {
  const [params, corpus] = await Promise.all([searchParams, getSimulatorCorpus()]);
  const initialQuery = parseInitialQuery(params);
  const experimentContext = parseExperimentContext(params);

  return (
    <CookingSimulatorApp
      corpus={corpus}
      initialQuery={initialQuery}
      {...(experimentContext ? { experimentContext } : {})}
    />
  );
}
