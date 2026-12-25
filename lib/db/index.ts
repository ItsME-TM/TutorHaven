import "server-only";
import pg from "pg";
import { databaseUrl } from "./env";

/**
 * Postgres access for Neon. Every query runs in a short transaction that first
 * switches to the role the caller should have:
 *
 * - anonDb(): role `anon`. Public pages; RLS shows only live tutors etc.
 * - userDb(id): role `authenticated` with auth.uid() = id. The signed-in user;
 *   RLS limits them to their own rows (or everything, for admins).
 * - serviceDb(): the database owner, not limited by RLS. Only use it on the
 *   server after checking who the caller is (tracking, reports, account delete).
 *
 * See db/neon-compat.sql for how auth.uid() and the roles are set up.
 */

// Return dates as ISO strings and counts as numbers, like the rest of the app expects.
const TIMESTAMPTZ = 1184;
const TIMESTAMP = 1114;
const INT8 = 20;
const NUMERIC = 1700;
const DATE = 1082;

/** "2026-12-10 04:22:39.12+05:30" -> "2026-12-09T22:52:39.120Z" */
export function pgTimestampToIso(value: string): string {
  const normalized = value.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

pg.types.setTypeParser(TIMESTAMPTZ, pgTimestampToIso);
pg.types.setTypeParser(TIMESTAMP, (value) => pgTimestampToIso(`${value}+00`));
pg.types.setTypeParser(INT8, (value) => Number(value));
pg.types.setTypeParser(NUMERIC, (value) => Number(value));
// Plain dates stay "2026-12-15" (no time zone shift).
pg.types.setTypeParser(DATE, (value) => value);

let pool: pg.Pool | null = null;

function getPool(): pg.Pool {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set (see README: Neon setup).");
  }
  pool ??= new pg.Pool({
    connectionString: databaseUrl,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  return pool;
}

export type Queryable = {
  /** All rows. */
  many<T>(text: string, values?: unknown[]): Promise<T[]>;
  /** The first row, or null. */
  one<T>(text: string, values?: unknown[]): Promise<T | null>;
  /** Runs a statement and returns the number of rows it touched. */
  exec(text: string, values?: unknown[]): Promise<number>;
};

export type Db = Queryable & {
  /** Runs several statements in one transaction (all or nothing). */
  tx<T>(work: (db: Queryable) => Promise<T>): Promise<T>;
};

type Role = "anon" | "authenticated" | "service";

function queryable(client: pg.PoolClient): Queryable {
  return {
    async many<T>(text: string, values: unknown[] = []) {
      return (await client.query(text, values)).rows as T[];
    },
    async one<T>(text: string, values: unknown[] = []) {
      return ((await client.query(text, values)).rows[0] as T | undefined) ?? null;
    },
    async exec(text: string, values: unknown[] = []) {
      return (await client.query(text, values)).rowCount ?? 0;
    },
  };
}

async function inTransaction<T>(
  role: Role,
  userId: string | null,
  work: (db: Queryable) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    // One message for all three, so opening a transaction takes one trip to the database, not three.
    const jwtRole = role === "service" ? "service_role" : role;
    // Role names are fixed strings, never user input. The user id is escaped.
    const setRole = role === "service" ? "" : `set local role ${role};`;
    const sub = client.escapeLiteral(role === "service" ? "" : (userId ?? ""));
    await client.query(
      `begin; ${setRole} select set_config('request.jwt.claim.role', '${jwtRole}', true), set_config('request.jwt.claim.sub', ${sub}, true)`,
    );
    const result = await work(queryable(client));
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

function db(role: Role, userId: string | null): Db {
  return {
    many: (text, values) => inTransaction(role, userId, (q) => q.many(text, values)),
    one: (text, values) => inTransaction(role, userId, (q) => q.one(text, values)),
    exec: (text, values) => inTransaction(role, userId, (q) => q.exec(text, values)),
    tx: (work) => inTransaction(role, userId, work),
  };
}

export function anonDb(): Db {
  return db("anon", null);
}

export function userDb(userId: string): Db {
  return db("authenticated", userId);
}

export function serviceDb(): Db {
  return db("service", null);
}

/** Postgres error code, e.g. "23505" for a unique violation. */
export function pgErrorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
