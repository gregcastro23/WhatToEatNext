import {
  deleteObjectKey,
  downloadObjectBytes,
  encodeWebpForPrefix,
  listPrefixObjects,
  loadR2Config,
  runWithConcurrency,
  STUB_MIN_BYTES,
  toWebpKey,
  uploadWebpObject,
  type AssetPrefix,
  type R2EnvConfig,
  type TranscodeStats,
} from "./lib/r2WebpTranscodeHelpers";

interface CliOptions {
  prefix: AssetPrefix;
  dryRun: boolean;
  force: boolean;
  pruneLegacyPng: boolean;
  concurrency: number;
}

function parseCliArgs(argv: readonly string[]): CliOptions {
  const rawPrefix = argv.find((a) => a.startsWith("--prefix="))?.slice("--prefix=".length);
  const prefix: AssetPrefix =
    rawPrefix === "recipes/" ? "recipes/" : rawPrefix === "ingredients/" ? "ingredients/" : "ingredients/";
  if (rawPrefix !== undefined && rawPrefix !== "ingredients/" && rawPrefix !== "recipes/") {
    throw new Error(`Invalid --prefix="${rawPrefix}". Expected "ingredients/" or "recipes/".`);
  }
  const rawConc = argv.find((a) => a.startsWith("--concurrency="))?.slice("--concurrency=".length);
  const parsedConc = rawConc ? Number.parseInt(rawConc, 10) : 8;
  const concurrency = Number.isFinite(parsedConc) && parsedConc >= 1 && parsedConc <= 24 ? parsedConc : 8;

  return {
    prefix,
    dryRun: argv.includes("--dry-run"),
    force: argv.includes("--force"),
    pruneLegacyPng: argv.includes("--prune-legacy-png"),
    concurrency,
  };
}

async function processSinglePng(
  cfg: R2EnvConfig,
  pngKey: string,
  pngSize: number,
  sizes: ReadonlyMap<string, number>,
  opts: CliOptions,
  stats: TranscodeStats,
): Promise<void> {
  const webpKey = toWebpKey(pngKey);
  const existingWebpSize = sizes.get(webpKey);
  stats.sourceBytesTotal += pngSize;

  if (pngSize < STUB_MIN_BYTES) {
    stats.skippedStubPng += 1;
    return;
  }

  if (!opts.force && existingWebpSize !== undefined && existingWebpSize >= STUB_MIN_BYTES) {
    stats.skippedExistingWebp += 1;
    stats.webpBytesTotal += existingWebpSize;
    if (opts.pruneLegacyPng && !opts.dryRun) {
      await deleteObjectKey(cfg, pngKey);
      stats.prunedPng += 1;
    }
    return;
  }

  if (opts.dryRun) {
    stats.transcoded += 1;
    return;
  }

  try {
    const rawPng = await downloadObjectBytes(cfg, pngKey);
    const webpBuf = await encodeWebpForPrefix(rawPng, opts.prefix);
    await uploadWebpObject(cfg, webpKey, webpBuf);
    stats.transcoded += 1;
    stats.webpBytesTotal += webpBuf.length;

    if (opts.pruneLegacyPng) {
      await deleteObjectKey(cfg, pngKey);
      stats.prunedPng += 1;
    }
  } catch (err) {
    stats.failed += 1;
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[transcode] Failed ${pngKey}: ${msg}`);
  }
}

async function main(): Promise<void> {
  const opts = parseCliArgs(process.argv.slice(2));
  const cfg = loadR2Config();
  const sizes = await listPrefixObjects(cfg, opts.prefix);

  const pngEntries = [...sizes.entries()]
    .filter(([key]) => key.toLowerCase().endsWith(".png"))
    .sort(([a], [b]) => a.localeCompare(b));

  const stats: TranscodeStats = {
    totalSourcePng: pngEntries.length,
    skippedExistingWebp: 0,
    skippedStubPng: 0,
    transcoded: 0,
    failed: 0,
    prunedPng: 0,
    sourceBytesTotal: 0,
    webpBytesTotal: 0,
  };

  console.log(
    `[transcode] prefix=${opts.prefix} pngCount=${pngEntries.length} dryRun=${opts.dryRun} force=${opts.force} pruneLegacyPng=${opts.pruneLegacyPng} concurrency=${opts.concurrency}`,
  );

  await runWithConcurrency(pngEntries, opts.concurrency, async ([pngKey, pngSize]) => {
    await processSinglePng(cfg, pngKey, pngSize, sizes, opts, stats);
  });

  const savedBytes = Math.max(0, stats.sourceBytesTotal - stats.webpBytesTotal);
  const pctSaved =
    stats.sourceBytesTotal > 0 ? ((savedBytes / stats.sourceBytesTotal) * 100).toFixed(1) : "0.0";

  console.log(
    JSON.stringify(
      {
        prefix: opts.prefix,
        dryRun: opts.dryRun,
        pruneLegacyPng: opts.pruneLegacyPng,
        ...stats,
        sourceMB: Number((stats.sourceBytesTotal / (1024 * 1024)).toFixed(2)),
        webpMB: Number((stats.webpBytesTotal / (1024 * 1024)).toFixed(2)),
        reductionPct: Number(pctSaved),
      },
      null,
      2,
    ),
  );

  if (stats.failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
