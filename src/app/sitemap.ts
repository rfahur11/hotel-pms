import type { MetadataRoute } from 'next';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { roomTypes } from '@/db/schema';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
    'https://hotel-paradise.weboz.my.id';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/rooms`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/ballroom`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/booking/lookup`, changeFrequency: 'monthly', priority: 0.5 },
  ];

  try {
    const activeRooms = await db
      .select({ slug: roomTypes.slug, createdAt: roomTypes.createdAt })
      .from(roomTypes)
      .where(eq(roomTypes.isActive, true));

    const roomRoutes: MetadataRoute.Sitemap = activeRooms.map((r) => ({
      url: `${baseUrl}/rooms/${r.slug}`,
      lastModified: r.createdAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticRoutes, ...roomRoutes];
  } catch {
    return staticRoutes;
  }
}
