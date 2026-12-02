import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, hotelSettings } from '@/db/schema';
import { cachedPublicQuery } from '@/lib/cache';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { THEME_PRESETS, type ThemePreset } from '@/lib/themes';

export { THEME_PRESETS, type ThemePreset };

export const updateHotelSettingsSchema = z.object({
  hotelName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(240),
  address: z.string().trim().max(240).default(''),
  phone: z.string().trim().max(40).default(''),
  email: z.string().trim().email().or(z.literal('')).default(''),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  heroImageUrl: z.string().trim().max(500).nullable().optional(),
  heroBadgeId: z.string().trim().max(160).optional(),
  heroBadgeEn: z.string().trim().max(160).optional(),
  heroTitleId: z.string().trim().max(240).optional(),
  heroTitleEn: z.string().trim().max(240).optional(),
  heroSubtitleId: z.string().trim().max(500).optional(),
  heroSubtitleEn: z.string().trim().max(500).optional(),
  themePreset: z.enum(THEME_PRESETS),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'accentColor must be a 6-digit hex color'),
  arrivalCutoffHour: z.number().int().min(0).max(23),
  arrivalCutoffTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'arrivalCutoffTime must be HH:MM')
    .optional(),
  checkInTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'checkInTime must be HH:MM')
    .default('14:00'),
  checkOutTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'checkOutTime must be HH:MM')
    .default('12:00'),
  googlePlaceId: z.string().trim().max(160).optional(),
  googleReviewUrl: z
    .string()
    .trim()
    .url('googleReviewUrl must be a valid URL')
    .max(500)
    .optional()
    .or(z.literal('')),
});

export type UpdateHotelSettingsInput = z.infer<typeof updateHotelSettingsSchema>;

export interface HotelSettingsDto {
  id: number;
  hotelName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  heroBadgeId: string;
  heroBadgeEn: string;
  heroTitleId: string;
  heroTitleEn: string;
  heroSubtitleId: string;
  heroSubtitleEn: string;
  themePreset: ThemePreset;
  accentColor: string;
  arrivalCutoffHour: number;
  arrivalCutoffTime: string;
  checkInTime: string;
  checkOutTime: string;
  googlePlaceId: string;
  googleReviewUrl: string;
}

const getHotelSettingsCached = cachedPublicQuery(
  ['hotel-settings'],
  async (): Promise<HotelSettingsDto> => {
    const [row] = await db
      .select()
      .from(hotelSettings)
      .where(eq(hotelSettings.id, 1));

    if (!row) {
      throw new NotFoundError('Hotel settings not initialized. Run db:seed.');
    }

    return {
      id: row.id,
      hotelName: row.hotelName,
      tagline: row.tagline,
      address: row.address,
      phone: row.phone,
      email: row.email,
      logoUrl: row.logoUrl,
      heroImageUrl: row.heroImageUrl,
      heroBadgeId: row.heroBadgeId,
      heroBadgeEn: row.heroBadgeEn,
      heroTitleId: row.heroTitleId,
      heroTitleEn: row.heroTitleEn,
      heroSubtitleId: row.heroSubtitleId,
      heroSubtitleEn: row.heroSubtitleEn,
      themePreset: row.themePreset,
      accentColor: row.accentColor,
      arrivalCutoffHour: row.arrivalCutoffHour,
      arrivalCutoffTime: row.arrivalCutoffTime,
      checkInTime: row.checkInTime,
      checkOutTime: row.checkOutTime,
      googlePlaceId: row.googlePlaceId,
      googleReviewUrl: row.googleReviewUrl,
    };
  }
);

export async function getHotelSettings(): Promise<HotelSettingsDto> {
  return getHotelSettingsCached();
}

export async function updateHotelSettings(
  rawInput: unknown,
  actorUserId: number
): Promise<HotelSettingsDto> {
  const parsed = updateHotelSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  const resolvedCutoffTime =
    input.arrivalCutoffTime ??
    `${String(input.arrivalCutoffHour).padStart(2, '0')}:00`;
  const resolvedCutoffHour = Number(resolvedCutoffTime.split(':')[0]);

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .insert(hotelSettings)
      .values({
        id: 1,
        hotelName: input.hotelName,
        tagline: input.tagline,
        address: input.address,
        phone: input.phone,
        email: input.email,
        logoUrl: input.logoUrl ?? null,
        ...(input.heroImageUrl !== undefined
          ? { heroImageUrl: input.heroImageUrl }
          : {}),
        ...(input.heroBadgeId !== undefined
          ? { heroBadgeId: input.heroBadgeId }
          : {}),
        ...(input.heroBadgeEn !== undefined
          ? { heroBadgeEn: input.heroBadgeEn }
          : {}),
        ...(input.heroTitleId !== undefined
          ? { heroTitleId: input.heroTitleId }
          : {}),
        ...(input.heroTitleEn !== undefined
          ? { heroTitleEn: input.heroTitleEn }
          : {}),
        ...(input.heroSubtitleId !== undefined
          ? { heroSubtitleId: input.heroSubtitleId }
          : {}),
        ...(input.heroSubtitleEn !== undefined
          ? { heroSubtitleEn: input.heroSubtitleEn }
          : {}),
        themePreset: input.themePreset,
        accentColor: input.accentColor,
        arrivalCutoffHour: resolvedCutoffHour,
        arrivalCutoffTime: resolvedCutoffTime,
        checkInTime: input.checkInTime,
        checkOutTime: input.checkOutTime,
        ...(input.googlePlaceId !== undefined
          ? { googlePlaceId: input.googlePlaceId }
          : {}),
        ...(input.googleReviewUrl !== undefined
          ? { googleReviewUrl: input.googleReviewUrl }
          : {}),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: hotelSettings.id,
        set: {
          hotelName: input.hotelName,
          tagline: input.tagline,
          address: input.address,
          phone: input.phone,
          email: input.email,
          logoUrl: input.logoUrl ?? null,
          ...(input.heroImageUrl !== undefined
            ? { heroImageUrl: input.heroImageUrl }
            : {}),
          ...(input.heroBadgeId !== undefined
            ? { heroBadgeId: input.heroBadgeId }
            : {}),
          ...(input.heroBadgeEn !== undefined
            ? { heroBadgeEn: input.heroBadgeEn }
            : {}),
          ...(input.heroTitleId !== undefined
            ? { heroTitleId: input.heroTitleId }
            : {}),
          ...(input.heroTitleEn !== undefined
            ? { heroTitleEn: input.heroTitleEn }
            : {}),
          ...(input.heroSubtitleId !== undefined
            ? { heroSubtitleId: input.heroSubtitleId }
            : {}),
          ...(input.heroSubtitleEn !== undefined
            ? { heroSubtitleEn: input.heroSubtitleEn }
            : {}),
          themePreset: input.themePreset,
          accentColor: input.accentColor,
          arrivalCutoffHour: resolvedCutoffHour,
          arrivalCutoffTime: resolvedCutoffTime,
          checkInTime: input.checkInTime,
          checkOutTime: input.checkOutTime,
          ...(input.googlePlaceId !== undefined
            ? { googlePlaceId: input.googlePlaceId }
            : {}),
          ...(input.googleReviewUrl !== undefined
            ? { googleReviewUrl: input.googleReviewUrl }
            : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'HOTEL_SETTINGS_UPDATED',
      entityType: 'hotel_settings',
      entityId: '1',
      metadata: {
        hotelName: updated.hotelName,
        themePreset: updated.themePreset,
        arrivalCutoffHour: updated.arrivalCutoffHour,
      },
    });

    return {
      id: updated.id,
      hotelName: updated.hotelName,
      tagline: updated.tagline,
      address: updated.address,
      phone: updated.phone,
      email: updated.email,
      logoUrl: updated.logoUrl,
      heroImageUrl: updated.heroImageUrl,
      heroBadgeId: updated.heroBadgeId,
      heroBadgeEn: updated.heroBadgeEn,
      heroTitleId: updated.heroTitleId,
      heroTitleEn: updated.heroTitleEn,
      heroSubtitleId: updated.heroSubtitleId,
      heroSubtitleEn: updated.heroSubtitleEn,
      themePreset: updated.themePreset,
      accentColor: updated.accentColor,
      arrivalCutoffHour: updated.arrivalCutoffHour,
      arrivalCutoffTime: updated.arrivalCutoffTime,
      checkInTime: updated.checkInTime,
      checkOutTime: updated.checkOutTime,
      googlePlaceId: updated.googlePlaceId,
      googleReviewUrl: updated.googleReviewUrl,
    };
  });
}
