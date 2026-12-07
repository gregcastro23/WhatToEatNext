/**
 * Reading a body from a server we do not trust: never more than `maxBytes`,
 * as received or as decompressed. Server only.
 *
 * @file src/lib/security/cappedBody.ts
 */

import { constants, createBrotliDecompress, createGunzip, createInflate, createInflateRaw } from "node:zlib";
import type { IncomingMessage } from "node:http";
import type { Readable, Transform } from "node:stream";

/** `Content-Encoding` values meaning the bytes are the page itself. */
const PLAIN_ENCODINGS = new Set(["", "identity", "none", "utf-8", "utf8"]);
const MAX_ENCODINGS = 3;
// The flush settings accept a body cut short, as `fetch` does.
const FLUSH = { finishFlush: constants.Z_SYNC_FLUSH };

/** Whether `body` starts with a zlib header; some servers send `deflate` without one. */
function hasZlibHeader(body: Buffer): boolean {
  return body.length >= 2 && (body.readUInt8(0) & 0x0f) === 8 && body.readUInt16BE(0) % 31 === 0;
}

function decoderFor(encoding: string, body: Buffer): Transform | null {
  if (encoding === "gzip" || encoding === "x-gzip") return createGunzip(FLUSH);
  if (encoding === "deflate") return hasZlibHeader(body) ? createInflate(FLUSH) : createInflateRaw(FLUSH);
  if (encoding === "br") return createBrotliDecompress({ finishFlush: constants.BROTLI_OPERATION_FLUSH });
  return null;
}

/**
 * Reads at most `maxBytes`. Leaving the loop destroys the stream, so an endless
 * body stops arriving and a small compressed one stops expanding.
 */
async function readCapped(stream: Readable, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    if (!Buffer.isBuffer(chunk)) continue;
    chunks.push(chunk);
    size += chunk.length;
    if (size >= maxBytes) break;
  }
  return Buffer.concat(chunks).subarray(0, maxBytes);
}

/** Undoes `Content-Encoding`. An unknown encoding leaves the bytes as sent, as `fetch` does. */
async function decodeBody(sent: Buffer, header: string, maxBytes: number): Promise<Buffer> {
  const encodings = header
    .toLowerCase()
    .split(",")
    .map((token) => token.trim())
    .filter((token) => !PLAIN_ENCODINGS.has(token));
  if (encodings.length > MAX_ENCODINGS) throw new Error("Too many content encodings");
  let body = sent;
  // Listed in the order applied, so undone in reverse.
  for (const encoding of encodings.reverse()) {
    const decoder = decoderFor(encoding, body);
    if (!decoder) return sent;
    decoder.end(body);
    body = await readCapped(decoder, maxBytes);
  }
  return body;
}

/** The response body, decoded and cut at `maxBytes`. */
export async function readPageBody(response: IncomingMessage, maxBytes: number): Promise<Buffer> {
  // Capped as sent, before decoding: Bun buffers whatever arrives, however slowly it decodes.
  const sent = await readCapped(response, maxBytes);
  return decodeBody(sent, response.headers["content-encoding"] ?? "", maxBytes);
}
