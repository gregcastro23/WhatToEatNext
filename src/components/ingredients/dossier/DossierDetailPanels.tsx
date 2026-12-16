"use client";

/**
 * The dossier's lower rows: seasonality and sensory charts, the recipes that
 * use the ingredient (live catalog, linked), and its pairings.
 */
import Link from "next/link";
import { SeasonalityChart, SensoryRadar } from "@/components/ui/alchm";
import type { DossierRecipe } from "@/lib/ingredients/dossier";
import type { DossierCard } from "@/lib/ingredients/dossierView";
import { ingredientHref } from "@/lib/ingredients/ingredientSlug";
import type { PairingLink } from "@/lib/ingredients/pairings";
import { buildSensoryAxes, buildYieldCurve } from "./dossierCharts";
import type { JSX } from "react";

const DASHED_NOTE = {
  padding: 18,
  border: "1px dashed color-mix(in oklch, var(--accent), transparent 60%)",
  borderRadius: 8,
};

/** `now` is null in the cached page, which may be opened in a later month. Until it is known, no month is marked and dashes hold its name's place. */
export function SeasonalityPanel({ seasons, now }: { seasons: readonly string[]; now: Date | null }): JSX.Element {
  return (
    <div className="alchm-panel" style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <div>
          <div className="t-tag">SEASONALITY · 12 MONTH YIELD</div>
          <div className="t-mono" style={{ fontSize: 9, color: "var(--fg-mute)", marginTop: 4 }}>
            NORTHERN HEMISPHERE · SMOOTHED CURVE
          </div>
        </div>
        <span className="t-mono" style={{ fontSize: 9, color: "var(--accent)" }}>
          MONTH · {now?.toLocaleString("en-US", { month: "short" }).toUpperCase() ?? "---"}
        </span>
      </div>
      <SeasonalityChart yields={buildYieldCurve(seasons)} {...(now ? { activeMonth: now.getMonth() } : {})} />
    </div>
  );
}

export function SensoryPanel({ flavorProfile }: { flavorProfile: DossierCard["flavorProfile"] }): JSX.Element {
  return (
    <div className="alchm-panel" style={{ padding: "20px 24px" }}>
      <div className="t-tag" style={{ marginBottom: 14 }}>
        SENSORY PROFILE · 7-AXIS
      </div>
      {Object.keys(flavorProfile).length > 0 ? (
        <SensoryRadar axes={buildSensoryAxes(flavorProfile)} size={240} />
      ) : (
        <div style={DASHED_NOTE}>
          <div className="t-mono" style={{ fontSize: 10, color: "var(--accent)" }}>
            AWAITING flavorProfile
          </div>
          <div style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 6 }}>
            This ingredient record has no numeric sensory map (sweet/salt/sour/bitter/umami/spicy/aromatic).
          </div>
        </div>
      )}
    </div>
  );
}

function RecipeRow({ recipe }: { recipe: DossierRecipe }): JSX.Element {
  return (
    <Link
      href={recipe.href}
      prefetch={false}
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto",
        gap: 10,
        padding: "8px 0",
        borderBottom: "1px solid var(--line)",
        textDecoration: "none",
      }}
    >
      <div>
        <div style={{ fontSize: 13, color: "var(--fg)" }}>{recipe.name}</div>
        <div className="t-mono" style={{ fontSize: 9, color: "var(--fg-mute)", marginTop: 2, letterSpacing: "0.1em" }}>
          {recipe.cuisine?.toUpperCase() ?? "—"}
          {recipe.derived ? " · DERIVED" : ""}
          {recipe.alternative ? " · OR ALTERNATIVE" : ""}
        </div>
      </div>
      <div className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
        {recipe.totalMinutes === null ? "" : `${recipe.totalMinutes}m`}
      </div>
    </Link>
  );
}

export function UsedInPanel({ recipes, recipeCount }: { recipes: readonly DossierRecipe[]; recipeCount: number }): JSX.Element {
  const more = recipeCount - recipes.length;
  return (
    <div>
      <div className="t-tag" style={{ marginBottom: 10 }}>
        USED IN · {recipeCount} {recipeCount === 1 ? "RECIPE" : "RECIPES"}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {recipes.map((recipe) => (
          <RecipeRow key={recipe.id} recipe={recipe} />
        ))}
        {recipes.length === 0 && (
          <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
            no recipes in the live catalog use it yet
          </span>
        )}
        {more > 0 && (
          <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
            and {more} more
          </span>
        )}
      </div>
    </div>
  );
}

/** Pairings link to their cards where the name is one; the rest stay text (never a guess). */
export function PairingsPanel({ pairings }: { pairings: readonly PairingLink[] }): JSX.Element {
  return (
    <div id="pairings">
      <div className="t-tag" style={{ marginBottom: 10 }}>
        PAIRS WITH
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {pairings.map(({ name, slug }) =>
          slug === null ? (
            <span key={name} className="alchm-chip">
              {name}
            </span>
          ) : (
            <Link key={slug} href={ingredientHref(slug)} prefetch={false} className="alchm-chip" style={{ textDecoration: "none" }}>
              {name}
            </Link>
          ),
        )}
        {pairings.length === 0 && (
          <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
            no pairings indexed
          </span>
        )}
      </div>
    </div>
  );
}
