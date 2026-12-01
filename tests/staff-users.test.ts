import { describe, it, expect } from 'vitest';
import { createStaffUserSchema, updateStaffUserSchema } from '@/services/users';

describe('Staff Account Management Validation Schemas', () => {
  it('normalizes username to lowercase and accepts valid staff payload', () => {
    const parsed = createStaffUserSchema.safeParse({
      name: 'Budi Santoso',
      username: '  Budi.FD  ',
      role: 'FRONT_DESK',
      password: 'Password123!',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe('budi.fd');
      expect(parsed.data.role).toBe('FRONT_DESK');
    }
  });

  it('rejects usernames with spaces or invalid characters', () => {
    const parsed = createStaffUserSchema.safeParse({
      name: 'Invalid User',
      username: 'bad user!',
      role: 'HOUSEKEEPING',
      password: 'Password123!',
    });

    expect(parsed.success).toBe(false);
  });

  it('rejects short passwords on creation and reset', () => {
    expect(
      createStaffUserSchema.safeParse({
        name: 'Test',
        username: 'tester',
        role: 'ADMIN',
        password: '123',
      }).success
    ).toBe(false);

    expect(
      updateStaffUserSchema.safeParse({
        newPassword: '123',
      }).success
    ).toBe(false);
  });
});
