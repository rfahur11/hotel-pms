import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// TECH-LOCK: drizzle-orm 0.45.4 + pg Pool (B8: bounded connection pool)
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('FATAL: DATABASE_URL environment variable is not set.');
}

const globalForDb = globalThis as unknown as { pgPool?: Pool };

const isLocalDb =
  databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
const useSsl =
  !databaseUrl.includes('sslmode=disable') &&
  (!isLocalDb || databaseUrl.includes('sslmode=require'));

export const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: databaseUrl,
    max: process.env.NETLIFY ? 5 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pgPool = pool;
}

export const db = drizzle(pool, { schema });
export type DbClient = typeof db;
