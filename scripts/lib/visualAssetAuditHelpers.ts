import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

export type AssetClassification =
  | "MISSING"
  | "EXTERNAL_HOTLINK"
  | "DUPLICATE_FALLBACK"
  | "WEAK_TECH"
  | "WEAK_VISUAL"
  | "OK";

export interface ImageTechMeta {
  exists: boolean;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  format: string | null;
  extMismatch: boolean;
}

export interface AuditedAsset {
  id: string;
  label: string;
  domain: string;
  ref: string | null;
  classification: AssetClassification;
  reasons: string[];
  tech?: ImageTechMeta;
  extra?: Record<string, string | number | boolean | null>;
}

export interface R2InventoryResult {
  configured: boolean;
  reachable: boolean;
  objectCount: number;
  sizesByKey: Map<string, number>;
  error?: string;
}

const RASTER_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export function normalizeAssetRelPath(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("/api/assets/")) {
    return trimmed.slice("/api/assets/".length);
  }
  return trimmed.replace(/^\/+/, "");
}

export async function inspectPublicRaster(
  publicRoot: string,
  refPath: string,
): Promise<ImageTechMeta> {
  const cleanRel = refPath.split("?")[0]?.replace(/^\/+/, "") ?? "";
  const absPath = path.join(publicRoot, cleanRel);
  if (!existsSync(absPath)) {
    return {
      exists: false,
      sizeBytes: 0,
      width: null,
      height: null,
      format: null,
      extMismatch: false,
    };
  }
  const sizeBytes = statSync(absPath).size;
  const ext = path.extname(absPath).toLowerCase().replace(".", "");
  try {
    const meta = await sharp(absPath).metadata();
    const fmt = meta.format ?? null;
    const extMismatch =
      fmt !== null &&
      !((ext === "jpg" || ext === "jpeg") && fmt === "jpeg") &&
      ext !== fmt;
    return {
      exists: true,
      sizeBytes,
      width: meta.width ?? null,
      height: meta.height ?? null,
      format: fmt,
      extMismatch,
    };
  } catch {
    return {
      exists: true,
      sizeBytes,
      width: null,
      height: null,
      format: null,
      extMismatch: false,
    };
  }
}

export function evaluateTechReasons(
  tech: ImageTechMeta,
  refPath: string,
): string[] {
  const reasons: string[] = [];
  if (!tech.exists) {
    reasons.push("missing_file_on_disk");
    return reasons;
  }
  if (tech.sizeBytes < 10_240) reasons.push(`small_stub_${tech.sizeBytes}B`);
  if (tech.width !== null && tech.height !== null) {
    if (tech.width < 480 || tech.height < 480) {
      reasons.push(`low_res_${tech.width}x${tech.height}`);
    }
    const ratio = tech.width / Math.max(tech.height, 1);
    if (ratio > 2.2 || ratio < 0.45) {
      reasons.push(`extreme_aspect_${ratio.toFixed(2)}`);
    }
  }
  const ext = path.extname(refPath).toLowerCase();
  if ((ext === ".png" || tech.format === "png") && tech.sizeBytes > 400_000) {
    reasons.push(`oversized_png_${Math.round(tech.sizeBytes / 1024)}KB`);
  }
  if (tech.extMismatch) {
    reasons.push(`format_mismatch_ext_${ext}_actual_${tech.format ?? "unknown"}`);
  }
  return reasons;
}

export function pickClassification(
  ref: string | null,
  isDup: boolean,
  techReasons: string[],
  visualFlag: string | null,
): { classification: AssetClassification; reasons: string[] } {
  const reasons: string[] = [];
  if (!ref || ref.trim() === "" || /placeholder|no-image/i.test(ref)) {
    return { classification: "MISSING", reasons: ["no_image_ref"] };
  }
  if (isExternalUrl(ref)) reasons.push("external_hotlink");
  if (isDup) reasons.push("duplicate_fallback");
  reasons.push(...techReasons);
  if (visualFlag) reasons.push(`visual:${visualFlag}`);

  if (isExternalUrl(ref)) return { classification: "EXTERNAL_HOTLINK", reasons };
  if (isDup) return { classification: "DUPLICATE_FALLBACK", reasons };
  if (techReasons.length > 0) return { classification: "WEAK_TECH", reasons };
  if (visualFlag) return { classification: "WEAK_VISUAL", reasons };
  return { classification: "OK", reasons };
}

export function listFilesRecursive(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRecursive(full));
    else out.push(full);
  }
  return out;
}

export interface StaticCodeImageRef {
  file: string;
  line: number;
  ref: string;
  kind: "local_path" | "external_url";
  missingOnDisk: boolean;
}

export function scanStaticCodeImageRefs(repoRoot: string): StaticCodeImageRef[] {
  const roots = [
    path.join(repoRoot, "src/app"),
    path.join(repoRoot, "src/components"),
    path.join(repoRoot, "src/data"),
  ];
  const publicRoot = path.join(repoRoot, "public");
  const hits: StaticCodeImageRef[] = [];
  const localRe = /["'`](\/(?:images\/|hero-|icon-|favicon|og-|apple-touch|alchm-icon|Aklogo)[^"'`?${}<>]+)["'`]/g;
  const extRe = /["'`](https?:\/\/(?:images\.unsplash|upload\.wikimedia|commons\.wikimedia|assets\.alchm\.kitchen)[^"'`]+)["'`]/g;

  for (const root of roots) {
    for (const file of listFilesRecursive(root)) {
      if (!/\.(tsx?|jsx?)$/.test(file)) continue;
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((lineText, idx) => {
        for (const m of lineText.matchAll(localRe)) {
          const ref = m[1] ?? "";
          if (ref.endsWith("/")) continue;
          const missingOnDisk = !existsSync(path.join(publicRoot, ref.slice(1)));
          hits.push({
            file: path.relative(repoRoot, file),
            line: idx + 1,
            ref,
            kind: "local_path",
            missingOnDisk,
          });
        }
        for (const m of lineText.matchAll(extRe)) {
          hits.push({
            file: path.relative(repoRoot, file),
            line: idx + 1,
            ref: m[1] ?? "",
            kind: "external_url",
            missingOnDisk: false,
          });
        }
      });
    }
  }
  return hits;
}

export async function auditPublicRasters(publicRoot: string): Promise<AuditedAsset[]> {
  const files = listFilesRecursive(publicRoot).filter((f) =>
    RASTER_EXTS.has(path.extname(f).toLowerCase()),
  );
  const items: AuditedAsset[] = [];
  for (const abs of files) {
    const rel = `/${path.relative(publicRoot, abs)}`;
    const tech = await inspectPublicRaster(publicRoot, rel);
    const techReasons = evaluateTechReasons(tech, rel);
    const classification: AssetClassification = techReasons.length > 0 ? "WEAK_TECH" : "OK";
    items.push({
      id: rel,
      label: rel,
      domain: "public_rasters",
      ref: rel,
      classification,
      reasons: techReasons,
      tech,
    });
  }
  return items;
}

export async function listR2Objects(): Promise<R2InventoryResult> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    return { configured: false, reachable: false, objectCount: 0, sizesByKey: new Map() };
  }
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  const sizesByKey = new Map<string, number>();
  try {
    let token: string | undefined;
    do {
      const res = await client.send(
        new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token }),
        { abortSignal: AbortSignal.timeout(5000) },
      );
      for (const obj of res.Contents ?? []) {
        if (obj.Key) sizesByKey.set(obj.Key, obj.Size ?? 0);
      }
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
    return { configured: true, reachable: true, objectCount: sizesByKey.size, sizesByKey };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { configured: true, reachable: false, objectCount: 0, sizesByKey, error: msg };
  }
}
