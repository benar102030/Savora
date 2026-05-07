import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

function getDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (!databaseUrl) {
    throw new Error(
      "Set DATABASE_URL or SUPABASE_DB_URL to your Supabase Postgres connection string.",
    );
  }
  return databaseUrl;
}

const databaseUrl = getDatabaseUrl();
const usesSupabase = /supabase\.com/i.test(databaseUrl);

function normalizeDatabaseUrl(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.delete("sslmode");

  if (/pooler\.supabase\.com$/i.test(parsed.hostname) && parsed.port === "5432") {
    parsed.port = "6543";
  }

  return parsed.toString();
}

const connectionString = normalizeDatabaseUrl(databaseUrl);

export const pool = new Pool({
  connectionString,
  ssl: usesSupabase ? { rejectUnauthorized: false } : undefined,
  max: 3,
  idleTimeoutMillis: 10_000,
});
export const db = drizzle(pool, { schema });

export * from "./schema";
