import { db } from '../database/db';
import { isDemoContext } from '../demo/demoContext';
import { renderEmailTemplate, type EmailTemplateKey } from './emailTemplates';

export type ProviderStatusState =
  | 'not_configured'
  | 'configuration_incomplete'
  | 'connected'
  | 'disabled';

export interface SendOutcome {
  ok: boolean;
  provider: string;
  providerMessageId: string | null;
  status: 'sent' | 'suppressed' | 'skipped_unconfigured' | 'failed';
  errorMessage: string;
}

export function normalizeE164(phone: string): string | null {
  const digits = phone.replaceAll(/[^\d+]/g, '');
  const normalized = digits.startsWith('+') ? digits : `+${digits}`;
  return /^\+[1-9]\d{6,14}$/.test(normalized) ? normalized : null;
}

export function getEmailProviderConfig() {
  if (isDemoContext()) {
    return { provider: 'demo_simulated' as const, configured: true, from: 'demo@example.com', replyTo: '', key: '' };
  }
  const provider = (process.env.EMAIL_PROVIDER || '').trim().toLowerCase();
  const from = (process.env.EMAIL_FROM || '').trim();
  const replyTo = (process.env.EMAIL_REPLY_TO || '').trim();
  const dryRun = process.env.TEST_DRY_RUN === 'true';
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();

  if (dryRun) {
    return { provider: 'dry_run' as const, configured: true, from: from || 'dry-run@aurelia.test', replyTo, key: '' };
  }
  if (provider === 'resend' && resendKey && from) {
    return { provider: 'resend' as const, configured: true, from, replyTo, key: resendKey };
  }
  if (provider === 'brevo' && brevoKey && from) {
    return { provider: 'brevo' as const, configured: true, from, replyTo, key: brevoKey };
  }
  return {
    provider: (provider === 'resend' || provider === 'brevo' ? provider : 'none') as 'resend' | 'brevo' | 'none',
    configured: false,
    from,
    replyTo,
    key: '',
  };
}

export function getWhatsAppConfig() {
  if (isDemoContext()) {
    return {
      configured: true,
      dryRun: true,
      phoneNumberId: 'demo-simulated',
      businessAccountId: 'demo-simulated',
      accessToken: '',
      appSecret: '',
      verifyToken: '',
      apiVersion: 'v21.0',
    };
  }
  const dryRun = process.env.TEST_DRY_RUN === 'true';
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const businessAccountId = (process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '').trim();
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const appSecret = (process.env.WHATSAPP_APP_SECRET || '').trim();
  const verifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();

  if (dryRun) {
    return {
      configured: true,
      dryRun: true,
      phoneNumberId: 'dry-run',
      businessAccountId: 'dry-run',
      accessToken: '',
      appSecret,
      verifyToken,
      apiVersion,
    };
  }
  return {
    configured: Boolean(phoneNumberId && accessToken),
    dryRun: false,
    phoneNumberId,
    businessAccountId,
    accessToken,
    appSecret,
    verifyToken,
    apiVersion,
  };
}

export function getIntegrationsStatus() {
  const emailCfg = getEmailProviderConfig();
  const waCfg = getWhatsAppConfig();
  const hasEmailEnv = Boolean(process.env.EMAIL_PROVIDER || process.env.RESEND_API_KEY || process.env.BREVO_API_KEY);
  const hasWaEnv = Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.WHATSAPP_ACCESS_TOKEN);

  const emailState: ProviderStatusState = emailCfg.configured
    ? 'connected'
    : hasEmailEnv
      ? 'configuration_incomplete'
      : 'not_configured';

  const waState: ProviderStatusState = waCfg.configured
    ? 'connected'
    : hasWaEnv
      ? 'configuration_incomplete'
      : 'not_configured';

  const resendWebhookSet = Boolean((process.env.RESEND_WEBHOOK_SECRET || '').trim());
  const brevoWebhookSet = Boolean((process.env.BREVO_WEBHOOK_SECRET || '').trim());
  const waWebhookSet = Boolean(waCfg.appSecret && waCfg.verifyToken);

  const pendingJobs = (db.prepare("SELECT COUNT(*) AS c FROM background_jobs WHERE status = 'pending'").get() as { c: number }).c;
  const failedJobs = (db.prepare("SELECT COUNT(*) AS c FROM background_jobs WHERE status = 'failed'").get() as { c: number }).c;

  return {
    email: {
      provider: emailCfg.provider,
      status: emailState,
      dryRun: emailCfg.provider === 'dry_run',
      senderConfigured: Boolean(emailCfg.from),
      senderDomain: emailCfg.from.includes('@') ? emailCfg.from.split('@')[1] : null,
      webhookConfigured: emailCfg.provider === 'resend' ? resendWebhookSet : emailCfg.provider === 'brevo' ? brevoWebhookSet : false,
      requiredEnv: ['EMAIL_PROVIDER', 'RESEND_API_KEY (or BREVO_API_KEY)', 'EMAIL_FROM'],
    },
    whatsapp: {
      provider: waCfg.dryRun ? 'dry_run' : 'meta_cloud_api',
      status: waState,
      dryRun: waCfg.dryRun,
      apiVersion: waCfg.apiVersion,
      phoneNumberIdConfigured: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID),
      businessAccountIdConfigured: Boolean(process.env.WHATSAPP_BUSINESS_ACCOUNT_ID),
      webhookConfigured: waWebhookSet,
      note: waCfg.configured
        ? 'Official Meta WhatsApp Cloud API configured.'
        : 'Meta Business verification, phone number ID, and access token are required. No unofficial WhatsApp Web automation is used.',
      requiredEnv: [
        'WHATSAPP_PHONE_NUMBER_ID',
        'WHATSAPP_BUSINESS_ACCOUNT_ID',
        'WHATSAPP_ACCESS_TOKEN',
        'WHATSAPP_APP_SECRET',
        'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
      ],
    },
    jobProcessor: {
      status: failedJobs > 0 ? 'degraded' : 'connected',
      mode: 'sqlite_persistent_queue',
      pendingJobs,
      failedJobs,
      timezone: (() => {
        const row = db.prepare("SELECT value_json FROM business_settings WHERE key = 'business_timezone'").get() as { value_json: string } | undefined;
        try { return row ? JSON.parse(row.value_json) : 'Asia/Kolkata'; } catch { return 'Asia/Kolkata'; }
      })(),
    },
  };
}

export async function dispatchEmail(params: {
  to: string;
  templateKey: EmailTemplateKey;
  vars: Record<string, string | undefined>;
  purpose: 'transactional' | 'marketing';
  customerId?: number | null;
  enquiryRef?: string | null;
  sentByUserId?: number | null;
  idempotencyKey?: string;
}): Promise<SendOutcome & { messageId: number | null; subject: string }> {
  const rendered = renderEmailTemplate(params.templateKey, params.vars);
  const existing = params.idempotencyKey
    ? (db.prepare('SELECT id, status, provider, provider_message_id FROM messages WHERE idempotency_key = ?').get(params.idempotencyKey) as
        | { id: number; status: string; provider: string; provider_message_id: string | null }
        | undefined)
    : undefined;
  if (existing) {
    return {
      ok: existing.status === 'sent' || existing.status === 'delivered',
      provider: existing.provider,
      providerMessageId: existing.provider_message_id,
      status: existing.status === 'suppressed' ? 'suppressed' : existing.status === 'skipped_unconfigured' ? 'skipped_unconfigured' : existing.status === 'failed' ? 'failed' : 'sent',
      errorMessage: '',
      messageId: existing.id,
      subject: rendered.subject,
    };
  }

  // Enforce consent & suppression before calling provider
  if (params.customerId) {
    const cust = db
      .prepare('SELECT marketing_email_opt_in, unsubscribed_email_at, email_suppressed_reason FROM customers WHERE id = ?')
      .get(params.customerId) as { marketing_email_opt_in: number; unsubscribed_email_at: string | null; email_suppressed_reason: string } | undefined;
    if (cust?.email_suppressed_reason) {
      const id = recordMessageRow(params, rendered.subject, rendered.text.slice(0, 400), 'none', null, 'suppressed', `Suppressed: ${cust.email_suppressed_reason}`);
      return { ok: false, provider: 'none', providerMessageId: null, status: 'suppressed', errorMessage: `Suppressed: ${cust.email_suppressed_reason}`, messageId: id, subject: rendered.subject };
    }
    if (params.purpose === 'marketing' && (!cust || !cust.marketing_email_opt_in || cust.unsubscribed_email_at)) {
      const id = recordMessageRow(params, rendered.subject, rendered.text.slice(0, 400), 'none', null, 'suppressed', 'Marketing email opt-in missing or unsubscribed.');
      return { ok: false, provider: 'none', providerMessageId: null, status: 'suppressed', errorMessage: 'Marketing email opt-in missing.', messageId: id, subject: rendered.subject };
    }
  }

  const cfg = getEmailProviderConfig();
  if (!cfg.configured) {
    const msg = 'Email provider not configured. Set EMAIL_PROVIDER, API key, and EMAIL_FROM.';
    const id = recordMessageRow(params, rendered.subject, rendered.text.slice(0, 400), cfg.provider, null, 'skipped_unconfigured', msg);
    return { ok: false, provider: cfg.provider, providerMessageId: null, status: 'skipped_unconfigured', errorMessage: msg, messageId: id, subject: rendered.subject };
  }

  if (cfg.provider === 'dry_run' || cfg.provider === 'demo_simulated') {
    const isDemo = cfg.provider === 'demo_simulated';
    const fakeId = `${isDemo ? 'demo' : 'dryrun'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const id = recordMessageRow(params, rendered.subject, rendered.text.slice(0, 400), cfg.provider, fakeId, 'sent', isDemo ? 'Simulated in Demo Mode — no real email sent.' : '');
    return { ok: true, provider: cfg.provider, providerMessageId: fakeId, status: 'sent', errorMessage: isDemo ? 'Simulated in Demo Mode — no real email sent.' : '', messageId: id, subject: rendered.subject };
  }

  try {
    let providerMessageId: string | null = null;
    if (cfg.provider === 'resend') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
          ...(params.idempotencyKey ? { 'Idempotency-Key': params.idempotencyKey } : {}),
        },
        body: JSON.stringify({
          from: cfg.from,
          to: [params.to],
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) throw new Error(json.message || `Resend returned HTTP ${res.status}`);
      providerMessageId = json.id || null;
    } else if (cfg.provider === 'brevo') {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': cfg.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { email: cfg.from },
          to: [{ email: params.to }],
          subject: rendered.subject,
          htmlContent: rendered.html,
          textContent: rendered.text,
          ...(cfg.replyTo ? { replyTo: { email: cfg.replyTo } } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
      if (!res.ok) throw new Error(json.message || `Brevo returned HTTP ${res.status}`);
      providerMessageId = json.messageId || null;
    }
    const id = recordMessageRow(params, rendered.subject, rendered.text.slice(0, 400), cfg.provider, providerMessageId, 'sent', '');
    return { ok: true, provider: cfg.provider, providerMessageId, status: 'sent', errorMessage: '', messageId: id, subject: rendered.subject };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Email provider request failed';
    const id = recordMessageRow(params, rendered.subject, rendered.text.slice(0, 400), cfg.provider, null, 'failed', errorMessage);
    return { ok: false, provider: cfg.provider, providerMessageId: null, status: 'failed', errorMessage, messageId: id, subject: rendered.subject };
  }
}

export async function dispatchWhatsAppTemplate(params: {
  toPhone: string;
  templateName: string;
  languageCode?: string;
  bodyParams?: string[];
  purpose: 'transactional' | 'marketing';
  customerId?: number | null;
  enquiryRef?: string | null;
  sentByUserId?: number | null;
  idempotencyKey?: string;
}): Promise<SendOutcome & { messageId: number | null }> {
  const e164 = normalizeE164(params.toPhone);
  const preview = `Template: ${params.templateName}${params.bodyParams?.length ? ` (${params.bodyParams.join(' · ')})` : ''}`;

  if (!e164) {
    const id = recordWaRow(params, params.toPhone, preview, 'meta_cloud_api', null, 'failed', 'Invalid recipient phone number (E.164 required).');
    return { ok: false, provider: 'meta_cloud_api', providerMessageId: null, status: 'failed', errorMessage: 'Invalid recipient phone number.', messageId: id };
  }

  if (params.customerId) {
    const cust = db
      .prepare('SELECT whatsapp_opt_in, whatsapp_opt_out_at, marketing_whatsapp_opt_in FROM customers WHERE id = ?')
      .get(params.customerId) as { whatsapp_opt_in: number; whatsapp_opt_out_at: string | null; marketing_whatsapp_opt_in: number } | undefined;
    if (cust?.whatsapp_opt_out_at || !cust?.whatsapp_opt_in) {
      const id = recordWaRow(params, e164, preview, 'meta_cloud_api', null, 'suppressed', 'Customer has not opted into WhatsApp or has opted out.');
      return { ok: false, provider: 'meta_cloud_api', providerMessageId: null, status: 'suppressed', errorMessage: 'WhatsApp consent missing or opted out.', messageId: id };
    }
    if (params.purpose === 'marketing' && !cust.marketing_whatsapp_opt_in) {
      const id = recordWaRow(params, e164, preview, 'meta_cloud_api', null, 'suppressed', 'Promotional WhatsApp opt-in is required.');
      return { ok: false, provider: 'meta_cloud_api', providerMessageId: null, status: 'suppressed', errorMessage: 'Marketing WhatsApp consent missing.', messageId: id };
    }
  }

  const cfg = getWhatsAppConfig();
  if (!cfg.configured) {
    const msg = 'Meta WhatsApp Cloud API credentials are not configured.';
    const id = recordWaRow(params, e164, preview, 'meta_cloud_api', null, 'skipped_unconfigured', msg);
    return { ok: false, provider: 'meta_cloud_api', providerMessageId: null, status: 'skipped_unconfigured', errorMessage: msg, messageId: id };
  }

  if (cfg.dryRun) {
    const isDemo = isDemoContext();
    const prov = isDemo ? 'demo_simulated' : 'dry_run';
    const wamid = `wamid.${isDemo ? 'demo' : 'dryrun'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const id = recordWaRow(params, e164, preview, prov, wamid, 'sent', isDemo ? 'Simulated in Demo Mode — no real WhatsApp message sent.' : '');
    return { ok: true, provider: prov, providerMessageId: wamid, status: 'sent', errorMessage: isDemo ? 'Simulated in Demo Mode — no real WhatsApp message sent.' : '', messageId: id };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/${encodeURIComponent(cfg.apiVersion)}/${encodeURIComponent(cfg.phoneNumberId)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: e164.replace(/^\+/, ''),
        type: 'template',
        template: {
          name: params.templateName,
          language: { code: params.languageCode || 'en_US' },
          ...(params.bodyParams?.length
            ? {
                components: [
                  {
                    type: 'body',
                    parameters: params.bodyParams.map((text) => ({ type: 'text', text })),
                  },
                ],
              }
            : {}),
        },
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { messages?: { id?: string }[]; error?: { message?: string } };
    if (!res.ok) throw new Error(json.error?.message || `Meta Graph API returned HTTP ${res.status}`);
    const providerMessageId = json.messages?.[0]?.id || null;
    const id = recordWaRow(params, e164, preview, 'meta_cloud_api', providerMessageId, 'sent', '');
    return { ok: true, provider: 'meta_cloud_api', providerMessageId, status: 'sent', errorMessage: '', messageId: id };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'WhatsApp API request failed';
    const id = recordWaRow(params, e164, preview, 'meta_cloud_api', null, 'failed', errorMessage);
    return { ok: false, provider: 'meta_cloud_api', providerMessageId: null, status: 'failed', errorMessage, messageId: id };
  }
}

function recordMessageRow(
  params: { to: string; templateKey: string; purpose: string; customerId?: number | null; enquiryRef?: string | null; sentByUserId?: number | null; idempotencyKey?: string },
  subject: string,
  bodyPreview: string,
  provider: string,
  providerMessageId: string | null,
  status: string,
  errorMessage: string,
): number {
  const r = db
    .prepare(
      `INSERT INTO messages (enquiry_ref, customer_id, channel, direction, purpose, template_key, recipient, subject, body_preview, provider, provider_message_id, status, error_message, idempotency_key, sent_by_user_id)
       VALUES (?, ?, 'email', 'outbound', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.enquiryRef || null,
      params.customerId || null,
      params.purpose,
      params.templateKey,
      params.to,
      subject,
      bodyPreview,
      provider,
      providerMessageId,
      status,
      errorMessage,
      params.idempotencyKey || null,
      params.sentByUserId || null,
    );
  return Number(r.lastInsertRowid);
}

function recordWaRow(
  params: { templateName: string; purpose: string; customerId?: number | null; enquiryRef?: string | null; sentByUserId?: number | null; idempotencyKey?: string },
  recipient: string,
  bodyPreview: string,
  provider: string,
  providerMessageId: string | null,
  status: string,
  errorMessage: string,
): number {
  const r = db
    .prepare(
      `INSERT INTO messages (enquiry_ref, customer_id, channel, direction, purpose, template_key, recipient, subject, body_preview, provider, provider_message_id, status, error_message, idempotency_key, sent_by_user_id)
       VALUES (?, ?, 'whatsapp', 'outbound', ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.enquiryRef || null,
      params.customerId || null,
      params.purpose,
      params.templateName,
      recipient,
      bodyPreview.slice(0, 400),
      provider,
      providerMessageId,
      status,
      errorMessage,
      params.idempotencyKey || null,
      params.sentByUserId || null,
    );
  return Number(r.lastInsertRowid);
}
