import crypto from 'node:crypto';

export const WEBHOOK_REPLAY_WINDOW_MS = 300_000;

/**
 * Verifies HMAC-SHA256 webhook signature with a 5-minute replay window
 * and constant-time comparison (cyber-threat-guard 3.1).
 */
export function verifyWebhookSignature(
  payload: string,
  signatureHex: string,
  timestampMs: number,
  secret: string,
  nowMs: number = Date.now()
): boolean {
  if (!secret || !signatureHex || !Number.isFinite(timestampMs)) {
    return false;
  }
  if (Math.abs(nowMs - timestampMs) > WEBHOOK_REPLAY_WINDOW_MS) {
    return false;
  }
  if (!/^[0-9a-f]+$/i.test(signatureHex) || signatureHex.length % 2 !== 0) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestampMs}.${payload}`)
    .digest();
  const signature = Buffer.from(signatureHex, 'hex');

  if (signature.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(signature, expected);
}

export function signWebhookPayload(
  payload: string,
  timestampMs: number,
  secret: string
): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestampMs}.${payload}`)
    .digest('hex');
}
