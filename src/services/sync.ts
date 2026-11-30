import { sql } from 'drizzle-orm';
import { db } from '@/db';

export interface SyncPulsePayload {
  r: [number, number]; // [timestampEpochSeconds, count] for reservations (bookings)
  b: [number, number]; // [timestampEpochSeconds, count] for ballroom inquiries
  m: [number, number]; // [timestampEpochSeconds, count] for physical rooms
  v: [number, number]; // [timestampEpochSeconds, count] for social videos
  s: number;           // timestampEpochSeconds for hotel settings
}

interface RawPulseRow extends Record<string, unknown> {
  res_t: string | number | null;
  res_c: string | number | null;
  bi_t: string | number | null;
  bi_c: string | number | null;
  rm_t: string | number | null;
  rm_c: string | number | null;
  vid_t: string | number | null;
  vid_c: string | number | null;
  set_t: string | number | null;
}

export async function getSyncPulse(): Promise<SyncPulsePayload> {
  const queryResult = await db.execute<RawPulseRow>(sql`
    SELECT
      COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM bookings), 0) AS res_t,
      COALESCE((SELECT COUNT(*)::int FROM bookings), 0) AS res_c,
      COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM ballroom_inquiries), 0) AS bi_t,
      COALESCE((SELECT COUNT(*)::int FROM ballroom_inquiries), 0) AS bi_c,
      COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM rooms), 0) AS rm_t,
      COALESCE((SELECT COUNT(*)::int FROM rooms), 0) AS rm_c,
      COALESCE((SELECT EXTRACT(EPOCH FROM MAX(created_at))::bigint FROM social_highlights), 0) AS vid_t,
      COALESCE((SELECT COUNT(*)::int FROM social_highlights), 0) AS vid_c,
      COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM hotel_settings), 0) AS set_t
  `);

  const row = queryResult.rows?.[0] ?? (queryResult as unknown as RawPulseRow[])?.[0];

  return {
    r: [Number(row?.res_t ?? 0), Number(row?.res_c ?? 0)],
    b: [Number(row?.bi_t ?? 0), Number(row?.bi_c ?? 0)],
    m: [Number(row?.rm_t ?? 0), Number(row?.rm_c ?? 0)],
    v: [Number(row?.vid_t ?? 0), Number(row?.vid_c ?? 0)],
    s: Number(row?.set_t ?? 0),
  };
}
