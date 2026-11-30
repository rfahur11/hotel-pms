export function buildRoomDetailHref(
  slug: string,
  params?: {
    checkIn?: string;
    checkOut?: string;
    adults?: number;
    children?: number;
    rooms?: number;
  },
): string {
  const qs = new URLSearchParams();
  if (params?.checkIn) qs.set('checkIn', params.checkIn);
  if (params?.checkOut) qs.set('checkOut', params.checkOut);
  if (params?.adults) qs.set('adults', String(params.adults));
  if (params?.children !== undefined && params.children > 0) {
    qs.set('children', String(params.children));
  }
  if (params?.rooms && params.rooms > 1) {
    qs.set('rooms', String(params.rooms));
  }
  const query = qs.toString();
  return query ? `/rooms/${slug}?${query}` : `/rooms/${slug}`;
}
