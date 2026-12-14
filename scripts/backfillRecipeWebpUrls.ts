/**
 * Backfill stale top-level R2 recipe/ingredient .png URLs in Postgres `recipes`
 * (`image_url` and `read_model->>'image_url'`) to their verified .webp siblings.
 *
 * Dry run by default; pass `--apply` to commit in a single transaction.
 */
import pg from "pg";

const PATTERN = "^https://assets\\.alchm\\.kitchen/(recipes|ingredients)/[^/?#]+\\.png$";
const APPLY = process.argv.includes("--apply");

interface RecipeUrlRow {
  id: string;
  image_url: string | null;
  rm_image_url: string | null;
}

const connectionString = process.env.DATABASE_PUBLIC_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  console.error("FATAL: DATABASE_PUBLIC_URL (or DATABASE_URL) is required.");
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

try {
  const { rows } = await client.query<RecipeUrlRow>(
    `SELECT id::text, image_url, read_model->>'image_url' AS rm_image_url
       FROM recipes
      WHERE image_url ~* $1 OR (read_model->>'image_url') ~* $1
      ORDER BY id`,
    [PATTERN],
  );

  console.log(`Matched recipes rows with stale R2 .png URLs: ${rows.length}`);
  for (const sample of rows.slice(0, 3)) {
    const before = sample.image_url ?? sample.rm_image_url ?? "";
    console.log(`  sample ${sample.id}: ${before} -> ${before.replace(/\.png$/i, ".webp")}`);
  }

  if (!APPLY) {
    console.log("DRY RUN — pass --apply to update in one transaction.");
    process.exit(0);
  }

  await client.query("BEGIN");
  try {
    const updated = await client.query(
      `UPDATE recipes
          SET image_url = CASE
                WHEN image_url ~* $1 THEN regexp_replace(image_url, '\\.png$', '.webp', 'i')
                ELSE image_url
              END,
              read_model = CASE
                WHEN read_model IS NOT NULL AND (read_model->>'image_url') ~* $1
                THEN jsonb_set(
                  read_model,
                  '{image_url}',
                  to_jsonb(regexp_replace(read_model->>'image_url', '\\.png$', '.webp', 'i')),
                  true
                )
                ELSE read_model
              END
        WHERE image_url ~* $1 OR (read_model->>'image_url') ~* $1`,
      [PATTERN],
    );

    const { rows: [verify] } = await client.query<{ rem: number }>(
      `SELECT count(*)::int AS rem
         FROM recipes
        WHERE image_url ~* $1 OR (read_model->>'image_url') ~* $1`,
      [PATTERN],
    );
    const remaining = verify?.rem ?? -1;
    if (remaining !== 0) {
      throw new Error(`Expected 0 remaining .png rows after update, found ${remaining}`);
    }

    await client.query("COMMIT");
    console.log(`COMMIT ok — updated ${updated.rowCount ?? 0} row(s), 0 remaining.`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
} finally {
  await client.end();
}
