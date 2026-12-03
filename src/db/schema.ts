import {
  pgTable,
  pgEnum,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  date,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';

// TECH-LOCK: drizzle-orm 0.45.4 PostgreSQL schema
export const staffRoleEnum = pgEnum('staff_role', [
  'ADMIN',
  'FRONT_DESK',
  'HOUSEKEEPING',
]);

export const roomStatusEnum = pgEnum('room_status', [
  'CLEAN',
  'DIRTY',
  'OCCUPIED',
  'MAINTENANCE',
]);

export const bookingStatusEnum = pgEnum('booking_status', [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'CHECKED_IN',
  'CHECKED_OUT',
  'CANCELLED',
  'EXPIRED',
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'ONLINE',
  'PAY_AT_HOTEL',
  'CASH',
  'EDC',
  'QRIS',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'UNPAID',
  'PARTIAL',
  'PAID',
  'REFUNDED',
]);

export const paymentTxStatusEnum = pgEnum('payment_tx_status', [
  'PENDING',
  'SETTLED',
  'FAILED',
]);

export const themePresetEnum = pgEnum('theme_preset', [
  'classic-stone',
  'tropical-resort',
  'urban-boutique',
]);

export const socialPlatformEnum = pgEnum('social_platform', [
  'INSTAGRAM',
  'TIKTOK',
  'YOUTUBE',
]);

export const ballroomInquiryStatusEnum = pgEnum('ballroom_inquiry_status', [
  'NEW',
  'CONTACTED',
  'CONFIRMED',
  'CANCELLED',
]);

export const reviewSourceEnum = pgEnum('review_source', [
  'GOOGLE',
  'DIRECT',
  'DIRECT_STAY',
]);

export interface CachedGoogleReview {
  authorName: string;
  rating: number;
  text: string;
  relativeTimeDescription: string;
  publishTime: string;
  authorPhotoUrl?: string;
}

export interface BallroomGallerySlot {
  url: string;
  titleId: string;
  titleEn: string;
  captionId: string;
  captionEn: string;
}

export interface BallroomSeatingLayout {
  key: string;
  nameId: string;
  nameEn: string;
  capacityId: string;
  capacityEn: string;
  detailId: string;
  detailEn: string;
}

export const ballroomProfile = pgTable('ballroom_profile', {
  id: integer('id').primaryKey().default(1),
  galleryImages: jsonb('gallery_images')
    .$type<BallroomGallerySlot[]>()
    .notNull()
    .default([]),
  totalArea: text('total_area').notNull().default('520 m²'),
  ceilingHeight: text('ceiling_height').notNull().default('5.5 m'),
  parkingCapacity: text('parking_capacity').notNull().default('60+'),
  stageSoundSpec: text('stage_sound_spec').notNull().default('Pro Audio + Lighting'),
  wifiSpec: text('wifi_spec').notNull().default('100 Mbps Fiber Wi-Fi'),
  virtualTourUrl: text('virtual_tour_url').notNull().default(''),
  seatingLayouts: jsonb('seating_layouts')
    .$type<BallroomSeatingLayout[]>()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const ballroomPackages = pgTable('ballroom_packages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  eventType: text('event_type').notNull().default('Wedding'),
  badgeId: text('badge_id').notNull().default(''),
  badgeEn: text('badge_en').notNull().default(''),
  titleId: text('title_id').notNull(),
  titleEn: text('title_en').notNull(),
  subtitleId: text('subtitle_id').notNull().default(''),
  subtitleEn: text('subtitle_en').notNull().default(''),
  inclusionsId: jsonb('inclusions_id').$type<string[]>().notNull().default([]),
  inclusionsEn: jsonb('inclusions_en').$type<string[]>().notNull().default([]),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
},
  (table) => [
    index('ballroom_packages_active_sort_idx').on(table.isActive, table.sortOrder),
  ]
);

export const ballroomInquiries = pgTable('ballroom_inquiries', {
  id: serial('id').primaryKey(),
  eventType: text('event_type').notNull(),
  preferredDate: text('preferred_date').notNull(),
  guestCount: integer('guest_count').notNull(),
  contactName: text('contact_name').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  notes: text('notes').notNull().default(''),
  status: ballroomInquiryStatusEnum('status').notNull().default('NEW'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
},
  (table) => [
    index('ballroom_inquiries_status_created_idx').on(table.status, table.createdAt),
  ]
);

export const socialHighlights = pgTable('social_highlights', {
  id: serial('id').primaryKey(),
  platform: socialPlatformEnum('platform').notNull(),
  title: text('title').notNull(),
  postUrl: text('post_url').notNull(),
  embedUrl: text('embed_url').notNull(),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  caption: text('caption').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
},
  (table) => [
    index('social_highlights_sort_idx').on(table.sortOrder, table.createdAt),
  ]
);

export const featuredPackages = pgTable('featured_packages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  tag: text('tag').notNull(),
  tagId: text('tag_id').notNull().default(''),
  title: text('title').notNull(),
  titleId: text('title_id').notNull().default(''),
  description: text('description').notNull(),
  descriptionId: text('description_id').notNull().default(''),
  highlight: text('highlight').notNull(),
  highlightId: text('highlight_id').notNull().default(''),
  targetUrl: text('target_url').notNull().default('/rooms'),
  ctaLabel: text('cta_label').notNull().default('Check Dates'),
  ctaLabelId: text('cta_label_id').notNull().default('Cek Tanggal'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
},
  (table) => [
    index('featured_packages_active_sort_idx').on(table.isActive, table.sortOrder),
  ]
);

export const roomReviews = pgTable('room_reviews', {
  id: serial('id').primaryKey(),
  roomTypeId: integer('room_type_id')
    .notNull()
    .references(() => roomTypes.id, { onDelete: 'cascade' }),
  guestName: text('guest_name').notNull(),
  stayType: text('stay_type').notNull().default('Verified Stay'),
  stayDate: text('stay_date').notNull(),
  rating: integer('rating').notNull().default(5),
  cleanlinessScore: integer('cleanliness_score').notNull().default(5),
  comfortScore: integer('comfort_score').notNull().default(5),
  staffScore: integer('staff_score').notNull().default(5),
  locationScore: integer('location_score').notNull().default(5),
  quote: text('quote').notNull(),
  isVerified: boolean('is_verified').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
},
  (table) => [
    index('room_reviews_type_created_idx').on(table.roomTypeId, table.createdAt),
  ]
);

export const hotelSettings = pgTable('hotel_settings', {
  id: integer('id').primaryKey().default(1),
  hotelName: text('hotel_name').notNull(),
  tagline: text('tagline').notNull(),
  address: text('address').notNull().default(''),
  phone: text('phone').notNull().default(''),
  email: text('email').notNull().default(''),
  logoUrl: text('logo_url'),
  heroImageUrl: text('hero_image_url'),
  heroBadgeId: text('hero_badge_id')
    .notNull()
    .default('SIDAREJA · CILACAP · JAWA TENGAH'),
  heroBadgeEn: text('hero_badge_en')
    .notNull()
    .default('SIDAREJA · CILACAP · CENTRAL JAVA'),
  heroTitleId: text('hero_title_id')
    .notNull()
    .default('Kenyamanan Menginap & Ballroom Elegan di Jantung Sidareja'),
  heroTitleEn: text('hero_title_en')
    .notNull()
    .default('Comfort Stay & Event Ballroom in the Heart of Sidareja'),
  heroSubtitleId: text('hero_subtitle_id')
    .notNull()
    .default(
      'Penginapan asri selangkah dari Alun-Alun Sidareja—dilengkapi parkir halaman langsung, kamar ber-AC nyaman, dan aula ballroom elegan.'
    ),
  heroSubtitleEn: text('hero_subtitle_en')
    .notNull()
    .default(
      'A serene stay steps from Alun-Alun Sidareja—featuring direct courtyard parking, cool AC rooms, and an elegant event ballroom.'
    ),
  themePreset: themePresetEnum('theme_preset').notNull().default('classic-stone'),
  accentColor: text('accent_color').notNull().default('#1c1917'),
  arrivalCutoffHour: integer('arrival_cutoff_hour').notNull().default(18),
  arrivalCutoffTime: text('arrival_cutoff_time').notNull().default('18:00'),
  checkInTime: text('check_in_time').notNull().default('14:00'),
  checkOutTime: text('check_out_time').notNull().default('12:00'),
  googlePlaceId: text('google_place_id').notNull().default(''),
  googleReviewUrl: text('google_review_url').notNull().default(''),
  googleRating: doublePrecision('google_rating').notNull().default(4.8),
  googleTotalReviews: integer('google_total_reviews').notNull().default(0),
  cachedGoogleReviews: jsonb('cached_google_reviews')
    .$type<CachedGoogleReview[]>()
    .notNull()
    .default([]),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const guestReviews = pgTable(
  'guest_reviews',
  {
    id: serial('id').primaryKey(),
    roomTypeId: integer('room_type_id').references(() => roomTypes.id, {
      onDelete: 'set null',
    }),
    bookingId: integer('booking_id')
      .unique()
      .references(() => bookings.id, { onDelete: 'set null' }),
    guestName: text('guest_name').notNull(),
    rating: integer('rating').notNull().default(5),
    commentId: text('comment_id').notNull(),
    commentEn: text('comment_en').notNull().default(''),
    visitDate: text('visit_date').notNull(),
    source: reviewSourceEnum('source').notNull().default('DIRECT'),
    isApproved: boolean('is_approved').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('guest_reviews_featured_idx').on(table.isFeatured, table.createdAt),
    index('guest_reviews_room_approved_idx').on(
      table.roomTypeId,
      table.isApproved,
      table.createdAt
    ),
  ]
);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: staffRoleEnum('role').notNull().default('FRONT_DESK'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const roomTypes = pgTable('room_types', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull().default('Standard & Deluxe'),
  description: text('description').notNull(),
  baseRateCents: integer('base_rate_cents').notNull(),
  sizeSqm: integer('size_sqm').notNull().default(22),
  bedType: text('bed_type').notNull().default('1 Queen Bed'),
  maxGuests: integer('max_guests').notNull().default(2),
  amenities: jsonb('amenities').$type<string[]>().notNull().default([]),
  images: jsonb('images').$type<string[]>().notNull().default([]),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
},
  (table) => [
    index('room_types_active_idx').on(table.isActive),
  ]
);

export const rooms = pgTable(
  'rooms',
  {
    id: serial('id').primaryKey(),
    roomTypeId: integer('room_type_id')
      .notNull()
      .references(() => roomTypes.id, { onDelete: 'restrict' }),
    roomNumber: text('room_number').notNull().unique(),
    floor: integer('floor').notNull(),
    status: roomStatusEnum('status').notNull().default('CLEAN'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('rooms_type_status_idx').on(table.roomTypeId, table.status)]
);

export const bookings = pgTable(
  'bookings',
  {
    id: serial('id').primaryKey(),
    bookingCode: text('booking_code').notNull().unique(),
    roomTypeId: integer('room_type_id')
      .notNull()
      .references(() => roomTypes.id, { onDelete: 'restrict' }),
    assignedRoomId: integer('assigned_room_id').references(() => rooms.id, {
      onDelete: 'set null',
    }),
    guestName: text('guest_name').notNull(),
    guestEmail: text('guest_email').notNull(),
    guestPhone: text('guest_phone').notNull(),
    guestsCount: integer('guests_count').notNull().default(1),
    checkInDate: date('check_in_date', { mode: 'string' }).notNull(),
    checkOutDate: date('check_out_date', { mode: 'string' }).notNull(),
    nightsCount: integer('nights_count').notNull(),
    totalAmountCents: integer('total_amount_cents').notNull(),
    paymentMethod: paymentMethodEnum('payment_method').notNull(),
    paymentStatus: paymentStatusEnum('payment_status').notNull().default('UNPAID'),
    status: bookingStatusEnum('status').notNull().default('PENDING_PAYMENT'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    arrivalCutoffAt: timestamp('arrival_cutoff_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('bookings_availability_idx').on(
      table.roomTypeId,
      table.status,
      table.checkInDate,
      table.checkOutDate
    ),
    index('bookings_checkin_idx').on(table.checkInDate, table.status),
    index('bookings_created_idx').on(table.createdAt),
  ]
);

export const folios = pgTable('folios', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .notNull()
    .unique()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  roomTotalCents: integer('room_total_cents').notNull(),
  extrasTotalCents: integer('extras_total_cents').notNull().default(0),
  paidTotalCents: integer('paid_total_cents').notNull().default(0),
  balanceCents: integer('balance_cents').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const folioItems = pgTable('folio_items', {
  id: serial('id').primaryKey(),
  folioId: integer('folio_id')
    .notNull()
    .references(() => folios.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  amountCents: integer('amount_cents').notNull(),
  createdByUserId: integer('created_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .notNull()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  folioId: integer('folio_id').references(() => folios.id, { onDelete: 'set null' }),
  method: paymentMethodEnum('method').notNull(),
  amountCents: integer('amount_cents').notNull(),
  externalRef: text('external_ref'),
  status: paymentTxStatusEnum('status').notNull().default('PENDING'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const webhookEvents = pgTable('webhook_events', {
  id: serial('id').primaryKey(),
  eventId: text('event_id').notNull().unique(),
  provider: text('provider').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
