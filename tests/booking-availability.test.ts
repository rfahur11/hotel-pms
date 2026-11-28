import { describe, it, expect } from 'vitest';
import {
  computeMinAvailableRooms,
  parseDateRange,
  type BlockingBookingSlice,
} from '@/services/availability';

describe('parseDateRange', () => {
  it('computes nightsCount for valid range', () => {
    const res = parseDateRange('2026-12-01', '2026-12-04');
    expect(res.nightsCount).toBe(3);
  });

  it('rejects checkOutDate <= checkInDate', () => {
    expect(() => parseDateRange('2026-12-04', '2026-12-04')).toThrow(
      /checkOutDate must be after checkInDate/
    );
  });
});

describe('computeMinAvailableRooms', () => {
  const now = new Date('2026-11-26T10:00:00Z');

  it('does not conflict on adjacent checkout/checkin dates', () => {
    const existing: BlockingBookingSlice[] = [
      {
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        status: 'CONFIRMED',
        expiresAt: null,
      },
    ];
    const avail = computeMinAvailableRooms(1, 0, existing, '2026-12-03', '2026-12-05', now);
    expect(avail).toBe(1);
  });

  it('blocks capacity for active PENDING_PAYMENT holds', () => {
    const existing: BlockingBookingSlice[] = [
      {
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        status: 'PENDING_PAYMENT',
        expiresAt: new Date(now.getTime() + 5 * 60_000),
      },
    ];
    const avail = computeMinAvailableRooms(2, 0, existing, '2026-12-02', '2026-12-04', now);
    expect(avail).toBe(1);
  });

  it('releases capacity for expired PENDING_PAYMENT holds', () => {
    const existing: BlockingBookingSlice[] = [
      {
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        status: 'PENDING_PAYMENT',
        expiresAt: new Date(now.getTime() - 1_000),
      },
    ];
    const avail = computeMinAvailableRooms(1, 0, existing, '2026-12-01', '2026-12-03', now);
    expect(avail).toBe(1);
  });

  it('subtracts maintenance rooms from sellable capacity', () => {
    const avail = computeMinAvailableRooms(4, 2, [], '2026-12-01', '2026-12-02', now);
    expect(avail).toBe(2);
  });

  it('takes minimum availability across peak night', () => {
    const existing: BlockingBookingSlice[] = [
      {
        checkInDate: '2026-12-02',
        checkOutDate: '2026-12-03',
        status: 'CHECKED_IN',
        expiresAt: null,
      },
      {
        checkInDate: '2026-12-02',
        checkOutDate: '2026-12-03',
        status: 'CONFIRMED',
        expiresAt: null,
      },
    ];
    const avail = computeMinAvailableRooms(2, 0, existing, '2026-12-01', '2026-12-04', now);
    expect(avail).toBe(0);
  });
});
