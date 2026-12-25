// Applies the database setup to the Postgres in DATABASE_URL (Neon, or a local
// Postgres for development):
//   1. db/neon-compat.sql (roles, auth.uid(), auth.users; safe to rerun)
//   2. every file in db/migrations that has not run yet, in name order, each in
//      its own transaction, recorded in meta.schema_migrations
//   3. with --seed, db/seed.sql (districts, towns, subjects, levels; it upserts,
//      so rerunning it is safe)
//
// Usage: DATABASE_URL=postgres://... node scripts/db-migrate.mjs [--seed] [--dry-run]
// Use Neon's direct connection string (the host without "-pooler").
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const seed = args.has("--seed");
const dryRun = args.has("--dry-run");

// verify-full keeps checking the server's certificate (see withVerifiedSsl in lib/db/env.ts).
const connectionString = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL)?.replace(
  /([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/,
  "$1verify-full",
);
if (!connectionString) {
  console.error("Set DATABASE_URL (or DATABASE_URL_UNPOOLED) first. See README: Neon setup.");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();

async function runFile(file) {
  const sql = await readFile(path.join(root, file), "utf8");
  await client.query("begin");
  try {
    await client.query(sql);
    if (file.startsWith("db/migrations/")) {
      await client.query("insert into meta.schema_migrations (version) values ($1)", [
        path.basename(file),
      ]);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw new Error(`${file}: ${error.message}`);
  }
}

try {
  await client.query("create schema if not exists meta");
  await client.query(
    "create table if not exists meta.schema_migrations (version text primary key, applied_at timestamptz not null default now())",
  );
  const applied = new Set(
    (await client.query("select version from meta.schema_migrations")).rows.map(
      (row) => row.version,
    ),
  );
  const pending = (await readdir(path.join(root, "db/migrations")))
    .filter((name) => name.endsWith(".sql") && !applied.has(name))
    .sort();

  console.log(
    pending.length === 0
      ? "Database is up to date."
      : `Migrations to run:\n${pending.map((name) => `  ${name}`).join("\n")}`,
  );
  if (dryRun) {
    process.exit(0);
  }

  await runFile("db/neon-compat.sql");
  for (const name of pending) {
    await runFile(`db/migrations/${name}`);
    console.log(`Applied ${name}`);
  }
  if (seed) {
    await runFile("db/seed.sql");
    console.log("Loaded db/seed.sql");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
