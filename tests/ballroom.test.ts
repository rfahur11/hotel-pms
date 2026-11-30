import { describe, it, expect } from 'vitest';
import {
  ballroomPackageInputSchema,
  createBallroomInquirySchema,
  updateBallroomInquiryStatusSchema,
  updateBallroomProfileSchema,
} from '@/services/ballroom';

describe('Ballroom Validation Schemas', () => {
  it('validates BallroomInquiry payload', () => {
    const parsed = createBallroomInquirySchema.safeParse({
      eventType: 'Wedding',
      preferredDate: '2026-12-20',
      guestCount: 250,
      contactName: 'Budi Santoso',
      whatsappNumber: '+62 812-3456-7890',
      notes: 'Pelaminan setup',
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid BallroomInquiry date or low guest count', () => {
    const badDate = createBallroomInquirySchema.safeParse({
      eventType: 'Wedding',
      preferredDate: '20-12-2026',
      guestCount: 100,
      contactName: 'Budi',
      whatsappNumber: '+62812345678',
    });
    expect(badDate.success).toBe(false);

    const lowGuests = createBallroomInquirySchema.safeParse({
      eventType: 'Wedding',
      preferredDate: '2026-12-20',
      guestCount: 5,
      contactName: 'Budi',
      whatsappNumber: '+62812345678',
    });
    expect(lowGuests.success).toBe(false);
  });

  it('validates BallroomInquiry status transitions', () => {
    expect(
      updateBallroomInquiryStatusSchema.safeParse({ status: 'CONFIRMED' }).success
    ).toBe(true);
    expect(
      updateBallroomInquiryStatusSchema.safeParse({ status: 'INVALID' }).success
    ).toBe(false);
  });

  it('validates BallroomPackage and BallroomProfile schemas', () => {
    const pkg = ballroomPackageInputSchema.safeParse({
      slug: 'wedding-package',
      eventType: 'Wedding',
      titleId: 'Paket Pernikahan',
      titleEn: 'Wedding Package',
      inclusionsId: ['VIP Suite'],
      inclusionsEn: ['VIP Suite'],
    });
    expect(pkg.success).toBe(true);

    const prof = updateBallroomProfileSchema.safeParse({
      galleryImages: [
        {
          url: '/images/paradise/ballroom.jpg',
          titleId: 'Aula',
          titleEn: 'Ballroom',
          captionId: 'Utama',
          captionEn: 'Main',
        },
      ],
      totalArea: '520 m²',
      ceilingHeight: '5.5 m',
      parkingCapacity: '60+',
      stageSoundSpec: 'Pro Audio',
      wifiSpec: '100 Mbps',
      seatingLayouts: [
        {
          key: 'banquet',
          nameId: 'Jamuan',
          nameEn: 'Banquet',
          capacityId: '350 tamu',
          capacityEn: '350 guests',
          detailId: 'Meja bundar',
          detailEn: 'Round table',
        },
      ],
    });
    expect(prof.success).toBe(true);
  });
});
