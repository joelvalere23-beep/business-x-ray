import { createHmac, timingSafeEqual } from 'node:crypto';

export async function stripeRequest(secret: string, path: string, method: 'POST' | 'DELETE', body?: URLSearchParams) {
  const response = await fetch(`https://api.stripe.com/v1${path}`, {
    method,
    headers: { authorization: `Bearer ${secret}`, ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
    body,
    signal: AbortSignal.timeout(12_000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || 'Stripe no pudo completar la operación');
  return data;
}

export function verifyStripeSignature(raw: Buffer, signature: string, secret: string, now = Date.now()) {
  const entries = signature.split(',').map((part) => part.split('='));
  const timestamp = Number(entries.find(([key]) => key === 't')?.[1]);
  if (!timestamp || Math.abs(now / 1000 - timestamp) > 300) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(raw).digest();
  return entries.filter(([key]) => key === 'v1').some(([, value]) => {
    const supplied = Buffer.from(value || '', 'hex');
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
  });
}
