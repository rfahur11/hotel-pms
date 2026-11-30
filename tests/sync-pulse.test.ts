import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '@/db';
import { getSyncPulse, type SyncPulsePayload } from '@/services/sync';
import { GET } from '@/app/api/sync/pulse/route';

describe('Sync Pulse Endpoint & Service (/api/sync/pulse)', () => {
  beforeEach(() => {
    vi.spyOn(db, 'execute').mockResolvedValue({
      rows: [
        {
          res_t: '1732950000',
          res_c: 24,
          bi_t: '1732950000',
          bi_c: 5,
          rm_t: '1732950000',
          rm_c: 20,
          vid_t: '1732950000',
          vid_c: 8,
          set_t: '1732950000',
        },
      ],
    } as never);
  });

  it('returns valid fingerprint schema from database query', async () => {
    const pulse = await getSyncPulse();

    expect(Array.isArray(pulse.r)).toBe(true);
    expect(pulse.r).toHaveLength(2);
    expect(pulse.r[0]).toBe(1732950000);
    expect(pulse.r[1]).toBe(24);

    expect(Array.isArray(pulse.b)).toBe(true);
    expect(pulse.b).toHaveLength(2);
    expect(pulse.b[0]).toBe(1732950000);
    expect(pulse.b[1]).toBe(5);

    expect(Array.isArray(pulse.m)).toBe(true);
    expect(pulse.m).toHaveLength(2);
    expect(pulse.m[0]).toBe(1732950000);
    expect(pulse.m[1]).toBe(20);

    expect(Array.isArray(pulse.v)).toBe(true);
    expect(pulse.v).toHaveLength(2);
    expect(pulse.v[0]).toBe(1732950000);
    expect(pulse.v[1]).toBe(8);

    expect(pulse.s).toBe(1732950000);
  });

  it('serializes to an ultra-compact payload under 150 bytes', async () => {
    const mockPulse: SyncPulsePayload = {
      r: [1732950000, 24],
      b: [1732950000, 5],
      m: [1732950000, 20],
      v: [1732950000, 8],
      s: 1732950000,
    };

    const jsonString = JSON.stringify(mockPulse);
    const byteLength = Buffer.byteLength(jsonString, 'utf8');

    expect(byteLength).toBeLessThan(150);
    expect(jsonString).toBe(
      '{"r":[1732950000,24],"b":[1732950000,5],"m":[1732950000,20],"v":[1732950000,8],"s":1732950000}'
    );
  });

  it('GET /api/sync/pulse responds with 200 and no-store cache headers', async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const cacheHeader = response.headers.get('Cache-Control');
    expect(cacheHeader).toContain('no-store');

    const body = (await response.json()) as SyncPulsePayload;
    expect(body).toHaveProperty('r');
    expect(body).toHaveProperty('b');
    expect(body).toHaveProperty('m');
    expect(body).toHaveProperty('v');
    expect(body).toHaveProperty('s');
  });
});
