import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.TURSO_DATABASE_URL;
if (!url) {
  throw new Error("TURSO_DATABASE_URL is not set");
}

export const libsql = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(libsql, { schema });
export type DB = typeof db;

// MEASUREMENT ONLY (branch perf-trace, never merged): DB_TRACE=1 logs every
// round trip to the database on stderr, to count them per request.
if (process.env.DB_TRACE === "1") {
  const c = libsql as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
  for (const m of ["execute", "batch", "transaction"]) {
    const orig = c[m].bind(libsql);
    c[m] = async (...a: unknown[]) => {
      const first = a[0] as { sql?: string } | string | unknown[];
      const what = m === "execute" ? (typeof first === "string" ? first : (first as { sql?: string }).sql) : m === "batch" ? `batch of ${(first as unknown[]).length}` : "begin";
      console.error(`[db] ${m} ${String(what).replace(/\s+/g, " ").slice(0, 80)}`);
      return orig(...a);
    };
  }
}
