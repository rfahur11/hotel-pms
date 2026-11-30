import { describe, it, expect } from 'vitest';
import {
  createPhysicalRoomSchema,
  updatePhysicalRoomSchema,
} from '@/services/pms';

describe('Physical Room Validation Schemas', () => {
  it('accepts valid createPhysicalRoom payload', () => {
    const parsed = createPhysicalRoomSchema.safeParse({
      roomNumber: 'P105',
      floor: 1,
      roomTypeId: 2,
      status: 'CLEAN',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.roomNumber).toBe('P105');
      expect(parsed.data.floor).toBe(1);
      expect(parsed.data.roomTypeId).toBe(2);
      expect(parsed.data.status).toBe('CLEAN');
    }
  });

  it('rejects empty roomNumber or invalid floor', () => {
    const badNumber = createPhysicalRoomSchema.safeParse({
      roomNumber: '   ',
      floor: 1,
      roomTypeId: 1,
    });
    expect(badNumber.success).toBe(false);

    const badFloor = createPhysicalRoomSchema.safeParse({
      roomNumber: '105',
      floor: 0,
      roomTypeId: 1,
    });
    expect(badFloor.success).toBe(false);
  });

  it('rejects OCCUPIED in manual create/edit physical room schemas', () => {
    const createOccupied = createPhysicalRoomSchema.safeParse({
      roomNumber: '105',
      floor: 1,
      roomTypeId: 1,
      status: 'OCCUPIED',
    });
    expect(createOccupied.success).toBe(false);

    const updateOccupied = updatePhysicalRoomSchema.safeParse({
      status: 'OCCUPIED',
    });
    expect(updateOccupied.success).toBe(false);
  });

  it('supports partial updates for reassigning roomTypeId or floor', () => {
    const parsed = updatePhysicalRoomSchema.safeParse({
      floor: 3,
      roomTypeId: 4,
      status: 'MAINTENANCE',
    });
    expect(parsed.success).toBe(true);
  });
});
