# 22 — Production Environment Checklist

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

- [ ] `NODE_ENV=production`
- [ ] `TEST_DRY_RUN=false` *(CRITICAL — never deploy with `true`!)*
- [ ] `AUTO_SEED=false` *(after initial one-time seed)*
- [ ] `DISABLE_JOB_RUNNER=false`
- [ ] `TRUST_PROXY=1`
- [ ] `DB_PATH=/data/aurelia.sqlite` mounted on persistent disk *(or migrated to encrypted managed PostgreSQL)*
- [ ] `CORS_ORIGIN` set strictly to exact HTTPS frontend domain(s)
- [ ] `COOKIE_SAMESITE=lax` *(if using same-origin `/api` proxy)* or `none` *(only HTTPS cross-site split)*
- [ ] `SITE_URL` set to canonical production HTTPS domain
- [ ] `VITE_API_BASE` set accurately *(empty `""` for same-origin proxy)*
- [ ] Initial `super_admin` created via `npm run admin:create`; unset `ADMIN_PASSWORD` afterwards
- [ ] Razorpay Test Mode verified → `rzp_live_` enabled only post-KYB & counsel sign-off
- [ ] Resend/Brevo + `SPF`/`DKIM`/`DMARC` verified + webhook registered
- [ ] Meta WhatsApp Business verification + templates + webhook verified
- [ ] Automated encrypted daily DB backups enabled & test-restored in isolation
- [ ] Custom domain HTTPS + HSTS + CSP + `X-Robots-Tag: noindex, nofollow` verified on live URLs
- [ ] Legal Privacy Policy, Terms & Conditions, Cancellation/Refund Policy published
- [ ] `git rm -r --cached node_modules dist` cleanup & `npm audit` remediation PR scheduled
