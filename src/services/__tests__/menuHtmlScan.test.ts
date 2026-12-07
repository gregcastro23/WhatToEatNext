/**
 * @jest-environment node
 *
 * The linear scans must find exactly what the regular expressions they replaced
 * found. Those expressions are quadratic only on long inputs, so on short random
 * pages they serve as the reference.
 */
import { jsonLdScripts, metaOgTitle, pageTitle, removeBlocks, replaceTags } from "../menuHtmlScan";

const TOKENS = [
  "<", ">", "</", "/>", " ", "\n", "a", "-", "/", "\"", "'", "=",
  "<head", "</head>", "<header>", "</header>", "<HEAD>",
  "<script", "</script>", "</SCRIPT>", "<style", "</style>", "<svg", "</svg>",
  "<meta", "<metadata", "<title", "<title>", "</title>", "</TITLE>",
  "property='og:title'", "property=\"og:title\"", "content=", "CONTENT='x'", " content=\"Cafe",
  "type=\"application/ld+json\"", "TYPE='application/ld+json'",
  "<script type='application/ld+json'>", "<meta property=\"og:title\" content=\"",
];

interface Scan {
  name: string;
  scan: (html: string) => unknown;
  /** The regular expression the scan replaced. */
  reference: (html: string) => unknown;
  /** What `reference` gives when it matches nothing. */
  nothing: (html: string) => unknown;
}

const SCANS: Scan[] = [
  {
    name: "jsonLdScripts",
    scan: jsonLdScripts,
    reference: (html) =>
      Array.from(
        html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
        (found) => found[1],
      ),
    nothing: () => [],
  },
  ...["head", "script", "style", "svg"].map((tag): Scan => ({
    name: `removeBlocks ${tag}`,
    scan: (html) => removeBlocks(html, tag),
    reference: (html) => html.replace(new RegExp(`<${tag}[\\s\\S]*?</${tag}>`, "gi"), ""),
    nothing: (html) => html,
  })),
  {
    name: "replaceTags",
    scan: replaceTags,
    reference: (html) => html.replace(/<[^>]+>/g, " "),
    nothing: (html) => html,
  },
  {
    name: "metaOgTitle",
    scan: metaOgTitle,
    reference: (html) =>
      html.match(/<meta\b[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i)?.[1],
    nothing: () => undefined,
  },
  {
    name: "pageTitle",
    scan: pageTitle,
    reference: (html) => html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1],
    nothing: () => undefined,
  },
];

/** Park–Miller: the same pages on every run. */
function randomPages(count: number): string[] {
  let state = 20_261_128;
  const next = (below: number): number => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
  return Array.from({ length: count }, () =>
    Array.from({ length: next(24) }, () => TOKENS[next(TOKENS.length)] ?? "").join(""),
  );
}

describe("menuHtmlScan", () => {
  const pages = randomPages(20_000);

  it.each(SCANS)("$name matches its regular expression", ({ scan, reference, nothing }) => {
    let matched = 0;
    const different = pages.filter((html) => {
      const expected = JSON.stringify(reference(html));
      if (expected !== JSON.stringify(nothing(html))) matched += 1;
      return JSON.stringify(scan(html)) !== expected;
    });
    expect(different.slice(0, 3)).toEqual([]);
    // The random pages must really reach the matching paths.
    expect(matched).toBeGreaterThan(100);
  });

  it("reads an og:title whose value holds a '>'", () => {
    expect(metaOgTitle("<meta property='og:title' content='Fish > Chips'>")).toBe("Fish > Chips");
  });

  it("skips a title with nothing in it", () => {
    expect(pageTitle("<title></title><title lang='en'>Noodle Bar</title>")).toBe("Noodle Bar");
  });
});
