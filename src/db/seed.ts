import crypto from 'node:crypto';
import { db, pool } from './index';
import { hotelSettings, roomTypes, rooms, users } from './schema';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function seed() {
  console.log('Seeding hotel-pms database...');

  const validThemes = ['classic-stone', 'tropical-resort', 'urban-boutique'] as const;
  const envTheme = process.env.HOTEL_THEME;
  const themePreset = validThemes.includes(envTheme as never)
    ? (envTheme as (typeof validThemes)[number])
    : 'classic-stone';

  await db
    .insert(hotelSettings)
    .values({
      id: 1,
      hotelName: process.env.HOTEL_NAME?.trim() || 'Kencana Grand Hotel',
      tagline:
        process.env.HOTEL_TAGLINE?.trim() ||
        'Quiet comfort in the city center, confirmed in real time.',
      address: 'Jl. Merdeka No. 88, Jakarta',
      phone: '+62 21 5550 1234',
      email: 'reservations@hotel.local',
      themePreset,
      accentColor: '#1c1917',
      arrivalCutoffHour: 18,
    })
    .onConflictDoNothing({ target: hotelSettings.id });

  const staffSeeds = [
    {
      email: 'admin@hotel.local',
      name: 'Hotel Admin',
      passwordHash: hashPassword('Admin123!'),
      role: 'ADMIN' as const,
    },
    {
      email: 'frontdesk@hotel.local',
      name: 'Front Desk Staff',
      passwordHash: hashPassword('FrontDesk123!'),
      role: 'FRONT_DESK' as const,
    },
    {
      email: 'housekeeping@hotel.local',
      name: 'Housekeeping Lead',
      passwordHash: hashPassword('Housekeeping123!'),
      role: 'HOUSEKEEPING' as const,
    },
  ];

  await db.insert(users).values(staffSeeds).onConflictDoNothing({ target: users.email });

  const roomTypeSeeds = [
    {
      slug: 'standard-queen',
      name: 'Standard Queen',
      description: 'Compact comfort room with queen bed, work desk, and rain shower.',
      baseRateCents: 650_000,
      maxGuests: 2,
      amenities: ['Queen Bed', 'Wi-Fi', 'Work Desk', 'Rain Shower', 'AC'],
    },
    {
      slug: 'deluxe-king',
      name: 'Deluxe King',
      description: 'Spacious king room with city view, minibar, and lounge seating.',
      baseRateCents: 950_000,
      maxGuests: 3,
      amenities: ['King Bed', 'City View', 'Minibar', 'Wi-Fi', 'Smart TV'],
    },
    {
      slug: 'executive-suite',
      name: 'Executive Suite',
      description: 'Separate living area, bathtub, breakfast included, and late checkout.',
      baseRateCents: 1_650_000,
      maxGuests: 4,
      amenities: ['King Bed', 'Living Room', 'Bathtub', 'Breakfast', 'Espresso Machine'],
    },
  ];

  await db
    .insert(roomTypes)
    .values(roomTypeSeeds)
    .onConflictDoNothing({ target: roomTypes.slug });

  const insertedTypes = await db.select().from(roomTypes);
  const typeBySlug = new Map(insertedTypes.map((rt) => [rt.slug, rt.id]));

  const standardId = typeBySlug.get('standard-queen');
  const deluxeId = typeBySlug.get('deluxe-king');
  const suiteId = typeBySlug.get('executive-suite');

  if (!standardId || !deluxeId || !suiteId) {
    throw new Error('Seed failure: expected room types were not found.');
  }

  const roomSeeds = [
    { roomTypeId: standardId, roomNumber: '101', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: standardId, roomNumber: '102', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: standardId, roomNumber: '103', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: standardId, roomNumber: '104', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: deluxeId, roomNumber: '201', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: deluxeId, roomNumber: '202', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: deluxeId, roomNumber: '203', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: deluxeId, roomNumber: '204', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: suiteId, roomNumber: '301', floor: 3, status: 'CLEAN' as const },
    { roomTypeId: suiteId, roomNumber: '302', floor: 3, status: 'CLEAN' as const },
  ];

  await db
    .insert(rooms)
    .values(roomSeeds)
    .onConflictDoNothing({ target: rooms.roomNumber });

  console.log('Seed completed successfully.');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
