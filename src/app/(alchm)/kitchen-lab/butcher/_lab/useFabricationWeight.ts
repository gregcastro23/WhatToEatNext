import { useEffect, useState } from "react";
import { amountForInput, parseButcherAmount, type ButcherUnit } from "@/lib/butcher/science/butcherUnits";

interface StartingWeight { readonly text: string; readonly unit: ButcherUnit }

export function useFabricationWeight(id: string | undefined, unit: ButcherUnit): {
  readonly text: string;
  readonly grams: number | null;
  readonly update: (text: string) => void;
} {
  const [weights, setWeights] = useState<Readonly<Record<string, StartingWeight>>>({});
  const key = id ? `butcher-fabrication-weight:v1:${id}` : undefined;
  useEffect(() => {
    if (!id || !key) return;
    try {
      const stored = window.sessionStorage.getItem(key);
      if (stored === null) return;
      const enteredUnit = stored.slice(0, 2);
      if (enteredUnit !== "kg" && enteredUnit !== "lb") return;
      setWeights((current) => current[id] ? current : { ...current, [id]: { text: stored.slice(3), unit: enteredUnit } });
    } catch { /* Keep the draft in memory. */ }
  }, [id, key]);
  const entry = id ? weights[id] : undefined;
  const update = (text: string): void => {
    if (!id || !key) return;
    setWeights((current) => ({ ...current, [id]: { text, unit } }));
    try { window.sessionStorage.setItem(key, `${unit}:${text}`); } catch { /* Keep the draft in memory. */ }
  };
  return {
    text: entry ? amountForInput(entry.text, "bulk", entry.unit, unit) : "",
    grams: entry ? parseButcherAmount(entry.text, "bulk", entry.unit) : null,
    update,
  };
}
