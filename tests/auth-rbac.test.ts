import crypto from 'node:crypto';
import { describe, it, expect, beforeAll } from 'vitest';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '@/lib/auth';
import { normalizeLoginIdentifier } from '@/app/api/pms/auth/login/route';

beforeAll(() => {
  process.env.AUTH_SECRET = 'test_secret_minimum_32_characters_long';
});

describe('Staff Auth & Session Tokens', () => {
  it('verifies valid scrypt password hash and rejects wrong password', () => {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync('FrontDesk123!', salt, 64).toString('hex');
    const hash = `${salt}:${derived}`;

    expect(verifyPassword('FrontDesk123!', hash)).toBe(true);
    expect(verifyPassword('WrongPass', hash)).toBe(false);
  });

  it('signs and verifies valid session token', () => {
    const now = 1_700_000_000_000;
    const token = signSessionToken(
      { userId: 1, email: 'admin@hotel.local', name: 'Admin', role: 'ADMIN' },
      now
    );
    const decoded = verifySessionToken(token, now + 60_000);
    expect(decoded).not.toBeNull();
    expect(decoded?.role).toBe('ADMIN');
    expect(decoded?.userId).toBe(1);
  });

  it('rejects tampered or expired session tokens', () => {
    const now = 1_700_000_000_000;
    const token = signSessionToken(
      { userId: 2, username: 'frontdesk', email: 'fd@hotel.local', name: 'FD', role: 'FRONT_DESK' },
      now
    );
    expect(verifySessionToken(`${token}tampered`, now + 1000)).toBeNull();
    expect(verifySessionToken(token, now + 13 * 60 * 60 * 1000)).toBeNull();
  });

  it('normalizes username/email identifiers and hashes passwords consistently', () => {
    expect(normalizeLoginIdentifier('  FrontDesk  ')).toBe('frontdesk');
    expect(normalizeLoginIdentifier(' ADMIN@Hotel.Local ')).toBe('admin@hotel.local');
    const hashed = hashPassword('SecretPass123!');
    expect(verifyPassword('SecretPass123!', hashed)).toBe(true);
    expect(verifyPassword('WrongPass', hashed)).toBe(false);
  });
});
