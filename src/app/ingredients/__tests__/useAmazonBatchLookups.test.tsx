import { act, render } from "@testing-library/react";
import React, { useMemo } from "react";
import { normalizeAmazonIngredientKey } from "@/data/amazon";
import type { AmazonSearchResult } from "@/types/amazon";
import { useAmazonBatchResolver, useAmazonLookupState } from "../useAmazonBatchLookups";

const CATEGORY_ITEMS: Record<string, string[]> = {
  herbs: ["Epazote", "Lovage", "Savory"],
  spices: ["Black Cardamom", "Grains of Paradise", "Mahlab"],
  fruits: ["Bergamot", "Feijoa", "Quince"],
  bulk: Array.from({ length: 38 }, (_, i) => `Spice ${i + 1}`),
};

function makeResult(name: string, asin: string | null = null): AmazonSearchResult {
  return {
    ingredient: name,
    normalized: normalizeAmazonIngredientKey(name),
    amazonOptimizedSearchString: name.toLowerCase(),
    amazonCategoryNode: "Pantry Staples",
    primaryBrandSelected: "Whole Foods Market",
    chakraAlignment: "Heart/Green",
    asin,
    searchUrl: `https://www.amazon.com/s?k=${encodeURIComponent(name)}`,
    source: asin ? "amazon_creators_api" : "no_live_catalog_credentials",
    matchConfidence: asin ? "medium" : "low",
  };
}

function jsonResponse(results: AmazonSearchResult[]): Response {
  return new Response(JSON.stringify({ results }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function extractIngredientsFromBody(bodyText: unknown): string[] {
  if (typeof bodyText !== "string") return [];
  const parsed: unknown = JSON.parse(bodyText);
  if (typeof parsed !== "object" || parsed === null || !("ingredients" in parsed)) return [];
  const list = parsed.ingredients;
  return Array.isArray(list) ? list.filter((item): item is string => typeof item === "string") : [];
}

function Harness({ category }: { category: string }): React.JSX.Element {
  const { amazonLookups, lookupStatus, controller } = useAmazonLookupState();

  // Mirror IngredientsExplorer: recreating visibleCards whenever lookupStatus flips
  // to "loading" used to trigger the effect's cleanup and cancel the active request.
  const visibleCards = useMemo(() => {
    const names = CATEGORY_ITEMS[category] ?? [];
    return names.map((name) => {
      const lookup = amazonLookups[normalizeAmazonIngredientKey(name)];
      return {
        ingredient: { name },
        asin: lookup?.asin ?? null,
        lookup,
        lookupPending: lookupStatus === "loading" && !lookup,
      };
    });
  }, [amazonLookups, category, lookupStatus]);

  useAmazonBatchResolver(visibleCards, controller);

  return (
    <div data-status={lookupStatus} data-pending={visibleCards.filter((c) => c.lookupPending).length}>
      {visibleCards.map((c) => (
        <span key={c.ingredient.name} data-card-pending={String(c.lookupPending)}>
          {c.ingredient.name}:{c.lookupPending ? "Resolving" : "Ready"}
        </span>
      ))}
    </div>
  );
}

describe("useAmazonBatchLookups", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("clears Resolving badges across repeated category changes even when lookupStatus rebuilds visibleCards", async () => {
    const pendingResolvers: Array<(res: Response) => void> = [];
    const fetchMock = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          pendingResolvers.push(resolve);
        }),
    );
    global.fetch = fetchMock;

    const container = document.createElement("div");
    let rerender: ((ui: React.ReactElement) => void) | undefined;

    await act(async () => {
      const rendered = render(<Harness category="herbs" />, { container });
      rerender = rendered.rerender;
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.firstElementChild?.getAttribute("data-status")).toBe("loading");
    expect(container.firstElementChild?.getAttribute("data-pending")).toBe("3");

    // Resolve category 1 with asin: null results (matches unconfigured catalog responses)
    await act(async () => {
      pendingResolvers.shift()?.(
        jsonResponse((CATEGORY_ITEMS.herbs ?? []).map((name) => makeResult(name, null))),
      );
    });

    expect(container.firstElementChild?.getAttribute("data-status")).toBe("idle");
    expect(container.firstElementChild?.getAttribute("data-pending")).toBe("0");

    // Second category selection — previously got stuck on "Resolving"
    await act(async () => {
      rerender?.(<Harness category="spices" />);
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(container.firstElementChild?.getAttribute("data-status")).toBe("loading");

    await act(async () => {
      pendingResolvers.shift()?.(
        jsonResponse((CATEGORY_ITEMS.spices ?? []).map((name) => makeResult(name, null))),
      );
    });

    expect(container.firstElementChild?.getAttribute("data-status")).toBe("idle");
    expect(container.firstElementChild?.getAttribute("data-pending")).toBe("0");

    // Third category selection
    await act(async () => {
      rerender?.(<Harness category="fruits" />);
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    await act(async () => {
      pendingResolvers.shift()?.(
        jsonResponse((CATEGORY_ITEMS.fruits ?? []).map((name) => makeResult(name, "B00FRUIT01"))),
      );
    });

    expect(container.firstElementChild?.getAttribute("data-status")).toBe("idle");
    expect(container.firstElementChild?.getAttribute("data-pending")).toBe("0");

    // Returning to category 2 uses cached lookups with zero duplicate fetches
    await act(async () => {
      rerender?.(<Harness category="spices" />);
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(container.firstElementChild?.getAttribute("data-status")).toBe("idle");
    expect(container.firstElementChild?.getAttribute("data-pending")).toBe("0");
  });

  it("batches more than 36 visible cards into sequential requests until all cards settle", async () => {
    const fetchMock = jest.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const names = extractIngredientsFromBody(init?.body);
      return jsonResponse(names.map((name) => makeResult(name, null)));
    });
    global.fetch = fetchMock;

    const container = document.createElement("div");
    await act(async () => {
      render(<Harness category="bulk" />, { container });
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(container.firstElementChild?.getAttribute("data-status")).toBe("idle");
    expect(container.firstElementChild?.getAttribute("data-pending")).toBe("0");
  });
});
