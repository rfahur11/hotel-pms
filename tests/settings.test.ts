import { describe, it, expect } from 'vitest';
import { updateHotelSettingsSchema } from '@/services/settings';

describe('Hotel Settings Validation', () => {
  const validPayload = {
    hotelName: 'Hotel Nusantara',
    tagline: 'Warm hospitality by the coast.',
    address: 'Jl. Pantai No. 12',
    phone: '+62 361 555010',
    email: 'stay@nusantara.local',
    logoUrl: null,
    heroImageUrl: null,
    themePreset: 'tropical-resort' as const,
    accentColor: '#0f766e',
    arrivalCutoffHour: 18,
  };

  it('accepts valid hotel settings', () => {
    const res = updateHotelSettingsSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
  });

  it('rejects invalid hex accentColor', () => {
    const res = updateHotelSettingsSchema.safeParse({
      ...validPayload,
      accentColor: 'teal',
    });
    expect(res.success).toBe(false);
  });

  it('rejects unsupported themePreset', () => {
    const res = updateHotelSettingsSchema.safeParse({
      ...validPayload,
      themePreset: 'neon-cyberpunk',
    });
    expect(res.success).toBe(false);
  });

  it('rejects out-of-range arrivalCutoffHour', () => {
    const res = updateHotelSettingsSchema.safeParse({
      ...validPayload,
      arrivalCutoffHour: 25,
    });
    expect(res.success).toBe(false);
  });
});
