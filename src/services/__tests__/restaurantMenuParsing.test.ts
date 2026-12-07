/**
 * @jest-environment node
 *
 * Menu pages from users: ordinary ones parse the same way they always have, and
 * a 2 MB page of unclosed tags cannot stall the server.
 */
import { alchemizeRawItems } from "../restaurantMenuAlchemyService";
import { extractRestaurantMenu, parseTextMenu } from "../restaurantMenuExtractorService";
import type { ExtractedRestaurantMenu } from "../restaurantMenuExtractorService";

const mockFetchPublicText = jest.fn();
jest.mock("@/lib/security/publicHttpFetch", () => ({
  fetchPublicText: (...args: unknown[]) => mockFetchPublicText(...args),
}));

async function parsePage(body: string): Promise<ExtractedRestaurantMenu> {
  mockFetchPublicText.mockResolvedValue({ status: 200, body, location: undefined });
  return extractRestaurantMenu("https://menu.example.com/");
}

/** Each section as `[name, [[dish, price, description]]]`. */
function outline({ sections }: ExtractedRestaurantMenu): unknown {
  return sections.map(({ name, items }) => [
    name,
    items.map((item) => [item.name, item.price, ...(item.description ? [item.description] : [])]),
  ]);
}

const JSON_LD_PAGE = `<!doctype html><html><head><title>Luna Trattoria | Italian Kitchen</title>
<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[{"@type":"Restaurant","name":"Luna Trattoria","servesCuisine":"Italian","description":"Wood-fired neighborhood trattoria.","hasMenu":{"@type":"Menu","name":"Dinner","hasMenuItem":[{"@type":"MenuItem","name":"Margherita","description":"San Marzano tomatoes, mozzarella, basil.","offers":{"@type":"Offer","price":18}},{"@type":"MenuItem","name":"Cacio e Pepe","offers":{"price":"21.00"}}]}}]}
</script>
<SCRIPT TYPE='application/ld+json' data-x="1">{"@type":"MenuItem","name":"Tiramisu","offers":{"price":"$9"}}</SCRIPT>
<script type="application/ld+json">{not json}</script>
</head><body></body></html>`;

const SEMANTIC_PAGE = `<html><head><meta charset="utf-8"><style>.x{}</style></head>
<body><header><h1>Casa Verde</h1></header>
<script>window.data = "<div>Ghost Dish $99</div>";</script>
<svg><title>icon</title><path d="M0 0"/></svg>
<h2>Desserts</h2>
<div>Churros ........ $7</div><div>Warm cinnamon sugar with chocolate</div>
<p>Mango Flan<br />USD 6.00</p><p>Horchata   € 5</p>
<table><tr><td>Agua Fresca</td><td>£3.50</td></tr></table>
</body></html>`;

describe("ordinary menus", () => {
  it("parses Schema.org JSON-LD", async () => {
    const menu = await parsePage(JSON_LD_PAGE);
    expect(menu).toMatchObject({
      restaurantName: "Luna Trattoria",
      cuisine: "Italian",
      sourceType: "schema_jsonld",
      totalItems: 3,
    });
    expect(outline(menu)).toEqual([
      ["Menu Items", [["Tiramisu", "$9"]]],
      [
        "Dinner",
        [
          ["Margherita", "$18.00", "San Marzano tomatoes, mozzarella, basil."],
          ["Cacio e Pepe", "$21.00"],
        ],
      ],
    ]);
  });

  it("reads a nested Schema.org menu's dishes under their sections", async () => {
    const dish = (name: string): unknown => ({ "@type": "MenuItem", name });
    const menuData = {
      "@type": "Menu",
      name: "Dinner",
      hasMenuSection: [
        { "@type": "MenuSection", name: "Starters", hasMenuItem: [dish("Arancini")] },
        { name: "Mains", hasMenuItem: [dish("Osso Buco")] },
      ],
    };
    const menu = await parsePage(`<script type="application/ld+json">${JSON.stringify(menuData)}</script>`);
    expect(outline(menu)).toEqual([
      ["Starters", [["Arancini", null]]],
      ["Mains", [["Osso Buco", null]]],
    ]);
  });

  it("parses a semantic HTML page, leaving out scripts and graphics", async () => {
    const menu = await parsePage(SEMANTIC_PAGE);
    expect(menu).toMatchObject({ sourceType: "html_semantic", restaurantName: "Restaurant Menu" });
    expect(outline(menu)).toEqual([
      [
        "Desserts",
        [
          ["Churros ........", "$7", "Warm cinnamon sugar with chocolate"],
          ["Horchata", "€ 5", "Agua Fresca  £3.50"],
        ],
      ],
    ]);
  });

  it.each([
    ["a title", "<body><title data-a='b'>Night Market - Stalls</title><li>Bao Bun $5.00</li></body>"],
    ["an og:title", "<body><meta property='og:title' content='Night Market · Stalls'><li>Bao $5</li></body>"],
  ])("names the restaurant from %s", async (_label, page) => {
    await expect(parsePage(page)).resolves.toMatchObject({ restaurantName: "Night Market" });
  });

  it("parses pasted text, keeping each price as written", () => {
    const menu = parseTextMenu(
      `STARTERS
Crispy Truffle Gyoza - wagyu beef, scallions $14
Dashi dipping sauce on the side
Mains:
Wood-Fired Ribeye $38
Charred shallots, rosemary butter, sea salt
Side Salad    9.50
USD   12 House Pickles`,
    );
    expect(outline(menu)).toEqual([
      ["STARTERS", [["Crispy Truffle Gyoza - wagyu beef, scallions", "$14", "Dashi dipping sauce on the side"]]],
      [
        "Mains",
        [
          ["Wood-Fired Ribeye", "$38", "Charred shallots, rosemary butter, sea salt"],
          ["Side Salad", "    9.50"],
          ["House Pickles", "USD   12"],
        ],
      ],
    ]);
  });
});

const SIZE = 2 * 1024 * 1024;
const fill = (chunk: string): string => chunk.repeat(Math.ceil(SIZE / chunk.length)).slice(0, SIZE);

describe("hostile 2 MB menus", () => {
  it.each([
    ["unclosed brackets", fill("<")],
    ["empty brackets", fill("<>")],
    ["unclosed head tags", fill("<head")],
    ["unclosed scripts", fill("<script ")],
    ["unclosed styles", fill("<style")],
    ["unclosed drawings", fill("<svg")],
    ["unclosed JSON-LD", fill('<script type="application/ld+json">')],
    ["unclosed meta tags", fill("<meta property='og:title' ")],
    ["meta tags without content", fill("<meta property='og:title'>")],
    ["unfinished contents", `<meta property='og:title' ${fill("content=' ")}`],
    ["unclosed titles", fill("<title")],
    ["a break tag full of spaces", `<br${fill(" ")}`],
    ["a long run of spaces", `<p>a${fill(" ")}b $1</p>`],
    ["many dishes", fill("<p>Dish $9</p>")],
    ["unfinished entities", fill("&#x1")],
    ["many entity prices", fill("<p>Dish &#36;9</p>")],
    ["long lines of times", fill("<p>Open daily lunch 12.00 12.00 12.00 12.00 12.00 12.00 12.00</p>")],
  ])("reads %s well within a second", async (_label, page) => {
    const started = performance.now();
    const menu = await parsePage(page);
    alchemizeRawItems(menu.sections.flatMap((section) => section.items), "Hostile");
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it.each([
    ["a long run of spaces", `a${fill(" ")}b`],
    ["a currency code before spaces", `USD${fill(" ")}x`],
    ["many lines", fill("Soup 5\n")],
  ])("reads pasted text with %s well within a second", (_label, text) => {
    const started = performance.now();
    alchemizeRawItems(parseTextMenu(text).sections.flatMap((section) => section.items), "Hostile");
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
