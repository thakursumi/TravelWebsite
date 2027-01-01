import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hasPermission } from '../auth/rbac';
import { normalizeLeadStatus } from '../database/crmSchema';
import { verifyMetaSignature, verifySvixSignature } from '../routes/webhooks';
import { EMAIL_TEMPLATE_CATALOG, escapeHtml, renderEmailTemplate } from './emailTemplates';
import { normalizeE164 } from './providers';

describe('Phase 11 CRM utilities & security', () => {
  it('escapes untrusted HTML inside email templates and renders all 9 templates', () => {
    expect(escapeHtml('<script>alert("x")</script>&\'')).toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;');
    for (const meta of EMAIL_TEMPLATE_CATALOG) {
      const rendered = renderEmailTemplate(meta.key, {
        ...meta.sampleVars,
        firstName: '<img src=x onerror=alert(1)>',
        notes: '<script>evil()</script>',
      });
      expect(rendered.subject.length).toBeGreaterThan(3);
      expect(rendered.html).not.toContain('<script>');
      expect(rendered.html).not.toContain('<img src=x');
      expect(rendered.text.length).toBeGreaterThan(10);
    }
  });

  it('normalizes legacy lead statuses safely and rejects unknown ones', () => {
    expect(normalizeLeadStatus('reviewing')).toBe('contact_pending');
    expect(normalizeLeadStatus('quoted')).toBe('quotation_sent');
    expect(normalizeLeadStatus('won')).toBe('converted');
    expect(normalizeLeadStatus('negotiation')).toBe('negotiation');
    expect(normalizeLeadStatus('bogus_stage')).toBeNull();
  });

  it('validates E.164 phone numbers accurately', () => {
    expect(normalizeE164('+91 98200 12345')).toBe('+919820012345');
    expect(normalizeE164('919820012345')).toBe('+919820012345');
    expect(normalizeE164('123')).toBeNull();
  });

  it('verifies Meta WhatsApp HMAC-SHA256 webhook signatures strictly', () => {
    const raw = Buffer.from('{"entry":[{"changes":[]}]}');
    const secret = 'test_meta_app_secret';
    const good = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
    expect(verifyMetaSignature(raw, good, secret)).toBe(true);
    expect(verifyMetaSignature(Buffer.from('{"tampered":true}'), good, secret)).toBe(false);
    expect(verifyMetaSignature(raw, 'invalid', secret)).toBe(false);
    expect(verifyMetaSignature(raw, good, '')).toBe(false);
  });

  it('verifies Svix/Resend webhook signatures and enforces timestamp replay window', () => {
    const raw = Buffer.from('{"type":"email.delivered"}');
    const rawSecret = Buffer.from('super_secret_bytes_12345').toString('base64');
    const secret = `whsec_${rawSecret}`;
    const svixId = 'msg_123';
    const freshTs = String(Math.floor(Date.now() / 1000));
    const oldTs = String(Math.floor(Date.now() / 1000) - 900);
    const sigFor = (ts: string) =>
      `v1,${createHmac('sha256', Buffer.from(rawSecret, 'base64')).update(`${svixId}.${ts}.${raw.toString('utf8')}`).digest('base64')}`;

    expect(verifySvixSignature(raw, svixId, freshTs, sigFor(freshTs), secret)).toBe(true);
    expect(verifySvixSignature(raw, svixId, oldTs, sigFor(oldTs), secret)).toBe(false);
    expect(verifySvixSignature(raw, svixId, freshTs, 'v1,bad_sig', secret)).toBe(false);
  });

  it('enforces granular Phase 11 CRM RBAC permissions', () => {
    expect(hasPermission('travel_consultant', 'tasks:write')).toBe(true);
    expect(hasPermission('travel_consultant', 'messages:send')).toBe(true);
    expect(hasPermission('travel_consultant', 'automations:manage')).toBe(false);
    expect(hasPermission('support_staff', 'messages:read')).toBe(true);
    expect(hasPermission('support_staff', 'messages:send')).toBe(false);
    expect(hasPermission('content_manager', 'analytics:read')).toBe(false);
    expect(hasPermission('analyst', 'analytics:read')).toBe(true);
    expect(hasPermission('admin', 'integrations:manage')).toBe(true);
    expect(hasPermission('admin', 'staff:manage')).toBe(false);
    expect(hasPermission('super_admin', 'staff:manage')).toBe(true);
  });
});
