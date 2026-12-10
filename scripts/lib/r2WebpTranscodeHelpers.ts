import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  type _Object,
} from "@aws-sdk/client-s3";
import sharp from "sharp";

export type AssetPrefix = "ingredients/" | "recipes/";

export interface R2EnvConfig {
  bucket: string;
  client: S3Client;
}

export interface TranscodeStats {
  totalSourcePng: number;
  skippedExistingWebp: number;
  skippedStubPng: number;
  transcoded: number;
  failed: number;
  prunedPng: number;
  sourceBytesTotal: number;
  webpBytesTotal: number;
}

export const STUB_MIN_BYTES = 10_240;
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

export function loadR2Config(): R2EnvConfig {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "Missing Cloudflare R2 credentials (CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).",
    );
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  return { bucket, client };
}

export async function listPrefixObjects(
  cfg: R2EnvConfig,
  prefix: AssetPrefix,
): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  let continuationToken: string | undefined;

  do {
    const page = await cfg.client.send(
      new ListObjectsV2Command({
        Bucket: cfg.bucket,
        Prefix: prefix,
        ...(continuationToken ? { ContinuationToken: continuationToken } : {}),
      }),
    );
    const contents: _Object[] = page.Contents ?? [];
    for (const item of contents) {
      if (item.Key && typeof item.Size === "number") {
        sizes.set(item.Key, item.Size);
      }
    }
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);

  return sizes;
}

export async function encodeWebpForPrefix(
  pngBytes: Uint8Array,
  prefix: AssetPrefix,
): Promise<Buffer> {
  if (prefix === "ingredients/") {
    return sharp(pngBytes)
      .resize(640, 640, { fit: "cover" })
      .webp({ quality: 80 })
      .toBuffer();
  }
  return sharp(pngBytes)
    .resize(960, 720, { fit: "cover" })
    .webp({ quality: 82 })
    .toBuffer();
}

export async function downloadObjectBytes(
  cfg: R2EnvConfig,
  key: string,
): Promise<Uint8Array> {
  const res = await cfg.client.send(
    new GetObjectCommand({ Bucket: cfg.bucket, Key: key }),
  );
  const bytes = await res.Body?.transformToByteArray();
  if (!bytes || bytes.length === 0) {
    throw new Error(`Empty R2 body for ${key}`);
  }
  return bytes;
}

export async function uploadWebpObject(
  cfg: R2EnvConfig,
  key: string,
  body: Buffer,
): Promise<void> {
  await cfg.client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: body,
      ContentType: "image/webp",
      CacheControl: IMMUTABLE_CACHE_CONTROL,
    }),
  );
}

export async function deleteObjectKey(cfg: R2EnvConfig, key: string): Promise<void> {
  await cfg.client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
}

export function toWebpKey(pngKey: string): string {
  return `${pngKey.slice(0, -4)}.webp`;
}

export async function runWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length || 1));
  const runners = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      const item = items[idx];
      if (item !== undefined) {
        await worker(item);
      }
    }
  });
  await Promise.all(runners);
}
