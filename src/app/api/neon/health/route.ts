import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import {
  callNeonHelloFunction,
  isNeonObjectStorageConfigured,
  listNeonObjects,
  probeNeonAiGateway,
} from '@/lib/neon-services';

export const dynamic = 'force-dynamic';

export async function GET() {
  const results: Record<string, unknown> = {};

  // 1. Lakebase Postgres
  try {
    const r = await db.execute(sql`SELECT current_database() AS db, now() AS ts`);
    results.postgres = { ok: true, row: r.rows?.[0] ?? null };
  } catch (err) {
    results.postgres = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  // 2. Neon Function (hello)
  try {
    results.functions = await callNeonHelloFunction();
  } catch (err) {
    results.functions = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  // 3. Neon Object Storage (S3 bucket: uploads)
  try {
    if (!isNeonObjectStorageConfigured()) {
      results.objectStorage = { ok: false, error: 'Not configured' };
    } else {
      const keys = await listNeonObjects();
      results.objectStorage = { ok: true, keysCount: keys.length };
    }
  } catch (err) {
    results.objectStorage = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  // 4. Neon Auth
  results.auth = {
    ok: Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET),
    baseUrlSet: Boolean(process.env.NEON_AUTH_BASE_URL),
  };

  // 5. Neon AI Gateway
  try {
    results.aiGateway = await probeNeonAiGateway();
  } catch (err) {
    results.aiGateway = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  // 6. Neon Realtime
  results.realtime = {
    ok: Boolean(process.env.NEON_REALTIME_URL && process.env.NEON_REALTIME_SECRET),
    url: process.env.NEON_REALTIME_URL ?? null,
  };

  return NextResponse.json(results, { status: 200 });
}
