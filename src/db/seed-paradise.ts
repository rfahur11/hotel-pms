import crypto from 'node:crypto';
import { eq, ilike, notInArray } from 'drizzle-orm';
import { db, pool } from './index';
import {
  bookings,
  folios,
  hotelSettings,
  rooms,
  roomTypes,
  socialHighlights,
  users,
} from './schema';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function seedParadise() {
  console.log('Cleaning test data & seeding Hotel Paradise Sidareja...');

  // 1. Remove E2E / dummy test records
  await db.delete(bookings).where(ilike(bookings.guestName, '%E2E Test%'));
  await db.delete(socialHighlights).where(ilike(socialHighlights.title, 'test%'));

  // 2. Upsert Hotel Paradise Sidareja branding
  await db
    .insert(hotelSettings)
    .values({
      id: 1,
      hotelName: 'Hotel Paradise Sidareja',
      tagline: 'Comfort Stay & Event Ballroom in the Heart of Sidareja',
      address:
        'Jl. Jenderal Ahmad Yani No. 63, Sidareja, Kabupaten Cilacap, Jawa Tengah 53261',
      phone: '+62 813-9534-3349',
      email: 'reservasi@paradise-sidareja.weboz.my.id',
      themePreset: 'tropical-resort',
      accentColor: '#133C2D',
      arrivalCutoffHour: 18,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: hotelSettings.id,
      set: {
        hotelName: 'Hotel Paradise Sidareja',
        tagline: 'Comfort Stay & Event Ballroom in the Heart of Sidareja',
        address:
          'Jl. Jenderal Ahmad Yani No. 63, Sidareja, Kabupaten Cilacap, Jawa Tengah 53261',
        phone: '+62 813-9534-3349',
        email: 'reservasi@paradise-sidareja.weboz.my.id',
        themePreset: 'tropical-resort',
        accentColor: '#133C2D',
        arrivalCutoffHour: 18,
        updatedAt: new Date(),
      },
    });

  // 3. Seed staff accounts
  await db
    .insert(users)
    .values([
      {
        email: 'admin@hotel.local',
        name: 'Paradise Admin',
        passwordHash: hashPassword('Admin123!'),
        role: 'ADMIN',
      },
      {
        email: 'frontdesk@hotel.local',
        name: 'Front Desk Sidareja',
        passwordHash: hashPassword('FrontDesk123!'),
        role: 'FRONT_DESK',
      },
      {
        email: 'housekeeping@hotel.local',
        name: 'Housekeeping Sidareja',
        passwordHash: hashPassword('Housekeeping123!'),
        role: 'HOUSEKEEPING',
      },
    ])
    .onConflictDoNothing({ target: users.email });

  // 4. Standardize 4 Hotel Paradise room types
  const standardizedTypes = [
    {
      slug: 'standard-queen',
      name: 'Standard Queen',
      category: 'Standard & Deluxe',
      description:
        'Practical ground-floor room with direct front-door parking access, queen bed, AC, and en-suite bathroom.',
      baseRateCents: 225_000,
      sizeSqm: 18,
      bedType: '1 Queen Bed',
      maxGuests: 2,
      amenities: ['Queen Bed', 'AC', 'Wi-Fi', 'Direct Parking', 'TV'],
      images: ['/images/paradise/room-standard.jpg', '/images/paradise/hero.jpg'],
      isActive: true,
    },
    {
      slug: 'deluxe-king',
      name: 'Deluxe King',
      category: 'Standard & Deluxe',
      description:
        'Spacious king bedroom with work desk, hot shower, and quiet courtyard access.',
      baseRateCents: 350_000,
      sizeSqm: 28,
      bedType: '1 King Bed',
      maxGuests: 2,
      amenities: ['King Bed', 'AC', 'Hot Shower', 'Wi-Fi', 'Work Desk', 'TV'],
      images: ['/images/paradise/room-deluxe.jpg', '/images/paradise/hero.jpg'],
      isActive: true,
    },
    {
      slug: 'executive-suite',
      name: 'Executive Suite',
      category: 'Suites',
      description:
        'Elevated suite with lounge seating, breakfast included, and priority access near the Aula Ballroom.',
      baseRateCents: 525_000,
      sizeSqm: 38,
      bedType: '1 King Bed + Lounge',
      maxGuests: 3,
      amenities: [
        'King Bed',
        'Living Area',
        'AC',
        'Hot Shower',
        'Breakfast',
        'Wi-Fi',
      ],
      images: ['/images/paradise/room-suite.jpg', '/images/paradise/ballroom.jpg'],
      isActive: true,
    },
    {
      slug: 'family-suite',
      name: 'Family Suite',
      category: 'Family',
      description:
        'Largest suite for family stays or wedding/event VIP guests with two queen beds and complimentary breakfast.',
      baseRateCents: 675_000,
      sizeSqm: 45,
      bedType: '2 Queen Beds',
      maxGuests: 4,
      amenities: [
        '2 Queen Beds',
        'Living Area',
        'AC',
        'Hot Shower',
        'Breakfast',
        'Priority Parking',
      ],
      images: ['/images/paradise/room-suite.jpg', '/images/paradise/room-deluxe.jpg'],
      isActive: true,
    },
  ];

  for (const rt of standardizedTypes) {
    await db
      .insert(roomTypes)
      .values(rt)
      .onConflictDoUpdate({
        target: roomTypes.slug,
        set: {
          name: rt.name,
          category: rt.category,
          description: rt.description,
          baseRateCents: rt.baseRateCents,
          sizeSqm: rt.sizeSqm,
          bedType: rt.bedType,
          maxGuests: rt.maxGuests,
          amenities: rt.amenities,
          images: rt.images,
          isActive: true,
        },
      });
  }

  // Hide legacy unstandardized slugs from public storefront
  const activeSlugs = standardizedTypes.map((t) => t.slug);
  await db
    .update(roomTypes)
    .set({ isActive: false })
    .where(notInArray(roomTypes.slug, activeSlugs));

  const allTypes = await db.select().from(roomTypes);
  const bySlug = new Map(allTypes.map((rt) => [rt.slug, rt.id]));

  // 5. Standardize physical rooms (#101-#402)
  const roomSeeds = [
    { roomTypeId: bySlug.get('standard-queen')!, roomNumber: '101', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('standard-queen')!, roomNumber: '102', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('deluxe-king')!, roomNumber: '201', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('deluxe-king')!, roomNumber: '202', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('executive-suite')!, roomNumber: '301', floor: 3, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('executive-suite')!, roomNumber: '302', floor: 3, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('family-suite')!, roomNumber: '401', floor: 4, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('family-suite')!, roomNumber: '402', floor: 4, status: 'CLEAN' as const },
  ];

  for (const r of roomSeeds) {
    await db
      .insert(rooms)
      .values(r)
      .onConflictDoUpdate({
        target: rooms.roomNumber,
        set: { roomTypeId: r.roomTypeId, floor: r.floor },
      });
  }

  // 6. Seed realistic Indonesian social video highlights if empty
  const existingSocial = await db.select().from(socialHighlights);
  if (existingSocial.length === 0) {
    await db.insert(socialHighlights).values([
      {
        platform: 'INSTAGRAM',
        title: 'Ballroom Wedding Setup',
        postUrl: 'https://www.instagram.com/paradise_sidareja/',
        embedUrl: 'https://www.instagram.com/reel/paradise-ballroom/embed',
        caption: 'Banquet reception & floral stage inside Aula Ballroom.',
        sortOrder: 0,
      },
      {
        platform: 'INSTAGRAM',
        title: 'Executive Suite Tour',
        postUrl: 'https://www.instagram.com/paradise_sidareja/',
        embedUrl: 'https://www.instagram.com/reel/paradise-suite/embed',
        caption: 'Bright teak & linen VIP accommodation steps from the hall.',
        sortOrder: 1,
      },
      {
        platform: 'INSTAGRAM',
        title: 'Courtyard & Lobby',
        postUrl: 'https://www.instagram.com/paradise_sidareja/',
        embedUrl: 'https://www.instagram.com/reel/paradise-courtyard/embed',
        caption: 'Golden hour at our spacious Sidareja courtyard driveway.',
        sortOrder: 2,
      },
      {
        platform: 'INSTAGRAM',
        title: 'Deluxe Family Stay',
        postUrl: 'https://www.instagram.com/paradise_sidareja/',
        embedUrl: 'https://www.instagram.com/reel/paradise-family/embed',
        caption: 'Park-in-front convenience with cool AC and crisp linens.',
        sortOrder: 3,
      },
    ]);
  }

  // 7. Seed realistic sample Indonesian reservation if bookings table is empty
  const existingBookings = await db.select({ id: bookings.id }).from(bookings);
  if (existingBookings.length === 0) {
    const stdId = bySlug.get('standard-queen')!;
    const [sampleBooking] = await db
      .insert(bookings)
      .values({
        bookingCode: 'HTL-20261129-PRDS',
        roomTypeId: stdId,
        guestName: 'Budi Santoso',
        guestEmail: 'budi.santoso@example.id',
        guestPhone: '+6281234567890',
        guestsCount: 2,
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        nightsCount: 2,
        totalAmountCents: 450_000,
        paymentMethod: 'PAY_AT_HOTEL',
        paymentStatus: 'UNPAID',
        status: 'CONFIRMED',
        idempotencyKey: 'seed-paradise-demo-001',
        arrivalCutoffAt: new Date('2026-12-01T18:00:00+07:00'),
      })
      .onConflictDoNothing({ target: bookings.bookingCode })
      .returning();

    if (sampleBooking) {
      await db.insert(folios).values({
        bookingId: sampleBooking.id,
        roomTotalCents: 450_000,
        extrasTotalCents: 0,
        paidTotalCents: 0,
        balanceCents: 450_000,
      });
    }
  }

  console.log('Hotel Paradise Sidareja seed & cleanup completed.');
}

seedParadise()
  .catch((err) => {
    console.error('Paradise seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
