import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { ForbiddenError, UnauthorizedError } from '@/lib/errors';

export type StaffRole = 'ADMIN' | 'FRONT_DESK' | 'HOUSEKEEPING';

export const SESSION_COOKIE_NAME = 'hotel_pms_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export interface SessionPayload {
  userId: number;
  username?: string;
  email: string;
  name: string;
  role: StaffRole;
  exp: number;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('FATAL: AUTH_SECRET must be set (min 16 chars).');
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(
  user: Omit<SessionPayload, 'exp'>,
  nowMs: number = Date.now()
): string {
  const payload: SessionPayload = {
    ...user,
    exp: nowMs + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string,
  nowMs: number = Date.now()
): SessionPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp <= nowMs) return null;
    if (!['ADMIN', 'FRONT_DESK', 'HOUSEKEEPING'].includes(parsed.role)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getStaffSession(
  req?: NextRequest
): Promise<SessionPayload | null> {
  if (req) {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    return token ? verifySessionToken(token) : null;
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function requireStaffRole(
  allowedRoles: StaffRole[],
  req?: NextRequest
): Promise<SessionPayload> {
  const session = await getStaffSession(req);
  if (!session) {
    throw new UnauthorizedError('Staff authentication required.');
  }
  if (!allowedRoles.includes(session.role)) {
    throw new ForbiddenError(
      `Role ${session.role} is not permitted for this operation.`
    );
  }
  return session;
}
