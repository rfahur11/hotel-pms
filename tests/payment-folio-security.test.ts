import { describe, it, expect } from 'vitest';
import { signWebhookPayload, verifyWebhookSignature } from '@/lib/security';
import { computeFolioBalance, derivePaymentStatus } from '@/services/folio';

describe('Adversarial Webhook Security Audit', () => {
  const SECRET = 'sec_prod_live_8921b';
  const payload = JSON.stringify({
    eventId: 'evt_001',
    bookingCode: 'HTL-20261126-ABCD',
    amountCents: 950000,
    status: 'SETTLED',
  });

  it('accepts valid HMAC signature within 5-minute window', () => {
    const now = 1_700_000_000_000;
    const sig = signWebhookPayload(payload, now - 10_000, SECRET);
    expect(verifyWebhookSignature(payload, sig, now - 10_000, SECRET, now)).toBe(true);
  });

  it('rejects forged HMAC signature', () => {
    const now = 1_700_000_000_000;
    expect(verifyWebhookSignature(payload, 'deadbeef1234', now, SECRET, now)).toBe(false);
  });

  it('rejects expired replay attack (> 5 minutes old)', () => {
    const now = 1_700_000_000_000;
    const expiredTs = now - 360_000;
    const sig = signWebhookPayload(payload, expiredTs, SECRET);
    expect(verifyWebhookSignature(payload, sig, expiredTs, SECRET, now)).toBe(false);
  });

  it('rejects future-dated timestamp (> 5 minutes ahead)', () => {
    const now = 1_700_000_000_000;
    const futureTs = now + 360_000;
    const sig = signWebhookPayload(payload, futureTs, SECRET);
    expect(verifyWebhookSignature(payload, sig, futureTs, SECRET, now)).toBe(false);
  });

  it('rejects malformed non-hex signature safely', () => {
    const now = 1_700_000_000_000;
    expect(verifyWebhookSignature(payload, 'not-hex!!', now, SECRET, now)).toBe(false);
  });
});

describe('Folio Balance & Payment Status', () => {
  it('computes balance and derives UNPAID / PARTIAL / PAID', () => {
    const bal1 = computeFolioBalance(1_000_000, 150_000, 0);
    expect(bal1).toBe(1_150_000);
    expect(derivePaymentStatus(bal1, 0)).toBe('UNPAID');

    const bal2 = computeFolioBalance(1_000_000, 150_000, 500_000);
    expect(bal2).toBe(650_000);
    expect(derivePaymentStatus(bal2, 500_000)).toBe('PARTIAL');

    const bal3 = computeFolioBalance(1_000_000, 150_000, 1_150_000);
    expect(bal3).toBe(0);
    expect(derivePaymentStatus(bal3, 1_150_000)).toBe('PAID');
  });
});
