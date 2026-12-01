import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, users } from '@/db/schema';
import { hashPassword } from '@/lib/auth';
import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors';

export const staffRoleSchema = z.enum(['ADMIN', 'FRONT_DESK', 'HOUSEKEEPING']);

export const createStaffUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9._-]{3,32}$/,
      'Username must be 3-32 chars (lowercase letters, numbers, ., _, -).'
    ),
  email: z
    .string()
    .trim()
    .email('Invalid email format.')
    .max(120)
    .optional()
    .or(z.literal('')),
  role: staffRoleSchema.default('FRONT_DESK'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(128),
});

export const updateStaffUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: staffRoleSchema.optional(),
  isActive: z.boolean().optional(),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters.')
    .max(128)
    .optional(),
});

export interface StaffUserDto {
  id: number;
  username: string;
  email: string | null;
  name: string;
  role: 'ADMIN' | 'FRONT_DESK' | 'HOUSEKEEPING';
  isActive: boolean;
  createdAt: Date;
}

export async function listStaffUsers(): Promise<StaffUserDto[]> {
  return db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.id));
}

export async function createStaffUser(
  rawInput: unknown,
  actorUserId: number
): Promise<StaffUserDto> {
  const parsed = createStaffUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid staff account payload.'
    );
  }

  const { name, username, role, password } = parsed.data;
  const normalizedEmail =
    parsed.data.email && parsed.data.email.trim().length > 0
      ? parsed.data.email.trim().toLowerCase()
      : null;

  const [existingUsername] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username));
  if (existingUsername) {
    throw new ConflictError(`Username "${username}" is already in use.`);
  }

  if (normalizedEmail) {
    const [existingEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail));
    if (existingEmail) {
      throw new ConflictError(`Email "${normalizedEmail}" is already in use.`);
    }
  }

  const [created] = await db
    .insert(users)
    .values({
      username,
      email: normalizedEmail,
      name,
      role,
      passwordHash: hashPassword(password),
      isActive: true,
    })
    .returning({
      id: users.id,
      username: users.username,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
    });

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'CREATE_STAFF_USER',
    entityType: 'user',
    entityId: String(created.id),
    metadata: { username: created.username, role: created.role },
  });

  return created;
}

export async function updateStaffUser(
  targetUserId: number,
  rawInput: unknown,
  actorUserId: number
): Promise<StaffUserDto> {
  const parsed = updateStaffUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid staff update payload.'
    );
  }

  const [existing] = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(eq(users.id, targetUserId));
  if (!existing) {
    throw new NotFoundError('Staff user not found.');
  }

  if (parsed.data.isActive === false && targetUserId === actorUserId) {
    throw new ValidationError('You cannot deactivate your own active account.');
  }

  const updateFields: Partial<typeof users.$inferInsert> = {};
  if (parsed.data.name !== undefined) updateFields.name = parsed.data.name;
  if (parsed.data.role !== undefined) updateFields.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) {
    updateFields.isActive = parsed.data.isActive;
  }
  if (parsed.data.newPassword !== undefined) {
    updateFields.passwordHash = hashPassword(parsed.data.newPassword);
  }

  if (Object.keys(updateFields).length === 0) {
    throw new ValidationError('No valid fields provided for update.');
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, targetUserId))
    .returning({
      id: users.id,
      username: users.username,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
    });

  await db.insert(auditLogs).values({
    actorUserId,
    action: parsed.data.newPassword ? 'RESET_STAFF_PASSWORD' : 'UPDATE_STAFF_USER',
    entityType: 'user',
    entityId: String(updated.id),
    metadata: {
      username: updated.username,
      role: updated.role,
      isActive: updated.isActive,
    },
  });

  return updated;
}
