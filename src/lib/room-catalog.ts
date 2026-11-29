export interface RoomMetaInfo {
  badge?: string;
  sizeSqm: number;
  bedType: string;
  viewLabel: string;
  extraBed: string;
  gallery: string[];
}

export function getRoomMeta(slug: string): RoomMetaInfo {
  if (slug.includes('standard')) {
    return {
      badge: 'Best Value',
      sizeSqm: 18,
      bedType: '1 Queen Bed',
      viewLabel: 'Courtyard Access',
      extraBed: 'Not available (compact layout)',
      gallery: [
        '/images/paradise/room-standard.jpg',
        '/images/paradise/hero.jpg',
        '/images/paradise/room-deluxe.jpg',
        '/images/paradise/room-suite.jpg',
        '/images/paradise/ballroom.jpg',
      ],
    };
  }
  if (slug.includes('superior')) {
    return {
      badge: 'Most Popular',
      sizeSqm: 22,
      bedType: '1 Queen Bed',
      viewLabel: 'Garden & Parking Access',
      extraBed: 'Available on request (IDR 100.000/night)',
      gallery: [
        '/images/paradise/room-deluxe.jpg',
        '/images/paradise/room-standard.jpg',
        '/images/paradise/hero.jpg',
        '/images/paradise/room-suite.jpg',
        '/images/paradise/ballroom.jpg',
      ],
    };
  }
  if (slug.includes('deluxe')) {
    return {
      badge: 'Courtyard View',
      sizeSqm: 28,
      bedType: '1 King Bed',
      viewLabel: 'Main Courtyard View',
      extraBed: 'Available on request (IDR 125.000/night)',
      gallery: [
        '/images/paradise/hero.jpg',
        '/images/paradise/room-deluxe.jpg',
        '/images/paradise/room-suite.jpg',
        '/images/paradise/room-standard.jpg',
        '/images/paradise/ballroom.jpg',
      ],
    };
  }
  return {
    badge: 'Best for Families',
    sizeSqm: 42,
    bedType: '1 King Bed + Lounge Sofa',
    viewLabel: 'Ballroom & Garden Wing',
    extraBed: '1 Extra Bed complimentary upon request',
    gallery: [
      '/images/paradise/room-suite.jpg',
      '/images/paradise/ballroom.jpg',
      '/images/paradise/hero.jpg',
      '/images/paradise/room-deluxe.jpg',
      '/images/paradise/room-standard.jpg',
    ],
  };
}

export function buildRoomDetailHref(
  slug: string,
  params?: {
    checkIn?: string;
    checkOut?: string;
    adults?: number;
    children?: number;
    rooms?: number;
  }
): string {
  const qs = new URLSearchParams();
  if (params?.checkIn) qs.set('checkIn', params.checkIn);
  if (params?.checkOut) qs.set('checkOut', params.checkOut);
  if (params?.adults) qs.set('adults', String(params.adults));
  if (params?.children !== undefined && params.children > 0) {
    qs.set('children', String(params.children));
  }
  if (params?.rooms) qs.set('rooms', String(params.rooms));
  const query = qs.toString();
  return query ? `/rooms/${slug}?${query}` : `/rooms/${slug}`;
}
