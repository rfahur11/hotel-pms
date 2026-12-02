import { eq, or } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { users } from '@/db/schema';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

const loginSchema = z
  .object({
    username: z.string().trim().min(1).max(120).optional(),
    identifier: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().min(1).max(120).optional(),
    password: z.string().min(1),
  })
  .refine(
    (data) => Boolean(data.username || data.identifier || data.email),
    'Username or email is required.'
  );

export function normalizeLoginIdentifier(raw: string): string {
  return raw.trim().toLowerCase();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'Username and password are required.',
        },
        { status: 400 }
      );
    }

    const rawIdentifier =
      parsed.data.username ?? parsed.data.identifier ?? parsed.data.email ?? '';
    const identifier = normalizeLoginIdentifier(rawIdentifier);

    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.username, identifier), eq(users.email, identifier)));

    if (
      !user ||
      !user.isActive ||
      !verifyPassword(parsed.data.password, user.passwordHash)
    ) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    const token = signSessionToken({
      userId: user.id,
      username: user.username,
      email: user.email ?? '',
      name: user.name,
      role: user.role,
    });

    const redirectTo =
      user.role === 'HOUSEKEEPING' ? '/pms/room-board' : '/pms';

    const response = NextResponse.json({
      ok: true,
      redirectTo,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    const isHttps =
      request.url.startsWith('https://') ||
      request.headers.get('x-forwarded-proto') === 'https';

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production' && isHttps,
      path: '/',
      maxAge: 12 * 60 * 60,
    });

    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: 'Authentication service failed.' },
      { status: 500 }
    );
  }
}
