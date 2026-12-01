import { createNeonAuth } from '@neon/auth/next/server';

export function getNeonAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) {
    throw new Error('NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set.');
  }
  return createNeonAuth({
    baseUrl,
    cookies: { secret },
  });
}
