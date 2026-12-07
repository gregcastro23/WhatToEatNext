/**
 * @jest-environment node
 *
 * What gets stored: only menus whose dishes were read. A page that cannot be
 * fetched or parsed never replaces the restaurant's menu.
 */
import { parseAlchemizeMenuResponse } from "@/lib/api/parsers/restaurantWireParsers";
import { getOrAlchemizeRestaurantMenu, viewRestaurantMenu } from "../restaurantMenuAlchemyService";

const STORED_ROW = {
  restaurant_id: "r1",
  restaurant_name: "Stored Kitchen",
  source_url: "https://stored.example.com/menu",
  source_type: "html_semantic",
  elemental_signature: { Fire: 25, Water: 25, Earth: 25, Air: 25, dominant: "Fire" },
  top_ingredients: ["Garlic"],
  dishes: [{ id: "d1", name: "Real Dish" }],
  summary: { archetype: "Kept", dishCount: 1, topTechnique: "Charred" },
  created_at: "2026-11-01T00:00:00.000Z",
  updated_at: "2026-11-01T00:00:00.000Z",
};

let mockStoredRows: unknown[] = [];
const mockExecuteQuery = jest.fn(async (sql: string, _params?: unknown[]) => ({
  rows: sql.includes("SELECT") ? mockStoredRows : [],
}));
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockExecuteQuery(sql, params),
}));

const mockFetchPublicText = jest.fn();
jest.mock("@/lib/security/publicHttpFetch", () => ({
  fetchPublicText: (...args: unknown[]) => mockFetchPublicText(...args),
}));

const URL_OPTION = { url: "https://menu.example.com/" };
/** Two dishes with currency prices: enough to replace a stored menu. */
const NEW_PAGE = { status: 200, body: "<li>New Dish $9</li><li>Side Plate $4</li>", location: undefined };

function inserts(): number {
  return mockExecuteQuery.mock.calls.filter(([sql]) => sql.includes("INSERT INTO restaurant_alchemized_menus"))
    .length;
}

const FAILURES: Array<[string, () => void, { url?: string; menuText?: string }]> = [
  ["the page cannot be fetched", () => mockFetchPublicText.mockRejectedValue(new Error("down")), URL_OPTION],
  [
    "the server answers an error",
    () => mockFetchPublicText.mockResolvedValue({ ...NEW_PAGE, status: 503 }),
    URL_OPTION,
  ],
  [
    "the page has no dishes",
    () => mockFetchPublicText.mockResolvedValue({ status: 200, body: "<p>Welcome</p>", location: undefined }),
    URL_OPTION,
  ],
  ["the pasted text has no dishes", () => undefined, { menuText: "!\n?" }],
  ["there is nothing to read", () => undefined, {}],
];

/** Each dish line followed by a description line. */
function withDescriptions(...dishes: string[]): string {
  return dishes.map((dish) => `<li>${dish}</li><li>Made fresh in the kitchen</li>`).join("");
}

describe("storing alchemized menus", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStoredRows = [];
  });

  it.each(FAILURES)("keeps the stored menu on refresh when %s", async (_label, arrange, source) => {
    mockStoredRows = [STORED_ROW];
    arrange();
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...source });
    expect(menu).toMatchObject({
      restaurantName: "Stored Kitchen",
      dishes: STORED_ROW.dishes,
      extractionFailed: true,
    });
    expect(inserts()).toBe(0);
  });

  it.each(FAILURES)("shows an unstored sample when %s and nothing is stored", async (_label, arrange, source) => {
    arrange();
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", ...source });
    expect(menu).toMatchObject({ sourceType: "culinary_alchemy_engine", extractionFailed: true });
    expect(menu.dishes).toHaveLength(3);
    expect(inserts()).toBe(0);
  });

  it("stores a menu whose dishes were read", async () => {
    mockStoredRows = [STORED_ROW];
    mockFetchPublicText.mockResolvedValue(NEW_PAGE);
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(menu.dishes.map((dish) => dish.name)).toEqual(["New Dish", "Side Plate"]);
    expect(menu.extractionFailed).toBeUndefined();
    expect(inserts()).toBe(1);
  });

  /** The `replace` flag of each write: may it overwrite a stored menu? */
  function replaceFlags(): unknown[] {
    return mockExecuteQuery.mock.calls
      .filter(([sql]) => sql.includes("INSERT INTO restaurant_alchemized_menus"))
      .map(([, params]) => params?.[8]);
  }

  it("lets a refresh overwrite a stored menu", async () => {
    mockFetchPublicText.mockResolvedValue(NEW_PAGE);
    await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(replaceFlags()).toEqual([true]);
  });

  it("never lets a view overwrite one, even when the stored menu could not be read", async () => {
    mockExecuteQuery.mockImplementationOnce(async () => {
      throw new Error("database unavailable");
    });
    mockFetchPublicText.mockResolvedValue(NEW_PAGE);
    await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", ...URL_OPTION });
    expect(replaceFlags()).toEqual([false]);
    const [write] = mockExecuteQuery.mock.calls.filter(([sql]) => sql.includes("INSERT INTO"));
    // The database enforces it: without the flag only a stored sample is replaced.
    expect(write?.[0].replace(/\s+/g, " ")).toContain(
      "WHERE ($9::boolean OR restaurant_alchemized_menus.source_type = 'culinary_alchemy_engine') AND",
    );
  });

  it("still shows the menu when it cannot be saved", async () => {
    mockExecuteQuery.mockImplementationOnce(async () => {
      throw new Error("database unavailable");
    });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, menuText: "Soup $6" });
    expect(menu).toMatchObject({ sourceType: "text_parsed", dishes: [{ name: "Soup" }] });
    expect(inserts()).toBe(1);
  });

  it.each([
    ["a bot check", "<p>Ray ID 789abc</p><p>Error code 1020</p>"],
    ["one priced line", "<li>Parking $5</li><li>Rooms 120</li>"],
    ["mostly unpriced lines", "<li>Gate $5</li><li>Gate $6</li><li>Room 12</li><li>Room 14</li><li>Room 16</li>"],
    [
      "opening hours",
      withDescriptions("Monday 11.30 - 22.00", "Wednesday 11.30 - 22.00", "Friday 11.30 to 22.00"),
    ],
    [
      "a home page whose menu is a PDF",
      withDescriptions(
        "Tuesday: 12.00pm &#8211; 10.00pm",
        "Weekdays 12.00pm - 10.00pm",
        "Lunch 12.00 &ndash; 15.00",
        "Kitchen closes 21.30",
        "Breakfast from 08.30",
        "Sat. 11.30&nbsp;-&nbsp;22.00",
        "Call us 020 7946 0958",
      ),
    ],
    ["events", withDescriptions("Friday 05.12 Live Jazz", "Quiz night 19.00h", "Sunday roast until 16.00")],
    [
      "pub hours",
      withDescriptions(
        "Food served Weekdays 12.00 &#8211; 21.00",
        "Bar open Weekends 12.00 &#8211; 20.00",
        "Garden evenings 17.00 &#8211; 22.00",
        "Food served 12.00 &#8211; 21.00",
      ),
    ],
    ["holiday dates", withDescriptions("Closed 24.12.2026", "Closed 01.01.2027", "Party 2.01.2027")],
    ["network addresses", withDescriptions("Server 10.0.0.12", "Router 192.168.1.10", "Version 2.10.4")],
    ["priced lines only past what is saved", `${"<li>Room 12</li>".repeat(500)}${"<li>Fee $5</li>".repeat(600)}`],
  ])("keeps the stored menu when the page reads like %s", async (_label, body) => {
    mockStoredRows = [STORED_ROW];
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(menu).toMatchObject({ restaurantName: "Stored Kitchen", extractionFailed: true });
    expect(inserts()).toBe(0);
  });

  it.each([
    ["pound signs", ["Margherita &pound;11.50", "Diavola &pound;13.00", "Bianca &pound;12.00"]],
    ["cents only", ["Margherita 11.50", "Diavola 13.00", "Bianca 12.00"]],
  ])("reads every dish between spacer lines with %s", async (_label, dishes) => {
    const body = dishes.map((dish) => `<p>${dish}</p><p>&nbsp;</p>`).join("");
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(menu.dishes.map((dish) => dish.name)).toEqual(["Margherita", "Diavola", "Bianca"]);
  });

  it("reads the price after an apostrophe or ampersand written as a number", async () => {
    const body = withDescriptions("Chef&#8217;s Burger $14.50", "Fish &#038; Chips $16.00", "Pie &#128;9");
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(menu.dishes.map((dish) => [dish.name, dish.price])).toEqual([
      ["Chef\u2019s Burger", "$14.50"],
      ["Fish & Chips", "$16.00"],
      ["Pie", "€9"],
    ]);
  });

  it("saves prices written as entities", async () => {
    mockStoredRows = [STORED_ROW];
    const body = withDescriptions("Burger &#036;14", "Fries &#x00A3;4", "Burrata &euro;12");
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(menu.dishes.map((dish) => [dish.name, dish.price])).toEqual([
      ["Burger", "$14"],
      ["Fries", "£4"],
      ["Burrata", "€12"],
    ]);
    expect(replaceFlags()).toEqual([true]);
  });

  it("stores a first menu with bare prices, without letting it replace one", async () => {
    mockFetchPublicText.mockResolvedValue({ status: 200, body: "<li>Bread 6</li>", location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...URL_OPTION });
    expect(menu.dishes.map((dish) => dish.name)).toEqual(["Bread"]);
    expect(replaceFlags()).toEqual([false]);
  });

  it.each([
    ["priced web page", URL_OPTION, "<li>Soup $6</li><li>Bread 3.50</li>"],
    ["numbered menu", URL_OPTION, "<li>1. Pad Thai $14.95</li><li>2. Green Curry $15.95</li>"],
    // The page reader takes a line without "$" after a dish as its description.
    ["menu with euro suffixes", URL_OPTION, withDescriptions("Margherita 12,50 €", "Carbonara 14€")],
    ["menu with entity prices", URL_OPTION, withDescriptions("Burger &#36;14", "Fries &pound;4")],
    [
      "menu with calories, allergens, sizes and dot leaders",
      URL_OPTION,
      withDescriptions(
        "Margherita 11.50 780 kcal",
        "Diavola 11,50 (1,7)",
        "Capricciosa 9.50 - 12.50",
        "Marinara.....8.50",
        "Bianca, basil, 12.50.",
        "Sun-dried tomato pesto 12.50",
      ),
    ],
    ["menu priced in cents", URL_OPTION, withDescriptions("Burger 14.50", "Olives 4,50 (v)")],
    ["menu priced in USD", URL_OPTION, withDescriptions("Bread 6 USD", "Fries 3 usd")],
    [
      "page of structured data without prices",
      URL_OPTION,
      '<script type="application/ld+json">{"@type":"MenuItem","name":"Chef Special"}</script>',
    ],
    [
      "menu naming days and cooking times",
      URL_OPTION,
      withDescriptions(
        "Sunday roast sirloin of beef 18.50",
        "Sunday roast half chicken 16.50",
        "Pork Belly 12h 18.50",
        "Sticky toffee pudding 7.50",
      ),
    ],
    ["pasted text with bare prices", { menuText: "Soup 6" }, ""],
  ])("lets a %s replace a stored menu on refresh", async (_label, source, body) => {
    mockStoredRows = [STORED_ROW];
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", forceRefresh: true, ...source });
    expect(replaceFlags()).toEqual([true]);
  });

  it.each<[string, unknown[], boolean[]]>([
    ["nothing is stored", [], [false]],
    ["only a sample is stored", [{ ...STORED_ROW, source_type: "culinary_alchemy_engine" }], [false]],
    ["a menu is stored", [STORED_ROW], []],
  ])("writes without refresh only when there is no menu: %s", async (_label, rows, replaceFlagsWritten) => {
    mockStoredRows = rows;
    mockFetchPublicText.mockResolvedValue(NEW_PAGE);
    await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", restaurantName: "Bistro", ...URL_OPTION });
    // Never with leave to replace a stored menu.
    expect(replaceFlags()).toEqual(replaceFlagsWritten);
  });

  it("treats a sample stored by earlier versions as no menu", async () => {
    mockStoredRows = [{ ...STORED_ROW, source_type: "culinary_alchemy_engine" }];
    mockFetchPublicText.mockResolvedValue({ status: 200, body: "<li>New Dish $9</li>", location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", ...URL_OPTION });
    expect(menu.dishes.map((dish) => dish.name)).toEqual(["New Dish"]);
    expect(replaceFlags()).toEqual([false]);
  });

  it("tells the menu page when nothing was read", async () => {
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1" });
    expect(parseAlchemizeMenuResponse({ success: true, menu }).menu?.extractionFailed).toBe(true);
  });

  it("stores nothing while a viewer reads a menu", async () => {
    const body = '<script type="application/ld+json">{"@type":"MenuItem","name":"Bao"}</script>';
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    const { menu, stored } = await viewRestaurantMenu({ restaurantId: "r1", ...URL_OPTION });
    expect(menu.dishes.map((dish) => dish.name)).toEqual(["Bao"]);
    expect(stored).toBe(false);
    expect(inserts()).toBe(0);
  });

  it.each([
    ["a graph", (list: string) => `{"@graph":[${list}]}`],
    ["a top-level list", (list: string) => `[${list}]`],
  ])("reads very long and oddly typed structured data in %s", async (_label, wrap) => {
    const odd = `${"[".repeat(20_000)}${"]".repeat(20_000)}`;
    const items = Array.from({ length: 150_000 }, () => '{"@type":"MenuItem","name":"Bao"}').join(",");
    const body = `<script type="application/ld+json">${wrap(`{"@type":${odd}},${items}`)}</script>`;
    mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
    const menu = await getOrAlchemizeRestaurantMenu({ restaurantId: "r1", ...URL_OPTION });
    expect(menu.sourceType).toBe("schema_jsonld");
    expect(menu.dishes).toHaveLength(500);
  });

  it("never cuts a character in half, and bounds descriptions", async () => {
    const description = `${"d".repeat(999)}😀 and more`;
    const menu = await getOrAlchemizeRestaurantMenu({
      restaurantId: "r1",
      menuText: `Stew $9\n${description}`,
    });
    expect(menu.dishes[0]?.description).toBe("d".repeat(999));
  });

  it("bounds how much one menu can hold", async () => {
    const menuText = Array.from({ length: 900 }, (_, i) => `${"Long ".repeat(60)}Dish ${i} $5`).join("\n");
    const menu = await getOrAlchemizeRestaurantMenu({
      restaurantId: "r1",
      restaurantName: "N".repeat(5000),
      menuText,
    });
    expect(menu.dishes).toHaveLength(500);
    expect(menu.restaurantName).toHaveLength(160);
    expect(Math.max(...menu.dishes.map((dish) => dish.name.length))).toBe(160);
    expect(menu.summary.dishCount).toBe(500);
  });
});
