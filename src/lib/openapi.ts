export interface OpenApiEndpointExample {
  id: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  tag: 'Public' | 'Webhooks' | 'PMS';
  summary: string;
  auth: string;
  sampleQuery?: string;
  sampleBody?: Record<string, unknown>;
}

export const OPENAPI_ENDPOINTS: OpenApiEndpointExample[] = [
  {
    id: 'get-social-highlights',
    method: 'GET',
    path: '/api/social-highlights',
    tag: 'Public',
    summary: 'List curated Instagram/TikTok/YouTube video highlights',
    auth: 'Public',
  },
  {
    id: 'pms-create-social-highlight',
    method: 'POST',
    path: '/api/pms/social-highlights',
    tag: 'PMS',
    summary: 'Add official social media Reel/video embed to homepage catalog',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: {
      platform: 'INSTAGRAM',
      title: 'Ballroom & VIP Suite Tour',
      postUrl: 'https://www.instagram.com/reel/C8xYz123AbC/',
      caption: 'Quick tour of our Sidareja Ballroom & Suites.',
      sortOrder: 1,
    },
  },
  {
    id: 'get-settings',
    method: 'GET',
    path: '/api/settings',
    tag: 'Public',
    summary: 'Get public hotel branding & theme preset',
    auth: 'Public',
  },
  {
    id: 'pms-update-settings',
    method: 'PATCH',
    path: '/api/pms/settings',
    tag: 'PMS',
    summary: 'Update hotel branding, theme preset, and arrival cutoff hour',
    auth: 'Staff Session (ADMIN only)',
    sampleBody: {
      hotelName: 'Hotel Nusantara',
      tagline: 'Warm hospitality by the coast.',
      address: 'Jl. Pantai No. 12, Bali',
      phone: '+62 361 555010',
      email: 'stay@hotelnusantara.local',
      themePreset: 'tropical-resort',
      accentColor: '#0f766e',
      arrivalCutoffHour: 18,
    },
  },
  {
    id: 'get-availability',
    method: 'GET',
    path: '/api/availability',
    tag: 'Public',
    summary: 'Search available room types for date range',
    auth: 'Public',
    sampleQuery: '?checkIn=2026-12-01&checkOut=2026-12-03&guests=2',
  },
  {
    id: 'create-booking',
    method: 'POST',
    path: '/api/bookings',
    tag: 'Public',
    summary: 'Create reservation (ONLINE 15-min hold or PAY_AT_HOTEL)',
    auth: 'Public (Idempotent)',
    sampleBody: {
      roomTypeId: 1,
      checkInDate: '2026-12-01',
      checkOutDate: '2026-12-03',
      guestsCount: 2,
      guestName: 'Budi Santoso',
      guestEmail: 'budi@example.com',
      guestPhone: '+628123456789',
      paymentMethod: 'PAY_AT_HOTEL',
      idempotencyKey: 'idem-demo-0001',
    },
  },
  {
    id: 'get-booking-by-code',
    method: 'GET',
    path: '/api/bookings/{code}',
    tag: 'Public',
    summary: 'Lookup booking & folio status (requires matching guest email or phone)',
    auth: 'Guest Code + Contact',
    sampleQuery: '?contact=budi@example.com',
  },
  {
    id: 'payment-webhook',
    method: 'POST',
    path: '/api/webhooks/payment',
    tag: 'Webhooks',
    summary: 'Process HMAC-signed payment gateway callback',
    auth: 'HMAC-SHA256 (x-signature, x-timestamp)',
    sampleBody: {
      eventId: 'evt_demo_001',
      provider: 'midtrans',
      bookingCode: 'HTL-20261201-ABCD',
      amountCents: 1300000,
      externalRef: 'PGW-TX-9912',
      status: 'SETTLED',
    },
  },
  {
    id: 'pms-login',
    method: 'POST',
    path: '/api/pms/auth/login',
    tag: 'PMS',
    summary: 'Staff login (sets HttpOnly session cookie)',
    auth: 'Public',
    sampleBody: {
      email: 'frontdesk@hotel.local',
      password: 'FrontDesk123!',
    },
  },
  {
    id: 'pms-rooms',
    method: 'GET',
    path: '/api/pms/rooms',
    tag: 'PMS',
    summary: 'List all rooms & housekeeping statuses',
    auth: 'Staff Session (ADMIN, FRONT_DESK, HOUSEKEEPING)',
  },
  {
    id: 'pms-room-status',
    method: 'PATCH',
    path: '/api/pms/rooms/{id}/status',
    tag: 'PMS',
    summary: 'Update room housekeeping/maintenance status',
    auth: 'Staff Session',
    sampleBody: { status: 'CLEAN' },
  },
  {
    id: 'pms-check-in',
    method: 'POST',
    path: '/api/pms/bookings/{id}/check-in',
    tag: 'PMS',
    summary: 'Assign physical room number & check in guest',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: { roomId: 1 },
  },
  {
    id: 'pms-check-out',
    method: 'POST',
    path: '/api/pms/bookings/{id}/check-out',
    tag: 'PMS',
    summary: 'Check out guest & mark room DIRTY',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: {},
  },
  {
    id: 'pms-folio-item',
    method: 'POST',
    path: '/api/pms/folios/{id}/items',
    tag: 'PMS',
    summary: 'Add extra charge to guest folio',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: { description: 'Minibar Water & Snacks', amountCents: 45000 },
  },
  {
    id: 'pms-folio-settle',
    method: 'POST',
    path: '/api/pms/folios/{id}/settle',
    tag: 'PMS',
    summary: 'Settle folio balance via CASH, EDC, or QRIS',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: { method: 'QRIS', amountCents: 650000, externalRef: 'QR-001' },
  },
  {
    id: 'pms-create-room',
    method: 'POST',
    path: '/api/pms/rooms',
    tag: 'PMS',
    summary: 'Create a physical room unit assigned to a room type and floor',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: {
      roomNumber: '105',
      floor: 1,
      roomTypeId: 1,
      status: 'CLEAN',
    },
  },
  {
    id: 'pms-update-room',
    method: 'PATCH',
    path: '/api/pms/rooms/{id}',
    tag: 'PMS',
    summary: 'Edit or reassign physical room number, floor, room type, or status',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
    sampleBody: {
      roomNumber: '105',
      floor: 1,
      roomTypeId: 1,
      status: 'MAINTENANCE',
    },
  },
  {
    id: 'pms-delete-room',
    method: 'DELETE',
    path: '/api/pms/rooms/{id}',
    tag: 'PMS',
    summary: 'Delete an unused physical room (blocked if active/upcoming bookings exist)',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
  },
  {
    id: 'get-ballroom',
    method: 'GET',
    path: '/api/ballroom',
    tag: 'Public',
    summary: 'Get Ballroom profile (gallery, specs, seating layouts) and active packages',
    auth: 'Public',
  },
  {
    id: 'create-ballroom-inquiry',
    method: 'POST',
    path: '/api/ballroom/inquiries',
    tag: 'Public',
    summary: 'Submit a Ballroom availability inquiry before WhatsApp redirect',
    auth: 'Public',
    sampleBody: {
      eventType: 'Wedding',
      preferredDate: '2026-12-20',
      guestCount: 250,
      contactName: 'Budi Santoso',
      whatsappNumber: '+628123456789',
      notes: 'Evening reception',
    },
  },
  {
    id: 'pms-update-ballroom-profile',
    method: 'PATCH',
    path: '/api/pms/ballroom/profile',
    tag: 'PMS',
    summary: 'Update Ballroom gallery, technical specs, and seating layouts',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
  },
  {
    id: 'pms-list-ballroom-inquiries',
    method: 'GET',
    path: '/api/pms/ballroom/inquiries',
    tag: 'PMS',
    summary: 'List incoming Ballroom inquiries & event dates',
    auth: 'Staff Session (ADMIN, FRONT_DESK)',
  },
];

export function buildOpenApiSpec() {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const ep of OPENAPI_ENDPOINTS) {
    const methodKey = ep.method.toLowerCase();
    paths[ep.path] = paths[ep.path] ?? {};
    paths[ep.path][methodKey] = {
      tags: [ep.tag],
      summary: ep.summary,
      description: `Auth: ${ep.auth}`,
      ...(ep.sampleBody
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  example: ep.sampleBody,
                },
              },
            },
          }
        : {}),
      responses: {
        '200': { description: 'Success' },
        '400': { description: 'Validation error' },
        '401': { description: 'Unauthorized' },
      },
    };
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Hotel PMS & Booking Engine API',
      version: '1.0.0',
      description:
        'OpenAPI 3.1 specification for Public Booking Engine, HMAC Payment Webhooks, and Internal Staff PMS.',
    },
    servers: [{ url: '/' }],
    paths,
  };
}
