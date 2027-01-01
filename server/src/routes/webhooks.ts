import { createHmac, timingSafeEqual } from 'node:crypto';
import { Router, type Request } from 'express';
import { db } from '../database/db';
import { createNotification, logLeadActivity, notifyActiveAdmins } from '../services/crmWorkflow';
import { verifyRazorpayWebhookSignature } from '../services/razorpay';
import { creditVerifiedPaymentTx } from './portal';
import { applyRefundBalances } from './revenue';

const router = Router();

const STATUS_RANK: Record<string, number> = {
  queued: 1,
  sent: 2,
  delivered: 3,
  read: 4,
  failed: 3,
  bounced: 4,
  complained: 5,
};

function safeEqualHexOrStr(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  return timingSafeEqual(ab, bb);
}

export function verifyMetaSignature(rawBody: Buffer, signatureHeader: string | undefined, appSecret: string): boolean {
  if (!appSecret || !signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
  const expected = `sha256=${createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
  return safeEqualHexOrStr(signatureHeader.trim(), expected);
}

export function verifySvixSignature(
  rawBody: Buffer,
  svixId: string | undefined,
  svixTs: string | undefined,
  svixSig: string | undefined,
  secret: string,
): boolean {
  if (!secret || !svixId || !svixTs || !svixSig) return false;
  const ts = Number.parseInt(svixTs, 10);
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > 300) return false;
  const keyBytes = secret.startsWith('whsec_') ? Buffer.from(secret.slice(6), 'base64') : Buffer.from(secret);
  const signedPayload = `${svixId}.${svixTs}.${rawBody.toString('utf8')}`;
  const expected = createHmac('sha256', keyBytes).update(signedPayload).digest('base64');
  const candidates = svixSig.split(' ').map((s) => s.replace(/^v1,/, '').trim());
  return candidates.some((sig) => safeEqualHexOrStr(sig, expected));
}

function getRawBody(req: Request): Buffer {
  const raw = (req as Request & { rawBody?: Buffer }).rawBody;
  return raw instanceof Buffer ? raw : Buffer.from(JSON.stringify(req.body || {}));
}

function recordWebhookEvent(provider: string, externalEventId: string, eventType: string, signatureValid: boolean, summary: Record<string, unknown>): boolean {
  try {
    db.prepare(
      'INSERT INTO webhook_events (provider, external_event_id, event_type, signature_valid, processed_at, payload_summary_json) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(provider, externalEventId, eventType, signatureValid ? 1 : 0, new Date().toISOString(), JSON.stringify(summary));
    return true; // newly inserted
  } catch (err) {
    if (err instanceof Error && err.message.includes('UNIQUE')) return false; // duplicate replay ignored
    throw err;
  }
}

function updateMessageStatusMonotonic(providerMessageId: string, nextStatus: string, errorMessage = '') {
  const row = db
    .prepare('SELECT id, enquiry_ref, customer_id, status FROM messages WHERE provider_message_id = ? LIMIT 1')
    .get(providerMessageId) as { id: number; enquiry_ref: string | null; customer_id: number | null; status: string } | undefined;
  if (!row) return false;

  const curRank = STATUS_RANK[row.status] ?? 0;
  const nextRank = STATUS_RANK[nextStatus] ?? 0;
  if (nextRank < curRank && row.status !== 'failed') return true; // ignore out-of-order downgrade

  db.prepare('UPDATE messages SET status = ?, error_message = COALESCE(NULLIF(?, \'\'), error_message), updated_at = ? WHERE id = ?').run(
    nextStatus,
    errorMessage,
    new Date().toISOString(),
    row.id,
  );
  if (nextStatus === 'bounced' || nextStatus === 'complained') {
    if (row.customer_id) {
      db.prepare('UPDATE customers SET email_suppressed_reason = ?, updated_at = ? WHERE id = ?').run(nextStatus, new Date().toISOString(), row.customer_id);
    }
  }
  logLeadActivity({
    enquiryRef: row.enquiry_ref,
    customerId: row.customer_id,
    eventType: `message_${nextStatus}`,
    actorType: 'webhook',
    summary: `Provider confirmed status: ${nextStatus}.`,
    metadata: { providerMessageId },
  });
  return true;
}

// ---- META WHATSAPP CLOUD API WEBHOOK ----
router.get('/meta-whatsapp', (req, res) => {
  const mode = String(req.query['hub.mode'] || '');
  const token = String(req.query['hub.verify_token'] || '');
  const challenge = String(req.query['hub.challenge'] || '');
  const expected = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();
  if (!expected) return res.status(503).send('Webhook verify token not configured.');
  if (mode === 'subscribe' && safeEqualHexOrStr(token, expected)) {
    return res.status(200).send(challenge);
  }
  return res.status(403).send('Forbidden');
});

router.post('/meta-whatsapp', (req, res) => {
  const secret = (process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!secret) return res.status(503).json({ error: 'WHATSAPP_APP_SECRET is not configured.' });

  const rawBody = getRawBody(req);
  if (!verifyMetaSignature(rawBody, req.get('x-hub-signature-256'), secret)) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const body = (req.body || {}) as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          statuses?: Array<{ id?: string; status?: string; errors?: Array<{ title?: string }> }>;
          messages?: Array<{ id?: string; from?: string; type?: string; text?: { body?: string } }>;
        };
      }>;
    }>;
  };

  let processed = 0;
  let duplicates = 0;

  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      const value = change.value || {};
      for (const st of value.statuses || []) {
        if (!st.id || !st.status) continue;
        const extId = `wa-status:${st.id}:${st.status}`;
        if (!recordWebhookEvent('meta_whatsapp', extId, `status.${st.status}`, true, { id: st.id, status: st.status })) {
          duplicates++;
          continue;
        }
        updateMessageStatusMonotonic(st.id, st.status, st.errors?.[0]?.title || '');
        processed++;
      }

      for (const msg of value.messages || []) {
        if (!msg.id || !msg.from) continue;
        const extId = `wa-msg:${msg.id}`;
        if (!recordWebhookEvent('meta_whatsapp', extId, 'message.inbound', true, { id: msg.id, type: msg.type || 'text' })) {
          duplicates++;
          continue;
        }

        const textBody = (msg.text?.body || '').trim();
        const phoneTail = msg.from.replaceAll(/\D/g, '').slice(-10);
        const cust = phoneTail.length >= 7
          ? (db
              .prepare("SELECT id, full_name FROM customers WHERE replace(replace(replace(phone, ' ', ''), '+', ''), '-', '') LIKE ? LIMIT 1")
              .get(`%${phoneTail}`) as { id: number; full_name: string } | undefined)
          : undefined;
        const lead = cust
          ? (db
              .prepare('SELECT reference_number, assigned_to_user_id FROM enquiries WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1')
              .get(cust.id) as { reference_number: string; assigned_to_user_id: number | null } | undefined)
          : undefined;

        db.prepare(
          `INSERT OR IGNORE INTO messages (enquiry_ref, customer_id, channel, direction, purpose, recipient, body_preview, provider, provider_message_id, status, idempotency_key, is_unread)
           VALUES (?, ?, 'whatsapp', 'inbound', 'transactional', ?, ?, 'meta_cloud_api', ?, 'delivered', ?, 1)`,
        ).run(lead?.reference_number || null, cust?.id || null, `+${msg.from}`, textBody.slice(0, 400), msg.id, extId);

        // Enforce immediate WhatsApp opt-out on STOP / UNSUBSCRIBE keywords
        if (/^(stop|unsubscribe|opt\s*out)$/i.test(textBody) && cust) {
          db.prepare('UPDATE customers SET whatsapp_opt_in = 0, marketing_whatsapp_opt_in = 0, whatsapp_opt_out_at = ?, updated_at = ? WHERE id = ?').run(
            new Date().toISOString(),
            new Date().toISOString(),
            cust.id,
          );
          logLeadActivity({
            enquiryRef: lead?.reference_number,
            customerId: cust.id,
            eventType: 'whatsapp_opt_out',
            actorType: 'customer',
            summary: 'Customer opted out of WhatsApp messages via STOP keyword.',
          });
        } else {
          logLeadActivity({
            enquiryRef: lead?.reference_number,
            customerId: cust?.id,
            eventType: 'whatsapp_inbound',
            actorType: 'customer',
            summary: `Inbound WhatsApp reply received (${msg.type || 'text'}).`,
          });
          if (lead?.assigned_to_user_id) {
            createNotification({
              userId: lead.assigned_to_user_id,
              eventType: 'customer_reply',
              title: `WhatsApp reply: ${lead.reference_number}`,
              body: textBody.slice(0, 120),
              entityType: 'enquiry',
              entityId: lead.reference_number,
            });
          } else {
            notifyActiveAdmins({
              eventType: 'customer_reply',
              title: `Inbound WhatsApp message`,
              body: lead?.reference_number || 'Unmatched phone number',
              entityType: lead ? 'enquiry' : 'inbox',
              entityId: lead?.reference_number || '',
            });
          }
        }
        processed++;
      }
    }
  }

  return res.json({ received: true, processed, duplicates });
});

// ---- RESEND EMAIL WEBHOOK (Svix HMAC-SHA256) ----
router.post('/resend', (req, res) => {
  const secret = (process.env.RESEND_WEBHOOK_SECRET || '').trim();
  if (!secret) return res.status(503).json({ error: 'RESEND_WEBHOOK_SECRET is not configured.' });

  const svixId = req.get('svix-id');
  const svixTs = req.get('svix-timestamp');
  const svixSig = req.get('svix-signature');
  if (!verifySvixSignature(getRawBody(req), svixId, svixTs, svixSig, secret)) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const payload = (req.body || {}) as { type?: string; data?: { email_id?: string; bounce?: { message?: string } } };
  const eventType = String(payload.type || 'unknown');
  const emailId = String(payload.data?.email_id || '');
  const extId = `resend:${svixId}`;
  if (!recordWebhookEvent('resend', extId, eventType, true, { emailId, type: eventType })) {
    return res.json({ received: true, duplicate: true });
  }

  if (emailId) {
    if (eventType === 'email.delivered') updateMessageStatusMonotonic(emailId, 'delivered');
    else if (eventType === 'email.bounced') updateMessageStatusMonotonic(emailId, 'bounced', payload.data?.bounce?.message || 'Bounced');
    else if (eventType === 'email.complained') updateMessageStatusMonotonic(emailId, 'complained', 'Spam complaint');
  }
  return res.json({ received: true });
});

// ---- BREVO EMAIL WEBHOOK ----
router.post('/brevo', (req, res) => {
  const secret = (process.env.BREVO_WEBHOOK_SECRET || '').trim();
  if (!secret) return res.status(503).json({ error: 'BREVO_WEBHOOK_SECRET is not configured.' });

  const provided = (req.get('x-brevo-webhook-secret') || '').trim();
  if (!safeEqualHexOrStr(provided, secret)) {
    return res.status(401).json({ error: 'Invalid webhook secret.' });
  }

  const payload = (req.body || {}) as { event?: string; 'message-id'?: string; id?: string | number; reason?: string };
  const ev = String(payload.event || '').toLowerCase();
  const msgId = String(payload['message-id'] || '');
  const extId = `brevo:${msgId}:${ev}:${payload.id ?? ''}`;
  if (!recordWebhookEvent('brevo', extId, ev, true, { msgId, event: ev })) {
    return res.json({ received: true, duplicate: true });
  }

  if (msgId) {
    if (ev === 'delivered') updateMessageStatusMonotonic(msgId, 'delivered');
    else if (ev === 'hard_bounce' || ev === 'soft_bounce' || ev === 'bounced') updateMessageStatusMonotonic(msgId, 'bounced', payload.reason || ev);
    else if (ev === 'spam' || ev === 'complaint') updateMessageStatusMonotonic(msgId, 'complained', ev);
  }
  return res.json({ received: true });
});

// ---- RAZORPAY PAYMENT & REFUND WEBHOOK ----
router.post('/razorpay', (req, res) => {
  const secret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (!secret) return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' });
  if (!verifyRazorpayWebhookSignature(getRawBody(req), req.get('x-razorpay-signature'), secret)) {
    return res.status(401).json({ error: 'Invalid Razorpay webhook signature.' });
  }

  const eventId = req.get('x-razorpay-event-id') || '';
  const body = (req.body || {}) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; method?: string; error_description?: string } };
      refund?: { entity?: { id?: string; payment_id?: string; amount?: number } };
    };
  };
  const ev = String(body.event || 'unknown');
  const payEnt = body.payload?.payment?.entity;
  const rfdEnt = body.payload?.refund?.entity;
  const extId = eventId || `rzp:${ev}:${payEnt?.id || rfdEnt?.id || Date.now()}`;
  if (!recordWebhookEvent('razorpay', extId, ev, true, { event: ev, ref: payEnt?.id || rfdEnt?.id || '' })) {
    return res.json({ received: true, duplicate: true });
  }

  if (ev === 'payment.captured' && payEnt?.order_id && payEnt?.id && payEnt?.amount) {
    creditVerifiedPaymentTx({
      orderId: payEnt.order_id,
      paymentId: payEnt.id,
      amountMinor: Number(payEnt.amount),
      currency: String(payEnt.currency || 'INR'),
      method: payEnt.method,
    });
  } else if (ev === 'payment.failed' && payEnt?.order_id) {
    db.prepare("UPDATE payments SET status = 'failed', error_message = ?, updated_at = ? WHERE provider_order_id = ? AND status = 'created'").run(
      payEnt.error_description || 'Payment failed',
      new Date().toISOString(),
      payEnt.order_id,
    );
  } else if (ev === 'refund.processed' && rfdEnt?.id) {
    const r = db.prepare('SELECT id, payment_id, booking_id, amount_minor, status FROM refunds WHERE provider_refund_id = ?').get(rfdEnt.id) as
      | { id: number; payment_id: number; booking_id: number; amount_minor: number; status: string }
      | undefined;
    if (r && r.status !== 'processed') {
      db.prepare("UPDATE refunds SET status = 'processed', updated_at = ? WHERE id = ?").run(new Date().toISOString(), r.id);
      applyRefundBalances(r.payment_id, r.booking_id, r.amount_minor);
    }
  }
  return res.json({ received: true });
});

export default router;
