import {
  pgTable,
  pgEnum,
  serial,
  text,
  integer,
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
});

export const hotelSettings = pgTable('hotel_settings', {
  id: integer('id').primaryKey().default(1),
  hotelName: text('hotel_name').notNull(),
  tagline: text('tagline').notNull(),
  address: text('address').notNull().default(''),
  phone: text('phone').notNull().default(''),
  email: text('email').notNull().default(''),
  logoUrl: text('logo_url'),
  heroImageUrl: text('hero_image_url'),
  themePreset: themePresetEnum('theme_preset').notNull().default('classic-stone'),
  accentColor: text('accent_color').notNull().default('#1c1917'),
  arrivalCutoffHour: integer('arrival_cutoff_hour').notNull().default(18),
  arrivalCutoffTime: text('arrival_cutoff_time').notNull().default('18:00'),
  checkInTime: text('check_in_time').notNull().default('14:00'),
  checkOutTime: text('check_out_time').notNull().default('12:00'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: staffRoleEnum('role').notNull().default('FRONT_DESK'),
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
});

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
