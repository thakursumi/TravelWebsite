import { createHmac, timingSafeEqual } from 'node:crypto';
import { isDemoContext } from '../demo/demoContext';

export interface RazorpayConfig {
  configured: boolean;
  dryRun: boolean;
  mode: 'dry_run' | 'demo_simulated' | 'test' | 'live' | 'unconfigured';
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export function getRazorpayConfig(): RazorpayConfig {
  if (isDemoContext()) {
    return {
      configured: true,
      dryRun: true,
      mode: 'demo_simulated',
      keyId: 'rzp_demo_simulated_public',
      keySecret: '',
      webhookSecret: '',
    };
  }
  const dryRun = process.env.TEST_DRY_RUN === 'true';
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

  if (dryRun) {
    return {
      configured: true,
      dryRun: true,
      mode: 'dry_run',
      keyId: 'rzp_dryrun_public',
      keySecret: '',
      webhookSecret,
    };
  }
  const configured = Boolean(keyId && keySecret);
  const mode = !configured ? 'unconfigured' : keyId.startsWith('rzp_live_') ? 'live' : 'test';
  return { configured, dryRun: false, mode, keyId, keySecret, webhookSecret };
}

export function getRazorpayPublicStatus() {
  const cfg = getRazorpayConfig();
  return {
    provider: 'razorpay',
    status: cfg.configured ? 'connected' : (process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_SECRET) ? 'configuration_incomplete' : 'not_configured',
    mode: cfg.mode,
    keyIdConfigured: Boolean(process.env.RAZORPAY_KEY_ID),
    webhookConfigured: Boolean(cfg.webhookSecret),
    requiredEnv: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
    note: cfg.configured
      ? cfg.dryRun
        ? 'Authorized QA dry-run mode (no real money charged).'
        : `Razorpay ${cfg.mode} credentials detected.`
      : 'Add authorized Razorpay Test Mode keys before enabling online checkout. Never activate live collection before verification.',
  };
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

/** Official Razorpay checkout signature: HMAC-SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  if (!params.secret || !params.orderId || !params.paymentId || !params.signature) return false;
  const expected = createHmac('sha256', params.secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return safeEqual(params.signature.trim(), expected);
}

/** Official Razorpay webhook signature: HMAC-SHA256(rawBody, webhook_secret) */
export function verifyRazorpayWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined, secret: string): boolean {
  if (!secret || !signatureHeader) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(signatureHeader.trim(), expected);
}

function basicAuthHeader(keyId: string, keySecret: string) {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
}

export async function createRazorpayOrder(params: {
  amountMinor: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; provider: 'razorpay' | 'dry_run' }> {
  const cfg = getRazorpayConfig();
  if (!cfg.configured) throw new Error('Razorpay credentials are not configured on this server.');

  if (cfg.dryRun) {
    return {
      id: `order_${cfg.mode === 'demo_simulated' ? 'demo' : 'dry'}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      amount: params.amountMinor,
      currency: params.currency,
      provider: cfg.mode === 'demo_simulated' ? 'dry_run' : 'dry_run',
    };
  }

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(cfg.keyId, cfg.keySecret),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountMinor,
      currency: params.currency,
      receipt: params.receipt.slice(0, 40),
      notes: params.notes || {},
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
  if (!res.ok || !json.id) {
    throw new Error(json.error?.description || `Razorpay order creation failed (HTTP ${res.status})`);
  }
  return { id: json.id, amount: Number(json.amount ?? params.amountMinor), currency: json.currency || params.currency, provider: 'razorpay' };
}

export async function fetchRazorpayPayment(paymentId: string): Promise<{ id: string; order_id?: string; status: string; amount: number; currency: string; method?: string }> {
  const cfg = getRazorpayConfig();
  if (!cfg.configured || cfg.dryRun) throw new Error('Cannot fetch live payment in unconfigured/dry-run mode.');
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: basicAuthHeader(cfg.keyId, cfg.keySecret) },
  });
  const json = (await res.json().catch(() => ({}))) as {
    id?: string; order_id?: string; status?: string; amount?: number; currency?: string; method?: string; error?: { description?: string };
  };
  if (!res.ok || !json.id) throw new Error(json.error?.description || `Razorpay fetch failed (HTTP ${res.status})`);
  return {
    id: json.id,
    order_id: json.order_id,
    status: json.status || 'unknown',
    amount: Number(json.amount ?? 0),
    currency: json.currency || 'INR',
    method: json.method,
  };
}

export async function createRazorpayRefund(params: {
  paymentId: string;
  amountMinor: number;
  notes?: Record<string, string>;
}): Promise<{ id: string; status: string; amount: number }> {
  const cfg = getRazorpayConfig();
  if (!cfg.configured) throw new Error('Razorpay credentials are not configured.');
  if (cfg.dryRun) {
    return {
      id: `rfnd_${cfg.mode === 'demo_simulated' ? 'demo' : 'dry'}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      status: 'processed',
      amount: params.amountMinor,
    };
  }
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}/refund`, {
    method: 'POST',
    headers: { Authorization: basicAuthHeader(cfg.keyId, cfg.keySecret), 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: params.amountMinor, notes: params.notes || {} }),
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; status?: string; amount?: number; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(json.error?.description || `Razorpay refund failed (HTTP ${res.status})`);
  return { id: json.id, status: json.status || 'pending', amount: Number(json.amount ?? params.amountMinor) };
}
