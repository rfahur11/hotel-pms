import { describe, it, expect } from 'vitest';
import {
  detectDeltaCategory,
  isInputOrModalFocused,
} from '@/hooks/useServerlessLiveSync';
import type { SyncPulsePayload } from '@/services/sync';

describe('Delta-Sync Category Detection', () => {
  const basePulse: SyncPulsePayload = {
    r: [1732950000, 20],
    b: [1732950000, 4],
    m: [1732950000, 18],
    v: [1732950000, 6],
    s: 1732950000,
  };

  it('returns null if there are zero differences between pulses', () => {
    const delta = detectDeltaCategory(basePulse, basePulse, 'id');
    expect(delta).toBeNull();
  });

  it('detects new room reservation when count increments', () => {
    const next: SyncPulsePayload = {
      ...basePulse,
      r: [1732950050, 21],
    };
    expect(detectDeltaCategory(next, basePulse, 'id')).toBe(
      'Pesanan kamar baru masuk'
    );
    expect(detectDeltaCategory(next, basePulse, 'en')).toBe(
      'New room reservation received'
    );
  });

  it('detects reservation status update when count stays same but timestamp advances', () => {
    const next: SyncPulsePayload = {
      ...basePulse,
      r: [1732950050, 20],
    };
    expect(detectDeltaCategory(next, basePulse, 'id')).toBe(
      'Status reservasi kamar diperbarui'
    );
    expect(detectDeltaCategory(next, basePulse, 'en')).toBe(
      'Room reservation status updated'
    );
  });

  it('detects new ballroom inquiry when count increments', () => {
    const next: SyncPulsePayload = {
      ...basePulse,
      b: [1732950100, 5],
    };
    expect(detectDeltaCategory(next, basePulse, 'id')).toBe(
      'Permintaan Ballroom baru masuk'
    );
    expect(detectDeltaCategory(next, basePulse, 'en')).toBe(
      'New Ballroom inquiry received'
    );
  });

  it('detects physical room housekeeping changes', () => {
    const next: SyncPulsePayload = {
      ...basePulse,
      m: [1732950200, 18],
    };
    expect(detectDeltaCategory(next, basePulse, 'id')).toBe(
      'Status kamar fisik diperbarui'
    );
  });

  it('detects social highlight updates', () => {
    const next: SyncPulsePayload = {
      ...basePulse,
      v: [1732950300, 7],
    };
    expect(detectDeltaCategory(next, basePulse, 'id')).toBe(
      'Galeri video sosial diperbarui'
    );
  });

  it('detects hotel settings updates', () => {
    const next: SyncPulsePayload = {
      ...basePulse,
      s: 1732950400,
    };
    expect(detectDeltaCategory(next, basePulse, 'id')).toBe(
      'Pengaturan hotel diperbarui'
    );
  });
});

describe('Input and Modal Focus Guard', () => {
  it('returns false when window/document has no focused input', () => {
    // In node environment without DOM activeElement
    expect(isInputOrModalFocused()).toBe(false);
  });
});
