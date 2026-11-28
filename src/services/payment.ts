import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  auditLogs,
  bookings,
  folios,
  payments,
  webhookEvents,
} from '@/db/schema';
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '@/lib/errors';
import { verifyWebhookSignature } from '@/lib/security';
import { computeFolioBalance, derivePaymentStatus } from './folio';

export const paymentWebhookPayloadSchema = z.object({
  eventId: z.string().trim().min(4).max(128),
  provider: z.string().trim().min(2).max(64).default('gateway'),
  bookingCode: z.string().trim().min(4).max(64),
  amountCents: z.number().int().positive(),
  externalRef: z.string().trim().min(2).max(128),
  status: z.enum(['SETTLED', 'FAILED']),
});

export type PaymentWebhookPayload = z.infer<typeof paymentWebhookPayloadSchema>;

export interface ProcessWebhookResult {
  received: true;
  deduplicated: boolean;
  bookingCode: string;
  paymentStatus?: string;
}

export async function processPaymentWebhook(params: {
  rawBody: string;
  signatureHex: string;
  timestampMs: number;
  nowMs?: number;
}): Promise<ProcessWebhookResult> {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error('FATAL: PAYMENT_WEBHOOK_SECRET environment variable is not set.');
  }

  const isValid = verifyWebhookSignature(
    params.rawBody,
    params.signatureHex,
    params.timestampMs,
    secret,
    params.nowMs
  );
  if (!isValid) {
    throw new UnauthorizedError('Invalid or expired webhook signature.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(params.rawBody);
  } catch {
    throw new ValidationError('Webhook body must be valid JSON.');
  }

  const parsed = paymentWebhookPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const event = parsed.data;

  return db.transaction(async (tx) => {
    // B2: Deduplicate webhook event by unique eventId
    const insertedEvents = await tx
      .insert(webhookEvents)
      .values({
        eventId: event.eventId,
        provider: event.provider,
        payload: parsedJson as Record<string, unknown>,
      })
      .onConflictDoNothing({ target: webhookEvents.eventId })
      .returning({ id: webhookEvents.id });

    if (insertedEvents.length === 0) {
      return {
        received: true,
        deduplicated: true,
        bookingCode: event.bookingCode,
      };
    }

    // B1: Lock booking row
    const locked = await tx.execute(
      sql`SELECT id, status FROM ${bookings} WHERE booking_code = ${event.bookingCode} FOR UPDATE`
    );
    const bookingRow = locked.rows[0] as { id: number; status: string } | undefined;
    if (!bookingRow) {
      throw new NotFoundError(`Booking ${event.bookingCode} not found.`);
    }

    const [folio] = await tx
      .select()
      .from(folios)
      .where(eq(folios.bookingId, bookingRow.id));

    if (!folio) {
      throw new NotFoundError(`Folio for booking ${event.bookingCode} not found.`);
    }

    if (event.status === 'SETTLED') {
      const updatedPending = await tx
        .update(payments)
        .set({
          status: 'SETTLED',
          externalRef: event.externalRef,
          amountCents: event.amountCents,
        })
        .where(
          and(
            eq(payments.bookingId, bookingRow.id),
            eq(payments.method, 'ONLINE'),
            eq(payments.status, 'PENDING')
          )
        )
        .returning({ id: payments.id });

      if (updatedPending.length === 0) {
        await tx.insert(payments).values({
          bookingId: bookingRow.id,
          folioId: folio.id,
          method: 'ONLINE',
          amountCents: event.amountCents,
          externalRef: event.externalRef,
          status: 'SETTLED',
        });
      }

      const newPaid = folio.paidTotalCents + event.amountCents;
      const newBalance = computeFolioBalance(
        folio.roomTotalCents,
        folio.extrasTotalCents,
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
        .set({
          status:
            bookingRow.status === 'PENDING_PAYMENT' ? 'CONFIRMED' : bookingRow.status as never,
          paymentStatus: newPaymentStatus,
          expiresAt: null,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingRow.id));

      await tx.insert(auditLogs).values({
        action: 'WEBHOOK_PAYMENT_SETTLED',
        entityType: 'booking',
        entityId: String(bookingRow.id),
        metadata: {
          eventId: event.eventId,
          externalRef: event.externalRef,
          amountCents: event.amountCents,
          paymentStatus: newPaymentStatus,
        },
      });

      return {
        received: true,
        deduplicated: false,
        bookingCode: event.bookingCode,
        paymentStatus: newPaymentStatus,
      };
    }

    await tx
      .update(payments)
      .set({ status: 'FAILED', externalRef: event.externalRef })
      .where(
        and(
          eq(payments.bookingId, bookingRow.id),
          eq(payments.method, 'ONLINE'),
          eq(payments.status, 'PENDING')
        )
      );

    await tx.insert(auditLogs).values({
      action: 'WEBHOOK_PAYMENT_FAILED',
      entityType: 'booking',
      entityId: String(bookingRow.id),
      metadata: {
        eventId: event.eventId,
        externalRef: event.externalRef,
      },
    });

    return {
      received: true,
      deduplicated: false,
      bookingCode: event.bookingCode,
      paymentStatus: 'UNPAID',
    };
  });
}
