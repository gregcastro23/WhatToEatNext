/**
 * A dossier is rendered on its first visit and then served from the cache for a
 * day, so its HTML can be opened in a later month than the one it was made in.
 */
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import type { IngredientDossier } from "@/lib/ingredients/dossier";
import { toDossierCard } from "@/lib/ingredients/dossierView";
import { IngredientDossierView } from "../IngredientDossierView";

const SPINACH: IngredientDossier = {
  slug: "spinach",
  key: "spinach",
  card: toDossierCard({ name: "Spinach", category: "vegetables", season: ["spring", "autumn"] }, "Spinach"),
  recipes: [],
  recipeCount: 0,
  pairings: [],
};

const NEW_YEARS_EVE = "2026-12-31T17:00:00Z";
const NEW_YEARS_DAY = "2027-01-01T17:00:00Z";

let opened: OpenedPage;

async function open(openedAt: string): Promise<OpenedPage> {
  opened = await openPrebuilt(<IngredientDossierView dossier={SPINACH} />, { builtAt: NEW_YEARS_EVE, openedAt });
  return opened;
}

/** The months drawn with the larger dot, 0 = January. */
function markedMonths(page: ParentNode): number[] {
  const dots = [...page.querySelectorAll('svg[aria-label="12-month seasonality yield curve"] circle')];
  expect(dots).toHaveLength(12);
  return dots.flatMap((dot, month) => (dot.getAttribute("r") === "3.5" ? [month] : []));
}

afterEach(() => opened.close());

it.each([
  ["at the moment it was rendered", NEW_YEARS_EVE],
  ["the next day, in another month", NEW_YEARS_DAY],
])("repeats the cached page %s", async (_when, at) => {
  const { errors } = await open(at);
  expect(errors).toEqual([]);
});

it("names no month until the browser's clock is known, then names and marks the current one", async () => {
  const { html } = await open(NEW_YEARS_DAY);
  const cached = document.createElement("div");
  cached.innerHTML = html;
  expect(cached.textContent).toContain("MONTH · ---");
  expect(markedMonths(cached)).toEqual([]);

  expect(document.body.textContent).toContain("MONTH · JAN");
  expect(markedMonths(document)).toEqual([0]);
});
