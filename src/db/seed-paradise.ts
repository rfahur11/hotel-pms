import crypto from 'node:crypto';
import { db, pool } from './index';
import { hotelSettings, roomTypes, rooms, users } from './schema';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function seedParadise() {
  console.log('Seeding Hotel Paradise Sidareja demo data...');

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
      accentColor: '#0f766e',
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
        accentColor: '#0f766e',
        arrivalCutoffHour: 18,
        updatedAt: new Date(),
      },
    });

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

  const paradiseRoomTypes = [
    {
      slug: 'standard-fan',
      name: 'Standard Fan',
      description:
        'Practical ground-floor room with direct front-door parking access, twin/queen bed, and en-suite bathroom.',
      baseRateCents: 185_000,
      maxGuests: 2,
      amenities: ['Queen Bed', 'Ceiling Fan', 'En-suite Bath', 'Direct Parking', 'TV'],
    },
    {
      slug: 'superior-ac',
      name: 'Superior AC',
      description:
        'Cool air-conditioned room ideal for business travelers and families visiting Sidareja.',
      baseRateCents: 275_000,
      maxGuests: 2,
      amenities: ['Queen Bed', 'AC', 'TV', 'Wi-Fi', 'En-suite Bath', 'Direct Parking'],
    },
    {
      slug: 'deluxe-king',
      name: 'Deluxe King',
      description:
        'Spacious king bedroom with seating corner, hot shower, and quiet courtyard access.',
      baseRateCents: 375_000,
      maxGuests: 3,
      amenities: ['King Bed', 'AC', 'Hot Shower', 'Wi-Fi', 'Work Desk', 'TV'],
    },
    {
      slug: 'vip-suite',
      name: 'VIP Suite',
      description:
        'Largest suite for family stays or wedding/event VIP guests, steps away from the Ballroom.',
      baseRateCents: 550_000,
      maxGuests: 4,
      amenities: [
        'King Bed',
        'Living Area',
        'AC',
        'Hot Shower',
        'Breakfast',
        'Priority Parking',
      ],
    },
  ];

  await db
    .insert(roomTypes)
    .values(paradiseRoomTypes)
    .onConflictDoNothing({ target: roomTypes.slug });

  const allTypes = await db.select().from(roomTypes);
  const bySlug = new Map(allTypes.map((rt) => [rt.slug, rt.id]));

  const roomSeeds = [
    { roomTypeId: bySlug.get('standard-fan')!, roomNumber: 'P101', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('standard-fan')!, roomNumber: 'P102', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('superior-ac')!, roomNumber: 'P103', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('superior-ac')!, roomNumber: 'P104', floor: 1, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('deluxe-king')!, roomNumber: 'P201', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('deluxe-king')!, roomNumber: 'P202', floor: 2, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('vip-suite')!, roomNumber: 'P301', floor: 3, status: 'CLEAN' as const },
    { roomTypeId: bySlug.get('vip-suite')!, roomNumber: 'P302', floor: 3, status: 'CLEAN' as const },
  ];

  await db
    .insert(rooms)
    .values(roomSeeds)
    .onConflictDoNothing({ target: rooms.roomNumber });

  console.log('Hotel Paradise Sidareja seed completed.');
}

seedParadise()
  .catch((err) => {
    console.error('Paradise seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
