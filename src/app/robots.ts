import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
    'https://hotel-paradise.weboz.my.id';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/rooms', '/rooms/*', '/ballroom', '/booking/lookup'],
        disallow: ['/pms/', '/api/', '/checkout'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
