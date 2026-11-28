import { NextResponse } from 'next/server';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { processPaymentWebhook } from '@/services/payment';

export async function POST(request: Request) {
  try {
    const signatureHex = request.headers.get('x-signature') ?? '';
    const timestampRaw = request.headers.get('x-timestamp') ?? '';
    const timestampMs = Number(timestampRaw);

    if (!signatureHex || !Number.isFinite(timestampMs)) {
      throw new ValidationError('Missing x-signature or x-timestamp header.');
    }

    const rawBody = await request.text();
    const result = await processPaymentWebhook({
      rawBody,
      signatureHex,
      timestampMs,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
