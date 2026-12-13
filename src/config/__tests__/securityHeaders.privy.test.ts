/**
 * @jest-environment node
 *
 * The Content-Security-Policy next.config.js actually serves, EVALUATED rather
 * than parsed. Jest's transform here cannot load the ESM config (see
 * navigation.redirects.test.ts), so a child Node process imports it and calls
 * headers(). Privy's embedded wallet signs inside an auth.privy.io iframe on
 * /shop and /account; without these frame-src entries every Burn dies at the
 * signature step with a CSP violation.
 */
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "@jest/globals";
import { z } from "zod";

const CONFIG_URL = pathToFileURL(join(__dirname, "..", "..", "..", "next.config.js")).href;
const MARKER = "@@next-headers@@";
const EVALUATE = [
  "const config = await import(process.env.CONFIG_URL);",
  `process.stdout.write(${JSON.stringify(MARKER)} + JSON.stringify(await config.default.headers()));`,
].join("\n");

const HeaderEntriesSchema = z.array(
  z.object({ source: z.string(), headers: z.array(z.object({ key: z.string(), value: z.string() })) }),
);
type HeaderEntries = z.infer<typeof HeaderEntriesSchema>;

/** headers() from a real import of the config; anything the config logs first is skipped. */
function loadHeaderEntries(): HeaderEntries {
  const stdout = execFileSync(process.execPath, ["--input-type=module", "-e", EVALUATE], {
    env: { ...process.env, CONFIG_URL },
    encoding: "utf8",
    timeout: 30_000,
  });
  const at = stdout.lastIndexOf(MARKER);
  if (at === -1) throw new Error(`next.config.js headers() printed nothing usable:\n${stdout}`);
  const json: unknown = JSON.parse(stdout.slice(at + MARKER.length));
  return HeaderEntriesSchema.parse(json);
}

const ENTRIES = loadHeaderEntries();

function headerValues(key: string): Array<{ source: string; value: string }> {
  return ENTRIES.flatMap((entry) =>
    entry.headers
      .filter((header) => header.key === key)
      .map((header) => ({ source: entry.source, value: header.value })),
  );
}

function cspDirectives(): Map<string, string[]> {
  const [csp] = headerValues("Content-Security-Policy");
  if (!csp) throw new Error("next.config.js serves no Content-Security-Policy");
  const directives = csp.value
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map((part): [string, string[]] => {
      const [name = "", ...sources] = part.split(/\s+/);
      return [name, sources];
    });
  return new Map(directives);
}

describe("Content-Security-Policy served by next.config.js", () => {
  it("is set exactly once, for every route", () => {
    expect(headerValues("Content-Security-Policy").map((header) => header.source)).toEqual(["/(.*)"]);
  });

  it("frames the Privy wallet and WalletConnect verify origins, and nothing broader", () => {
    const frameSrc = cspDirectives().get("frame-src") ?? [];
    expect(frameSrc).toEqual(
      expect.arrayContaining([
        "'self'",
        "https://auth.privy.io",
        "https://verify.walletconnect.com",
        "https://verify.walletconnect.org",
        "https://accounts.google.com",
        "https://vercel.live",
      ]),
    );
    expect(frameSrc.filter((source) => ["*", "https:", "http:"].includes(source))).toEqual([]);
  });

  it("still refuses to be framed and to load plugins", () => {
    const csp = cspDirectives();
    expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp.get("object-src")).toEqual(["'none'"]);
    expect(headerValues("X-Frame-Options").map((header) => header.value)).toEqual(["DENY"]);
  });

  it("opens connect-src to Privy's external-wallet relays, which https: does not cover", () => {
    expect(cspDirectives().get("connect-src")).toEqual(
      expect.arrayContaining(["wss://relay.walletconnect.com", "wss://relay.walletconnect.org", "wss://www.walletlink.org"]),
    );
  });

  it("lets Vercel Analytics load its script from va.vercel-scripts.com (its debug build in dev)", () => {
    // 'self' first: a parse that lost script-src would fail here, not pass vacuously.
    expect(cspDirectives().get("script-src")).toEqual(
      expect.arrayContaining(["'self'", "https://va.vercel-scripts.com"]),
    );
  });

  it("sets no child-src, which would silently become the worker fallback", () => {
    const csp = cspDirectives();
    // Instrument check first: a parse that found nothing would pass the next line.
    expect(csp.get("default-src")).toEqual(["'self'"]);
    expect(csp.has("child-src")).toBe(false);
  });
});
