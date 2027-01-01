# 08 — Email Deliverability Setup Guide

**Phase:** 11 of 16  
**Status:** Documentation & webhook plumbing ready; **DNS & sender domain verification pending authorized business-domain access**.

## 1. Required DNS Records (Exact Provider-Specific Setup)

Choose **either** Resend or Brevo, add your verified sending subdomain (recommended: `mail.your-domain.com` so transactional mail reputation stays isolated from root domain), and configure only the DNS records emitted by that provider:

1. **SPF (TXT record):** Authorize the provider's sending hosts on your return-path / sending subdomain (do **not** add a second `v=spf1` record on the same hostname—merge mechanisms if one already exists).
2. **DKIM (CNAME or TXT records):** Publish the provider's public DKIM selector keys verbatim so messages carry cryptographic domain signatures.
3. **DMARC (TXT at `_dmarc.your-domain.com`):** Start with monitoring (`v=DMARC1; p=none; rua=mailto:dmarc@your-domain.com; adkim=r; aspf=r`), review aggregate reports, then advance gradually to `p=quarantine` / `p=reject` once all legitimate senders align.
4. **Return-Path / Bounce subdomain:** Follow provider verification instructions (e.g., Resend `send.your-domain.com` MX/TXT or Brevo tracking/return-path CNAME).

## 2. Application-Side Deliverability Protections Already Implemented

- **Bounce & complaint suppression:** Verified `email.bounced` / `email.complained` (Resend) and `hard_bounce` / `soft_bounce` / `spam` (Brevo) webhooks set `customers.email_suppressed_reason` automatically, blocking future sends (`status = 'suppressed'`).
- **Transactional vs. marketing separation:** Travel enquiries never auto-enroll users into marketing email; `POST /api/newsletter/unsubscribe` and customer `unsubscribed_email_at` remain enforced.
- **No false inbox guarantees:** Inbox placement depends on domain reputation, sender alignment, engagement, and recipient filtering. Never modify unrelated DNS records or send unsolicited bulk email.
