/**
 * @jest-environment node
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { createServer as createTcpServer, type Server as TcpServer } from "node:net";
import { brotliCompressSync, createGunzip, deflateRawSync, deflateSync, gzipSync } from "node:zlib";
import {
  BlockedUrlError,
  createTransport,
  fetchPublicText,
  isPublicAddress,
  isPublicHttpUrl,
  publicOnlyLookup,
  type Resolve,
  type Transport,
} from "../publicHttpFetch";
import type { LookupFunction } from "node:net";

// Records the decoders the fetch creates, to check they stop at the cap.
jest.mock("node:zlib", () => {
  const actual = jest.requireActual<typeof import("node:zlib")>("node:zlib");
  return { ...actual, createGunzip: jest.fn(actual.createGunzip) };
});

const OPTIONS = { headers: {}, timeoutMs: 2000, maxBytes: 1024 };

describe("isPublicAddress", () => {
  it.each(["8.8.8.8", "93.184.216.34", "172.32.0.1", "2606:4700:4700::1111"])("allows %s", (address) => {
    expect(isPublicAddress(address)).toBe(true);
  });

  it.each([
    "0.0.0.0", "10.1.2.3", "100.64.0.1", "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.255",
    "192.168.1.1", "224.0.0.1", "255.255.255.255", "::", "::1", "::7f00:1", "::ffff:127.0.0.1",
    "::ffff:10.0.0.1", "::ffff:a9fe:a9fe", "64:ff9b::7f00:1", "2002:7f00:1::", "fc00::1", "fd12::1",
    "fe80::1", "fe80::1%en0", "ff02::1", "::ffff:0:7f00:1", "3fff::1", "5f00::1", "not-an-address",
  ])("refuses %s", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });
});

describe("isPublicHttpUrl", () => {
  it.each(["https://example.com/menu", "http://restaurant.example.co.uk:8080/"])("allows %s", (url) => {
    expect(isPublicHttpUrl(url)).toBe(true);
  });

  it.each([
    "file:///etc/passwd", "ftp://example.com/", "javascript:alert(1)", "http://user:pw@example.com/",
    "http://localhost/", "http://localhost.:3000/", "http://app.localhost/", "http://printer.local/",
    "http://metadata.google.internal/", "http://intranet/", "http://127.0.0.1/", "http://127.1/",
    "http://2130706433/", "http://0x7f.0.0.1/", "http://[::1]/", "http://[::ffff:169.254.169.254]/",
    "http://169.254.169.254/latest/meta-data/", "http://localhost../", "http://metadata.google.internal../",
    "not a url",
  ])("refuses %s", (url) => {
    expect(isPublicHttpUrl(url)).toBe(false);
  });

  it.each([
    ["a long run of dots", `http://a${".".repeat(200_000)}b.example.com/`],
    ["a huge host name", `http://${"é".repeat(500_000)}.com/`],
  ])("refuses %s at once", (_label, url) => {
    const started = performance.now();
    expect(isPublicHttpUrl(url)).toBe(false);
    expect(performance.now() - started).toBeLessThan(100);
  });
});

describe("publicOnlyLookup", () => {
  const resolveTo =
    (...addresses: string[]): Resolve =>
    (_hostname, _options, callback) =>
      callback(null, addresses.map((address) => ({ address, family: 4 })));

  const run = (resolve: Resolve, all: boolean): Promise<unknown> =>
    new Promise((done, fail) => {
      publicOnlyLookup(resolve)("menu.example.com", { all }, (error, address) =>
        error ? fail(error) : done(address),
      );
    });

  it("passes public addresses through in the shape the caller asked for", async () => {
    await expect(run(resolveTo("93.184.216.34"), false)).resolves.toBe("93.184.216.34");
    await expect(run(resolveTo("93.184.216.34"), true)).resolves.toEqual([
      { address: "93.184.216.34", family: 4 },
    ]);
  });

  it.each([[["127.0.0.1"]], [["93.184.216.34", "10.0.0.1"]], [[]]])(
    "fails when a name resolves to %j",
    async (addresses) => {
      await expect(run(resolveTo(...addresses), true)).rejects.toThrow(BlockedUrlError);
    },
  );
});

const MENU = "<h1>Menu</h1>";

/** A 200 that sends `block` forever. */
const endless =
  (block: Buffer, headers: Record<string, string> = {}) =>
  (response: ServerResponse): void => {
    response.writeHead(200, headers);
    const send = (): void => {
      if (response.destroyed) return;
      if (response.write(block)) setImmediate(send);
      else response.once("drain", send);
    };
    send();
  };
// Bytes arrive and nothing ever decodes.
const EMPTY_MEMBERS = Buffer.concat(Array.from({ length: 512 }, () => gzipSync(Buffer.alloc(0))));

/** A 200 whose body is `body`, labelled with `encoding`. */
const encodedAs =
  (encoding: string, body: Buffer) =>
  (response: ServerResponse): void => {
    response.writeHead(200, { "content-encoding": encoding, "content-length": body.length });
    response.end(body);
  };

const redirectTo =
  (location: string, headers: Record<string, string | number> = {}) =>
  (response: ServerResponse): void => {
    response.writeHead(302, { location, ...headers });
    response.end();
  };

describe("fetchPublicText", () => {
  let server: Server;
  let switching: TcpServer;
  let port: number;
  let switchingPort: number;
  let hits: string[];

  const routes: Record<string, (response: ServerResponse) => void> = {
    "/page": (response) => response.end(MENU),
    "/GZIP": encodedAs("GZIP", gzipSync(MENU)),
    "/x-gzip": encodedAs("x-gzip", gzipSync(MENU)),
    "/deflate": encodedAs("deflate", deflateSync(MENU)),
    "/br": encodedAs("br", brotliCompressSync(MENU)),
    "/cut-short": encodedAs("gzip", gzipSync(MENU).subarray(0, -8)),
    "/compress": encodedAs("compress", Buffer.from(MENU)),
    "/raw-deflate": encodedAs("deflate", deflateRawSync(MENU)),
    "/identity-list": encodedAs("identity, identity", Buffer.from(MENU)),
    "/utf-8": encodedAs("utf-8", Buffer.from(MENU)),
    "/gzip-twice": encodedAs("gzip, gzip", gzipSync(gzipSync(MENU))),
    "/endless-members": endless(EMPTY_MEMBERS, { "content-encoding": "gzip" }),
    "/endless-page": endless(Buffer.from("x".repeat(8192))),
    "/bomb": encodedAs("gzip", gzipSync(Buffer.alloc(16 * 1024 * 1024))),
    "/large": (response) => response.end("x".repeat(100_000)),
    "/to-loopback": (response) => redirectTo(`http://127.0.0.1:${port}/page`)(response),
    "/loop": redirectTo("/loop"),
    "/empty-gzip-redirect": redirectTo("/page", { "content-encoding": "gzip", "content-length": 0 }),
    "/utf8-redirect": redirectTo(Buffer.from("/café").toString("latin1")),
    "/caf%C3%A9": (response) => response.end(MENU),
    "/hang": () => undefined,
  };

  // Stands in for public DNS, so the real transport can reach the local server.
  const toLocalServer: LookupFunction = (_hostname, options, callback) => {
    if (options.all) callback(null, [{ address: "127.0.0.1", family: 4 }]);
    else callback(null, "127.0.0.1", 4);
  };
  const local = createTransport(toLocalServer);
  const at = (path: string): string => `http://menu.example.com:${port}${path}`;

  beforeAll(async () => {
    server = createServer((request: IncomingMessage, response) => {
      hits.push(request.url ?? "");
      routes[request.url ?? ""]?.(response);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    switching = createTcpServer((socket) => {
      socket.once("data", () =>
        socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: x\r\nConnection: Upgrade\r\n\r\n"),
      );
    });
    await new Promise<void>((resolve) => switching.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    port = typeof address === "object" && address ? address.port : 0;
    const other = switching.address();
    switchingPort = typeof other === "object" && other ? other.port : 0;
  });

  beforeEach(() => {
    hits = [];
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => switching.close(resolve));
  });

  it.each([
    "/page", "/GZIP", "/x-gzip", "/deflate", "/raw-deflate", "/br", "/cut-short", "/gzip-twice",
    "/identity-list", "/utf-8", "/compress",
  ])("reads %s as fetch would", async (path) => {
    await expect(fetchPublicText(at(path), OPTIONS, local)).resolves.toMatchObject({ status: 200, body: MENU });
  });

  it.each([
    ["a page", "/endless-page", "x".repeat(OPTIONS.maxBytes)],
    ["a body that decodes to nothing", "/endless-members", ""],
  ])("cuts off %s that never ends, instead of failing", async (_label, path, body) => {
    await expect(fetchPublicText(at(path), OPTIONS, local)).resolves.toMatchObject({ status: 200, body });
  });

  it("lets go of the deadline once the response is read", async () => {
    const deadline = new AbortController();
    const released = jest.spyOn(deadline.signal, "removeEventListener");
    await local(new URL(at("/page")), OPTIONS, deadline.signal);
    await new Promise((resolve) => setImmediate(resolve));
    expect(released).toHaveBeenCalledWith("abort", expect.any(Function));
  });

  it.each(["/empty-gzip-redirect", "/utf8-redirect"])("follows %s", async (path) => {
    await expect(fetchPublicText(at(path), OPTIONS, local)).resolves.toMatchObject({ body: MENU });
  });

  it("stops reading at the size cap", async () => {
    const response = await fetchPublicText(at("/large"), OPTIONS, local);
    expect(response.body).toHaveLength(OPTIONS.maxBytes);
  });

  it("stops decompressing at the size cap, so a bomb is never expanded", async () => {
    const decoders = jest.mocked(createGunzip);
    decoders.mockClear();
    const response = await fetchPublicText(at("/bomb"), OPTIONS, local);
    expect(response.body).toHaveLength(OPTIONS.maxBytes);
    const [created] = decoders.mock.results;
    expect(created?.value).toMatchObject({ destroyed: true, readableEnded: false });
  });

  it("rejects a switch of protocols instead of waiting forever", async () => {
    const url = `http://menu.example.com:${switchingPort}/`;
    await expect(fetchPublicText(url, OPTIONS, local)).rejects.toThrow("closed without a response");
  });

  it("times out even when the name lookup never answers", async () => {
    const stuck = createTransport(() => undefined);
    await expect(fetchPublicText(at("/page"), { ...OPTIONS, timeoutMs: 200 }, stuck)).rejects.toThrow("Timed out");
  });

  it("refuses a redirect to a private address without following it", async () => {
    await expect(fetchPublicText(at("/to-loopback"), OPTIONS, local)).rejects.toThrow(BlockedUrlError);
    expect(hits).toEqual(["/to-loopback"]);
  });

  it("gives up on a redirect loop", async () => {
    await expect(fetchPublicText(at("/loop"), OPTIONS, local)).rejects.toThrow("too many redirects");
    expect(hits).toHaveLength(6);
  });

  it("times out", async () => {
    await expect(fetchPublicText(at("/hang"), { ...OPTIONS, timeoutMs: 200 }, local)).rejects.toThrow();
  });

  it("never reaches a local server by address or by a name that resolves inward", async () => {
    await expect(fetchPublicText(`http://127.0.0.1:${port}/page`, OPTIONS)).rejects.toThrow(BlockedUrlError);
    const rebinding = createTransport(
      publicOnlyLookup((_hostname, _options, callback) => callback(null, [{ address: "127.0.0.1", family: 4 }])),
    );
    await expect(fetchPublicText(at("/page"), OPTIONS, rebinding)).rejects.toThrow("non-public address");
    expect(hits).toEqual([]);
  });

  it("refuses a huge redirect target without parsing it", async () => {
    const location = `http://a${"\u0301\u0327".repeat(100_000)}.com/`;
    const redirecting: Transport = async () => ({ status: 302, location, body: "" });
    const started = performance.now();
    await expect(fetchPublicText("https://menu.example.com/", OPTIONS, redirecting)).rejects.toThrow(
      "address too long",
    );
    expect(performance.now() - started).toBeLessThan(100);
  });

  it("checks every redirect target before requesting it", async () => {
    const requested: string[] = [];
    const redirecting: Transport = async (url) => {
      requested.push(url.href);
      return { status: 301, location: "http://169.254.169.254/latest/meta-data/", body: "" };
    };
    await expect(fetchPublicText("https://menu.example.com/", OPTIONS, redirecting)).rejects.toThrow(
      BlockedUrlError,
    );
    expect(requested).toEqual(["https://menu.example.com/"]);
  });
});
