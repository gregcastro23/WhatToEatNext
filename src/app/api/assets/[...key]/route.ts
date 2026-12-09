import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7;
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const IMMUTABLE_CACHE_CONTROL = `public, max-age=${ONE_YEAR_SECONDS}, immutable`;
const LEGACY_CACHE_CONTROL = `public, max-age=${ONE_WEEK_SECONDS}, stale-while-revalidate=${ONE_WEEK_SECONDS}`;

let r2Client: S3Client | null = null;

function getR2Client(): S3Client | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) return null;

  r2Client ??= new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  return r2Client;
}

function contentTypeForKey(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".avif")) return "image/avif";
  return "application/octet-stream";
}

function cacheControlForKey(key: string): string {
  return key.toLowerCase().endsWith(".webp") ? IMMUTABLE_CACHE_CONTROL : LEGACY_CACHE_CONTROL;
}

function assetKeyFromParams(parts: string[]): string | null {
  try {
    const key = parts.map(decodeURIComponent).join("/");
    if (!key || key.includes("..") || key.startsWith("/")) return null;
    return key;
  } catch {
    return null;
  }
}

function isR2NotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const name: unknown = Reflect.get(error, "name");
  if (name === "NoSuchKey" || name === "NotFound") return true;
  const metadata: unknown = Reflect.get(error, "$metadata");
  if (typeof metadata === "object" && metadata !== null) {
    return Reflect.get(metadata, "httpStatusCode") === 404;
  }
  return false;
}

async function fetchR2Object(
  client: S3Client,
  bucket: string,
  key: string,
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const bytes = await object.Body?.transformToByteArray();
  if (!bytes || bytes.length === 0) return null;
  return {
    bytes,
    contentType: object.ContentType ?? contentTypeForKey(key),
  };
}

function buildAssetResponse(bytes: Uint8Array, contentType: string, key: string): NextResponse {
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": cacheControlForKey(key),
    },
  });
}

async function tryLoadWithWebpPreference(
  client: S3Client,
  bucket: string,
  key: string,
): Promise<{ bytes: Uint8Array; contentType: string; resolvedKey: string } | null> {
  if (key.toLowerCase().endsWith(".png")) {
    const webpKey = `${key.slice(0, -4)}.webp`;
    try {
      const webpObject = await fetchR2Object(client, bucket, webpKey);
      if (webpObject) {
        return { bytes: webpObject.bytes, contentType: "image/webp", resolvedKey: webpKey };
      }
    } catch (error) {
      if (!isR2NotFound(error)) throw error;
    }
  }
  const primaryObject = await fetchR2Object(client, bucket, key);
  if (!primaryObject) return null;
  return { ...primaryObject, resolvedKey: key };
}

export async function GET(
  _request: Request,
  props: { params: Promise<{ key: string[] }> },
): Promise<NextResponse> {
  const { key: parts } = await props.params;
  const key = assetKeyFromParams(parts);
  if (!key) {
    return NextResponse.json({ error: "Invalid asset key" }, { status: 400 });
  }

  const bucket = process.env.R2_BUCKET_NAME;
  const client = getR2Client();
  if (!bucket || !client) {
    return NextResponse.json({ error: "Asset storage is not configured" }, { status: 503 });
  }

  try {
    const resolved = await tryLoadWithWebpPreference(client, bucket, key);
    if (!resolved) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }
    return buildAssetResponse(resolved.bytes, resolved.contentType, resolved.resolvedKey);
  } catch (error) {
    const notFound = isR2NotFound(error);
    return NextResponse.json(
      { error: notFound ? "Asset not found" : "Failed to load asset" },
      { status: notFound ? 404 : 502 },
    );
  }
}
