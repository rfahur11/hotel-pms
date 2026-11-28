import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  auditLogs,
  bookings,
  folioItems,
  folios,
  payments,
} from '@/db/schema';
import { NotFoundError, ValidationError } from '@/lib/errors';

export function computeFolioBalance(
  roomTotalCents: number,
  extrasTotalCents: number,
  paidTotalCents: number
): number {
  return roomTotalCents + extrasTotalCents - paidTotalCents;
}

export function derivePaymentStatus(
  balanceCents: number,
  paidTotalCents: number
): 'UNPAID' | 'PARTIAL' | 'PAID' {
  if (balanceCents <= 0) return 'PAID';
  if (paidTotalCents > 0) return 'PARTIAL';
  return 'UNPAID';
}

export const addFolioItemSchema = z.object({
  folioId: z.number().int().positive(),
  description: z.string().trim().min(2).max(160),
  amountCents: z.number().int().positive(),
  actorUserId: z.number().int().positive(),
});

export async function addFolioItem(rawInput: z.infer<typeof addFolioItemSchema>) {
  const parsed = addFolioItemSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT id, booking_id, room_total_cents, extras_total_cents, paid_total_cents FROM ${folios} WHERE id = ${input.folioId} FOR UPDATE`
    );
    const folio = locked.rows[0] as
      | {
          id: number;
          booking_id: number;
          room_total_cents: number;
          extras_total_cents: number;
          paid_total_cents: number;
        }
      | undefined;

    if (!folio) {
      throw new NotFoundError(`Folio ${input.folioId} not found.`);
    }

    const [item] = await tx
      .insert(folioItems)
      .values({
        folioId: folio.id,
        description: input.description,
        amountCents: input.amountCents,
        createdByUserId: input.actorUserId,
      })
      .returning();

    const newExtras = folio.extras_total_cents + input.amountCents;
    const newBalance = computeFolioBalance(
      folio.room_total_cents,
      newExtras,
      folio.paid_total_cents
    );
    const newPaymentStatus = derivePaymentStatus(newBalance, folio.paid_total_cents);

    await tx
      .update(folios)
      .set({
        extrasTotalCents: newExtras,
        balanceCents: newBalance,
        updatedAt: new Date(),
      })
      .where(eq(folios.id, folio.id));

    await tx
      .update(bookings)
      .set({ paymentStatus: newPaymentStatus, updatedAt: new Date() })
      .where(eq(bookings.id, folio.booking_id));

    await tx.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: 'FOLIO_ITEM_ADDED',
      entityType: 'folio',
      entityId: String(folio.id),
      metadata: {
        itemId: item.id,
        description: input.description,
        amountCents: input.amountCents,
        balanceCents: newBalance,
      },
    });

    return {
      item,
      extrasTotalCents: newExtras,
      balanceCents: newBalance,
      paymentStatus: newPaymentStatus,
    };
  });
}

export const settleFolioPaymentSchema = z.object({
  folioId: z.number().int().positive(),
  method: z.enum(['CASH', 'EDC', 'QRIS']),
  amountCents: z.number().int().positive(),
  externalRef: z.string().trim().max(128).optional(),
  actorUserId: z.number().int().positive(),
});

export async function settleFolioPayment(
  rawInput: z.infer<typeof settleFolioPaymentSchema>
) {
  const parsed = settleFolioPaymentSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT id, booking_id, room_total_cents, extras_total_cents, paid_total_cents, balance_cents FROM ${folios} WHERE id = ${input.folioId} FOR UPDATE`
    );
    const folio = locked.rows[0] as
      | {
          id: number;
          booking_id: number;
          room_total_cents: number;
          extras_total_cents: number;
          paid_total_cents: number;
          balance_cents: number;
        }
      | undefined;

    if (!folio) {
      throw new NotFoundError(`Folio ${input.folioId} not found.`);
    }
    if (folio.balance_cents <= 0) {
      throw new ValidationError('Folio is already fully settled.');
    }
    if (input.amountCents > folio.balance_cents) {
      throw new ValidationError(
        `Payment (${input.amountCents}) exceeds remaining balance (${folio.balance_cents}).`
      );
    }

    const [payment] = await tx
      .insert(payments)
      .values({
        bookingId: folio.booking_id,
        folioId: folio.id,
        method: input.method,
        amountCents: input.amountCents,
        externalRef: input.externalRef ?? null,
        status: 'SETTLED',
      })
      .returning();

    const newPaid = folio.paid_total_cents + input.amountCents;
    const newBalance = computeFolioBalance(
      folio.room_total_cents,
      folio.extras_total_cents,
      newPaid
    );
    const newPaymentStatus = derivePaymentStatus(newBalance, newPaid);

    await tx
      .update(folios)
      .set({
        paidTotalCents: newPaid,
        balanceCents: newBalance,
        updatedAt: new Date(),
      })
      .where(eq(folios.id, folio.id));

    await tx
      .update(bookings)
      .set({ paymentStatus: newPaymentStatus, updatedAt: new Date() })
      .where(eq(bookings.id, folio.booking_id));

    await tx.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: 'FOLIO_PAYMENT_SETTLED',
      entityType: 'folio',
      entityId: String(folio.id),
      metadata: {
        paymentId: payment.id,
        method: input.method,
        amountCents: input.amountCents,
        balanceCents: newBalance,
      },
    });

    return {
      payment,
      paidTotalCents: newPaid,
      balanceCents: newBalance,
      paymentStatus: newPaymentStatus,
    };
  });
}
