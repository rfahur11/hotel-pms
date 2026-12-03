import { ilike, notInArray } from 'drizzle-orm';
import { db, pool } from './index';
import { hashPassword } from '../lib/auth';
import {
  ballroomPackages,
  ballroomProfile,
  bookings,
  featuredPackages,
  folios,
  guestReviews,
  hotelSettings,
  rooms,
  roomTypes,
  socialHighlights,
  users,
} from './schema';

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
      heroImageUrl: '/images/paradise/hero.jpg',
      heroBadgeId: 'SIDAREJA · CILACAP · JAWA TENGAH',
      heroBadgeEn: 'SIDAREJA · CILACAP · CENTRAL JAVA',
      heroTitleId: 'Kenyamanan Menginap & Ballroom Elegan di Jantung Sidareja',
      heroTitleEn: 'Comfort Stay & Event Ballroom in the Heart of Sidareja',
      heroSubtitleId:
        'Penginapan modern yang nyaman dan tenang untuk perjalanan bisnis, keluarga, serta penyelenggaraan acara spesial di Kabupaten Cilacap.',
      heroSubtitleEn:
        'A serene modern retreat for business stays, family getaways, and memorable celebrations in Cilacap Regency.',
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
        heroImageUrl: '/images/paradise/hero.jpg',
        heroBadgeId: 'SIDAREJA · CILACAP · JAWA TENGAH',
        heroBadgeEn: 'SIDAREJA · CILACAP · CENTRAL JAVA',
        heroTitleId: 'Kenyamanan Menginap & Ballroom Elegan di Jantung Sidareja',
        heroTitleEn: 'Comfort Stay & Event Ballroom in the Heart of Sidareja',
        heroSubtitleId:
          'Penginapan modern yang nyaman dan tenang untuk perjalanan bisnis, keluarga, serta penyelenggaraan acara spesial di Kabupaten Cilacap.',
        heroSubtitleEn:
          'A serene modern retreat for business stays, family getaways, and memorable celebrations in Cilacap Regency.',
        updatedAt: new Date(),
      },
    });

  // 3. Seed staff accounts
  await db
    .insert(users)
    .values([
      {
        username: 'admin',
        email: 'admin@hotel.local',
        name: 'Paradise Admin',
        passwordHash: hashPassword('Admin123!'),
        role: 'ADMIN',
        isActive: true,
      },
      {
        username: 'frontdesk',
        email: 'frontdesk@hotel.local',
        name: 'Front Desk Sidareja',
        passwordHash: hashPassword('FrontDesk123!'),
        role: 'FRONT_DESK',
        isActive: true,
      },
      {
        username: 'housekeeping',
        email: 'housekeeping@hotel.local',
        name: 'Housekeeping Sidareja',
        passwordHash: hashPassword('Housekeeping123!'),
        role: 'HOUSEKEEPING',
        isActive: true,
      },
    ])
    .onConflictDoNothing({ target: users.username });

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

  // 8. Idempotently upsert the 3 Featured Packages keyed on unique slug
  const defaultPackages = [
    {
      slug: 'sidareja-executive-overnight',
      tag: 'Business & Transit',
      tagId: 'Bisnis & Transit',
      title: 'Sidareja Executive Overnight',
      titleId: 'Paket Menginap Eksekutif Sidareja',
      description:
        'Superior AC or Deluxe King stay with direct courtyard parking, high-speed Wi-Fi, and express morning check-out.',
      descriptionId:
        'Menginap nyaman di kamar Superior AC atau Deluxe King dengan parkir halaman langsung, Wi-Fi cepat, dan check-out pagi ekspres.',
      highlight: 'Flexible Pay-at-Hotel',
      highlightId: 'Fleksibel Bayar di Hotel',
      targetUrl: '/rooms/deluxe-king',
      ctaLabel: 'Check Dates',
      ctaLabelId: 'Cek Tanggal',
      isActive: true,
      sortOrder: 0,
    },
    {
      slug: 'weekend-family-suite',
      tag: 'Family Retreat',
      tagId: 'Liburan Keluarga',
      title: 'Weekend Family Suite',
      titleId: 'Suite Keluarga Akhir Pekan',
      description:
        'Spacious VIP Suite accommodation for up to 4 guests, steps from Alun-Alun Sidareja and culinary spots.',
      descriptionId:
        'Akomodasi VIP Suite luas untuk hingga 4 tamu, selangkah dari Alun-Alun Sidareja dan pusat kuliner lokal.',
      highlight: 'Breakfast Included',
      highlightId: 'Termasuk Sarapan',
      targetUrl: '/rooms/vip-suite',
      ctaLabel: 'Check Dates',
      ctaLabelId: 'Cek Tanggal',
      isActive: true,
      sortOrder: 1,
    },
    {
      slug: 'ballroom-vip-stay-bundle',
      tag: 'Celebrations & Events',
      tagId: 'Pernikahan & Acara',
      title: 'Ballroom + VIP Stay Bundle',
      titleId: 'Paket Bundling Ballroom + VIP Stay',
      description:
        'Full Aula Ballroom setup for weddings, reunions, or seminars paired with reserved VIP Suites for family hosts.',
      descriptionId:
        'Paket lengkap Aula Ballroom untuk pernikahan, reuni, atau seminar dipadukan dengan VIP Suite untuk keluarga tuan rumah.',
      highlight: 'Custom Event Capacity',
      highlightId: 'Kapasitas Acara Fleksibel',
      targetUrl: '/ballroom',
      ctaLabel: 'Inquire Bundle',
      ctaLabelId: 'Tanya Paket',
      isActive: true,
      sortOrder: 2,
    },
  ];

  for (const pkg of defaultPackages) {
    await db
      .insert(featuredPackages)
      .values({ ...pkg, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: featuredPackages.slug,
        set: {
          tag: pkg.tag,
          tagId: pkg.tagId,
          title: pkg.title,
          titleId: pkg.titleId,
          description: pkg.description,
          descriptionId: pkg.descriptionId,
          highlight: pkg.highlight,
          highlightId: pkg.highlightId,
          targetUrl: pkg.targetUrl,
          ctaLabel: pkg.ctaLabel,
          ctaLabelId: pkg.ctaLabelId,
          isActive: pkg.isActive,
          sortOrder: pkg.sortOrder,
          updatedAt: new Date(),
        },
      });
  }

  // 8. Seed Ballroom Profile & Packages (idempotent)
  const defaultGallery = [
    {
      url: '/images/paradise/ballroom.jpg',
      titleId: 'Grand Aula Ballroom — Resepsi Pernikahan',
      titleEn: 'Grand Aula Ballroom — Wedding Banquet',
      captionId: 'Aula Utama · Penataan Meja Bundar Resepsi',
      captionEn: 'Main Hall · Round-Table Reception Setup',
    },
    {
      url: '/images/paradise/hero.jpg',
      titleId: 'Parkir Halaman & Area Drop-Off Langsung',
      titleEn: 'Direct Courtyard Parking & Drop-Off',
      captionId: '60+ Kendaraan · Akses Ramah Kursi Roda',
      captionEn: '60+ Vehicles · Step-Free Access',
    },
    {
      url: '/images/paradise/room-suite.jpg',
      titleId: 'Suite Rias Pengantin & Ruang Tunggu VIP',
      titleEn: 'VIP Bridal & Executive Holding Suite',
      captionId: 'Lounge Pribadi & Ruang Persiapan',
      captionEn: 'Private Lounge & Dressing Room',
    },
    {
      url: '/images/paradise/room-deluxe.jpg',
      titleId: 'Akomodasi Tamu Seminar & Korporasi',
      titleEn: 'Corporate Seminar & Guest Accommodations',
      captionId: 'Kamar Terhubung untuk Panitia & Pembicara',
      captionEn: 'Adjacent Suites for Event Hosts',
    },
    {
      url: '/images/paradise/room-standard.jpg',
      titleId: 'Sayap Penginapan Rombongan Tamu',
      titleEn: 'Guest Group Stay Wing',
      captionId: 'Tarif Khusus Rombongan untuk Peserta Acara',
      captionEn: 'Special Block Rates for Attendees',
    },
  ];

  const defaultLayouts = [
    {
      key: 'banquet',
      nameId: 'Jamuan Pernikahan (Meja Bundar)',
      nameEn: 'Wedding Banquet (Round Table)',
      capacityId: 'Hingga 350 tamu',
      capacityEn: 'Up to 350 guests',
      detailId: 'Meja bundar 10 kursi dengan lorong utama, panggung pelaminan, dan area prasmanan.',
      detailEn: '10-seat banquet rounds with central aisle, pelaminan stage, and catering stations.',
    },
    {
      key: 'theater',
      nameId: 'Gaya Teater (Seminar / Wisuda)',
      nameEn: 'Theater Style (Seminar / Graduation)',
      capacityId: 'Hingga 500 tamu',
      capacityEn: 'Up to 500 guests',
      detailId: 'Barisan kursi menghadap panggung berkapasitas besar untuk seminar, wisuda, dan rapat akbar.',
      detailEn: 'High-capacity forward-facing rows ideal for keynote talks, ceremonies, and town halls.',
    },
    {
      key: 'classroom',
      nameId: 'Gaya Kelas (Pelatihan / Workshop)',
      nameEn: 'Classroom Style (Training / Workshop)',
      capacityId: 'Hingga 180 tamu',
      capacityEn: 'Up to 180 guests',
      detailId: 'Meja tulis dengan akses listrik, pandangan proyektor ganda, dan perlengkapan catatan.',
      detailEn: 'Writing tables with power access, dual projection sightlines, and notepad setup.',
    },
    {
      key: 'ushape',
      nameId: 'Bentuk U (Rapat Eksekutif / Dinas)',
      nameEn: 'U-Shape (Executive / Government Meeting)',
      capacityId: 'Hingga 80 tamu',
      capacityEn: 'Up to 80 guests',
      detailId: 'Meja rapat terbuka di tengah untuk diskusi tatap muka dan dukungan podium audio.',
      detailEn: 'Open-center leadership table supporting face-to-face discussion and podium audio.',
    },
  ];

  await db
    .insert(ballroomProfile)
    .values({
      id: 1,
      galleryImages: defaultGallery,
      totalArea: '520 m²',
      ceilingHeight: '5.5 m',
      parkingCapacity: '60+',
      stageSoundSpec: 'Pro Audio + Lighting',
      wifiSpec: '100 Mbps Fiber Wi-Fi',
      virtualTourUrl: '',
      seatingLayouts: defaultLayouts,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: ballroomProfile.id,
      set: {
        galleryImages: defaultGallery,
        totalArea: '520 m²',
        ceilingHeight: '5.5 m',
        parkingCapacity: '60+',
        stageSoundSpec: 'Pro Audio + Lighting',
        wifiSpec: '100 Mbps Fiber Wi-Fi',
        seatingLayouts: defaultLayouts,
        updatedAt: new Date(),
      },
    });

  const defaultBallroomPackages = [
    {
      slug: 'wedding-package',
      eventType: 'Wedding',
      badgeId: 'Paling Diminati',
      badgeEn: 'Most Popular',
      titleId: 'Paket Pernikahan Intimate & Grand',
      titleEn: 'Intimate & Grand Wedding Package',
      subtitleId: 'Gedung resepsi lengkap di Sidareja beserta suite pengantin',
      subtitleEn: 'Complete Sidareja reception hall with host suite',
      inclusionsId: [
        'Gratis menginap 1 malam di VIP Suite',
        'Ruang tunggu & rias pengantin pribadi',
        'Panggung standar & sistem tata suara',
        'Petugas pengatur parkir halaman khusus',
      ],
      inclusionsEn: [
        'Complimentary 1-night stay at VIP Suite',
        'Private bridal & family holding room',
        'Standard stage platform & sound system',
        'Dedicated courtyard parking marshals',
      ],
      sortOrder: 0,
      isActive: true,
    },
    {
      slug: 'seminar-package',
      eventType: 'Seminar / Corporate',
      badgeId: 'Full-Day / Half-Day',
      badgeEn: 'Full-Day / Half-Day',
      titleId: 'Paket Seminar Korporasi & Instansi',
      titleEn: 'Corporate & Government Seminar Package',
      subtitleId: 'Penataan konferensi siap pakai untuk tim regional & dinas',
      subtitleEn: 'Turnkey conference setup for regional teams & institutions',
      inclusionsId: [
        'Sewa aula fleksibel Full-Day atau Half-Day',
        'Proyektor HD / layar LED & mikrofon nirkabel',
        '2x coffee break & makan siang prasmanan Nusantara',
        'Wi-Fi Fiber 100 Mbps & perlengkapan seminar',
      ],
      inclusionsEn: [
        'Flexible Full-Day or Half-Day hall rental',
        'HD projector / LED screen & wireless mics',
        '2x coffee breaks & Indonesian buffet lunch',
        '100 Mbps dedicated Wi-Fi & writing kits',
      ],
      sortOrder: 1,
      isActive: true,
    },
    {
      slug: 'reunion-package',
      eventType: 'Reunion / Gathering',
      badgeId: 'Nilai Rombongan',
      badgeEn: 'Group Value',
      titleId: 'Paket Reuni & Pertemuan Keluarga',
      titleEn: 'Reunion & Family Gathering Package',
      subtitleId: 'Ruang perayaan hangat untuk reuni alumni, arisan & acara keluarga',
      subtitleEn: 'Warm celebration space for alumni, arisan & family milestones',
      inclusionsId: [
        'Pilihan hidangan prasmanan atau family-style',
        'Sistem audio akustik & mikrofon MC',
        'Diskon rombongan khusus untuk kamar Deluxe & Family',
        'Akses halaman parkir hingga malam hari',
      ],
      inclusionsEn: [
        'Flexible family-style or buffet catering',
        'Acoustic sound setup & MC microphone',
        'Special group discount on Deluxe & Family rooms',
        'Extended late-evening courtyard access',
      ],
      sortOrder: 2,
      isActive: true,
    },
  ];

  for (const pkg of defaultBallroomPackages) {
    await db
      .insert(ballroomPackages)
      .values({ ...pkg, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: ballroomPackages.slug,
        set: {
          eventType: pkg.eventType,
          badgeId: pkg.badgeId,
          badgeEn: pkg.badgeEn,
          titleId: pkg.titleId,
          titleEn: pkg.titleEn,
          subtitleId: pkg.subtitleId,
          subtitleEn: pkg.subtitleEn,
          inclusionsId: pkg.inclusionsId,
          inclusionsEn: pkg.inclusionsEn,
          sortOrder: pkg.sortOrder,
          isActive: pkg.isActive,
          updatedAt: new Date(),
        },
      });
  }

  // 7. Seed verified sample room reviews idempotently
  const existingReviews = await db
    .select({ id: guestReviews.id, guestName: guestReviews.guestName })
    .from(guestReviews);
  const existingReviewNames = new Set(existingReviews.map((r) => r.guestName));

  const roomRows = await db
    .select({ id: roomTypes.id, slug: roomTypes.slug })
    .from(roomTypes);
  const roomIdBySlug = new Map(roomRows.map((r) => [r.slug, r.id]));

  const sampleVerifiedReviews = [
    {
      roomTypeId: roomIdBySlug.get('standard-queen') ?? null,
      guestName: 'Budi Santoso',
      rating: 5,
      commentId:
        'Kamar bersih, parkir langsung di depan pintu kamar sangat praktis untuk perjalanan dinas di Sidareja.',
      commentEn:
        'Spotless room with convenient direct front-door parking, ideal for business trips in Sidareja.',
      visitDate: 'Nov 2026',
      source: 'DIRECT_STAY' as const,
      isApproved: true,
      isFeatured: true,
    },
    {
      roomTypeId: roomIdBySlug.get('deluxe-king') ?? null,
      guestName: 'Siti Rahmawati',
      rating: 5,
      commentId:
        'Kasur king sangat nyaman, air panas lancar, suasana tenang meski dekat jalan utama.',
      commentEn:
        'Very comfortable king bed, reliable hot shower, and quiet courtyard atmosphere near the main road.',
      visitDate: 'Nov 2026',
      source: 'GOOGLE' as const,
      isApproved: true,
      isFeatured: true,
    },
    {
      roomTypeId: roomIdBySlug.get('executive-suite') ?? null,
      guestName: 'Hendra Wijaya',
      rating: 5,
      commentId:
        'Suite luas untuk keluarga saat menghadiri resepsi di Aula Ballroom. Sarapan pagi enak dan staf ramah.',
      commentEn:
        'Spacious suite for our family attending a reception at Aula Ballroom. Great breakfast and warm staff.',
      visitDate: 'Okt 2026',
      source: 'DIRECT_STAY' as const,
      isApproved: true,
      isFeatured: true,
    },
  ];

  for (const rev of sampleVerifiedReviews) {
    if (!existingReviewNames.has(rev.guestName)) {
      await db.insert(guestReviews).values(rev);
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
