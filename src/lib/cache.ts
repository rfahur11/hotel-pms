import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';

export const PUBLIC_DATA_CACHE_TAG = 'hotel-public-data';
export const PUBLIC_DATA_REVALIDATE_SECONDS = 300;

/**
 * Wraps a public read query in Next.js unstable_cache with the shared
 * `hotel-public-data` tag and 5-minute fallback TTL.
 * Bypasses Next.js incremental cache when running inside Vitest.
 */
export function cachedPublicQuery<T>(
  keyParts: string[],
  fn: () => Promise<T>,
  revalidate: number = PUBLIC_DATA_REVALIDATE_SECONDS
): () => Promise<T> {
  if (process.env.VITEST) {
    return fn;
  }
  return unstable_cache(fn, keyParts, {
    tags: [PUBLIC_DATA_CACHE_TAG],
    revalidate,
  });
}

/**
 * Purges all cached public hotel queries and revalidates public pages
 * immediately after any /pms admin mutation.
 */
export function revalidatePublicHotelData() {
  revalidateTag(PUBLIC_DATA_CACHE_TAG, 'max');
  revalidatePath('/', 'layout');
  revalidatePath('/');
  revalidatePath('/rooms', 'layout');
  revalidatePath('/rooms');
  revalidatePath('/ballroom');
}
