"use client";

import { createContext, useContext, useEffect, useState, type JSX, type ReactNode } from "react";
import type { ButcherUnit } from "@/lib/butcher/science/butcherUnits";

const STORAGE_KEY = "butcher-display-unit:v1";
const UnitContext = createContext<ButcherUnit>("kg");

export function useButcherUnit(): ButcherUnit {
  return useContext(UnitContext);
}

export function ButcherUnitControl({ children }: { readonly children: ReactNode }): JSX.Element {
  const [unit, setUnit] = useState<ButcherUnit>("kg");
  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "lb") setUnit("lb");
    } catch {
      // Display units remain available when browser storage is unavailable.
    }
  }, []);

  const change = (next: ButcherUnit): void => {
    setUnit(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* Keep the current selection. */ }
  };
  return (
    <UnitContext.Provider value={unit}>
      <div className="bt-unit-control" role="group" aria-label="Weight units">
        <span>Weight units</span>
        {(["kg", "lb"] as const).map((choice) => (
          <button className="bt-btn" key={choice} type="button" aria-pressed={unit === choice} onClick={() => change(choice)}>{choice}</button>
        ))}
      </div>
      {children}
    </UnitContext.Provider>
  );
}
