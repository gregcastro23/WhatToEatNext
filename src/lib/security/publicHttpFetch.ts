/**
 * Fetching a URL a user supplied, without reaching anything private.
 *
 * Only http(s) to public addresses: the URL and every redirect are checked, and
 * the connection resolves the host through a lookup that refuses any
 * non-public address, so a name cannot pass the check and then resolve inward
 * (DNS rebinding). Server only.
 *
 * At most `maxBytes` are read from the network and at most `maxBytes` come out
 * of decompression, within `timeoutMs`. Bun (which production runs) buffers
 * response headers itself before they can be counted.
 *
 * @file src/lib/security/publicHttpFetch.ts
 */

import { isUtf8 } from "node:buffer";
import { lookup as dnsLookup, type LookupAddress, type LookupAllOptions } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { readPageBody } from "./cappedBody";

export class BlockedUrlError extends Error {
  constructor(reason: string) {
    super(`Refused to fetch: ${reason}`);
    this.name = "BlockedUrlError";
  }
}

// IPv4 rules also match IPv4-mapped IPv6 addresses (`::ffff:a.b.c.d`).
const NON_PUBLIC_IPV4: ReadonlyArray<[string, number]> = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];
// `::/96` covers `::`, `::1` and the deprecated IPv4-compatible form.
const NON_PUBLIC_IPV6: ReadonlyArray<[string, number]> = [
  ["::", 96], ["::ffff:0:0:0", 96], ["64:ff9b::", 96], ["64:ff9b:1::", 48], ["100::", 64], ["2001::", 32],
  ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20], ["5f00::", 16], ["fc00::", 7], ["fe80::", 10],
  ["fec0::", 10], ["ff00::", 8],
];
const NON_PUBLIC = new BlockList();
for (const [network, prefix] of NON_PUBLIC_IPV4) NON_PUBLIC.addSubnet(network, prefix, "ipv4");
for (const [network, prefix] of NON_PUBLIC_IPV6) NON_PUBLIC.addSubnet(network, prefix, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  // A zone id (`%`) only means something for a local link.
  if (family === 0 || address.includes("%")) return false;
  return !NON_PUBLIC.check(address, family === 4 ? "ipv4" : "ipv6");
}

/** No real menu address is longer, and parsing a huge one stalls the server. */
export const MAX_URL_LENGTH = 2048;

/** The URL if it may be fetched; throws {@link BlockedUrlError} otherwise. */
export function parsePublicHttpUrl(raw: string): URL {
  if (raw.length > MAX_URL_LENGTH) throw new BlockedUrlError("address too long");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BlockedUrlError("not a URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedUrlError("only http and https");
  if (url.username || url.password) throw new BlockedUrlError("no credentials in URLs");
  // Trailing dots, matched only from the first of a run: a long run stays linear.
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/(?<!\.)\.+$/, "").toLowerCase();
  if (isIP(host)) {
    if (!isPublicAddress(host)) throw new BlockedUrlError("non-public address");
  } else if (!host.includes(".") || /(^|\.)(localhost|local|internal|home\.arpa)$/.test(host)) {
    throw new BlockedUrlError("non-public host name");
  }
  return url;
}

/** True when {@link parsePublicHttpUrl} accepts the URL (no DNS lookup). */
export function isPublicHttpUrl(raw: string): boolean {
  try {
    parsePublicHttpUrl(raw);
    return true;
  } catch {
    return false;
  }
}

export type Resolve = (
  hostname: string,
  options: LookupAllOptions,
  callback: (error: NodeJS.ErrnoException | null, addresses?: LookupAddress[]) => void,
) => void;

/** A `lookup` for outbound sockets that fails when any resolved address is not public. */
export function publicOnlyLookup(resolve: Resolve = dnsLookup): LookupFunction {
  return (hostname, options, callback) => {
    resolve(hostname, { ...options, all: true }, (error, addresses = []) => {
      const [first] = addresses;
      if (error || !first) {
        callback(error ?? new BlockedUrlError(`${hostname} did not resolve`), "", 4);
      } else if (!addresses.every((entry) => isPublicAddress(entry.address))) {
        callback(new BlockedUrlError(`${hostname} resolves to a non-public address`), "", 4);
      } else if (options.all) {
        callback(null, addresses);
      } else {
        callback(null, first.address, first.family);
      }
    });
  };
}

export interface RawResponse {
  status: number;
  location: string | undefined;
  body: string;
}

export interface FetchOptions {
  headers: Record<string, string>;
  timeoutMs: number;
  maxBytes: number;
}

export type Transport = (url: URL, options: FetchOptions, signal: AbortSignal) => Promise<RawResponse>;

/** `node:http` reads header bytes as latin1; servers send non-ASCII targets as UTF-8. */
function decodeLocation(location: string): string {
  const bytes = Buffer.from(location, "latin1");
  return isUtf8(bytes) ? bytes.toString("utf8") : location;
}

async function readResponse(response: http.IncomingMessage, maxBytes: number): Promise<RawResponse> {
  const status = response.statusCode ?? 0;
  try {
    if (status >= 200 && status < 300) {
      const body = await readPageBody(response, maxBytes);
      return { status, location: undefined, body: body.toString("utf8") };
    }
    // Only the status and target matter here: the body is never read or decoded.
    const { location } = response.headers;
    return { status, location: location === undefined ? undefined : decodeLocation(location), body: "" };
  } finally {
    response.destroy();
  }
}

/** The response to a request, or why none came. */
function exchange(request: http.ClientRequest, maxBytes: number): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    let answered = false;
    // Once there is a response, reading it reports what goes wrong. (Cutting a
    // body off at the cap raises an "aborted" error that must not fail it.)
    const failed = (error: Error): void => {
      if (!answered) reject(error);
    };
    request.on("error", failed);
    // A protocol switch can end the request with neither a response nor an error.
    request.on("close", () => failed(new Error("Connection closed without a response")));
    request.on("response", (response) => {
      answered = true;
      // Listened to so that a late error cannot crash the process.
      response.on("error", () => undefined);
      readResponse(response, maxBytes).then(resolve, reject);
    });
  });
}

/** One GET over node http(s), connecting only to what `lookup` returns. */
export function createTransport(lookup: LookupFunction): Transport {
  return async (url, options, signal) => {
    // agent: false — never reuse a socket opened without this lookup. The
    // signal is not handed to http: Bun would hold each body until it fires.
    const init = { agent: false, headers: options.headers, lookup };
    const request = url.protocol === "https:" ? https.get(url, init) : http.get(url, init);
    // Settles at the deadline even when the runtime reports nothing (a stuck DNS lookup).
    let abort = (): void => undefined;
    const deadline = new Promise<never>((_resolve, reject) => {
      abort = (): void => reject(new Error("Timed out fetching the page"));
      signal.addEventListener("abort", abort, { once: true });
    });
    try {
      return await Promise.race([exchange(request, options.maxBytes), deadline]);
    } finally {
      signal.removeEventListener("abort", abort);
      request.destroy();
    }
  };
}

const publicTransport = createTransport(publicOnlyLookup());
const MAX_REDIRECTS = 5;

/** GET a public URL, following redirects only to other public URLs. */
export async function fetchPublicText(
  raw: string,
  options: FetchOptions,
  transport: Transport = publicTransport,
): Promise<RawResponse> {
  const signal = AbortSignal.timeout(options.timeoutMs);
  let url = parsePublicHttpUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    signal.throwIfAborted();
    const response = await transport(url, options, signal);
    if (response.status < 300 || response.status >= 400 || !response.location) return response;
    // Checked before `new URL`, which stalls on a huge address (quadratic in Bun).
    if (response.location.length > MAX_URL_LENGTH) throw new BlockedUrlError("address too long");
    url = parsePublicHttpUrl(new URL(response.location, url).href);
  }
  throw new BlockedUrlError("too many redirects");
}
