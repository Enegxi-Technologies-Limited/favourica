import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

// Reuse one connection pool across hot reloads in development. Only the pool: the Drizzle wrapper is
// rebuilt on each reload so it always has the current schema (a new column shows up without a restart).
const globalForDb = globalThis as unknown as { favouricaPool?: postgres.Sql };

function pool() {
  const { DATABASE_URL, DATABASE_POOL_MAX } = env();
  // prepare: false keeps us compatible with transaction-mode poolers (Supabase, Neon).
  const client = globalForDb.favouricaPool ?? postgres(DATABASE_URL, { max: DATABASE_POOL_MAX, prepare: false });
  if (process.env.NODE_ENV !== "production") globalForDb.favouricaPool = client;
  return client;
}

export const db = drizzle(pool(), { schema });

export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
/** Functions that work inside or outside a transaction accept either. */
export type Executor = Database | Transaction;

/** The Postgres error code behind a (possibly Drizzle-wrapped) query error. */
export const pgErrorCode = (error: unknown) => {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.cause?.code ?? e?.code;
};

/**
 * Runs a transaction again when Postgres aborted it to break a deadlock (40P01) or a serialization
 * conflict (40001). Two people booking the same time at the same moment deadlock on the no-overlap
 * constraint: Postgres lets one through and aborts the other, whose retry then sees the slot taken.
 */
export async function retryOnConflict<T>(run: () => Promise<T>, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      const code = pgErrorCode(error);
      if (attempt >= attempts || (code !== "40P01" && code !== "40001")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 80 * attempt));
    }
  }
}

export { schema };
