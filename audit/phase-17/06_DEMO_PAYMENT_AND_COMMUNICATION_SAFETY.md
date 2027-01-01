# 06 — Demo Payment & Communication Safety Report

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

---

## 1. Hard-Gated Sentinel Isolation Test

During Phase 17 QA ([phase-17-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/results/phase-17-qa.json)), the isolated server was intentionally booted with **`TEST_DRY_RUN=false`** AND **fake sentinel credentials** in `process.env`:
- `RAZORPAY_KEY_ID=rzp_test_SENTINEL_DO_NOT_USE`
- `RAZORPAY_KEY_SECRET=sentinel_secret_do_not_use`
- `EMAIL_PROVIDER=resend` + `RESEND_API_KEY=re_sentinel_do_not_use`
- `WHATSAPP_PHONE_NUMBER_ID=sentinel_phone_id` + `WHATSAPP_ACCESS_TOKEN=sentinel_wa_token`

### Verified Safety Guarantees (All Passed!)
| Action Inside Demo Session | External Network Call? | Actual Result |
| --- | :---: | --- |
| `getRazorpayConfig()` inside `demoStorage` | **No** | Returns `mode: 'demo_simulated'`, `keySecret: ''`, `webhookSecret: ''` |
| Simulate quotation acceptance (`/simulate-accept`) | **No** | Creates booking `BK-DEMO-8DC706` strictly inside `sessionDb` |
| Simulate payment **failure** (`/simulate-payment {outcome:'failure'}`) | **No** | Records `status: 'failed'`, `provider: 'demo_simulated'`, `is_verified: 0` |
| Simulate payment **success** (`/simulate-payment {outcome:'success'}`) | **No** | Records `status: 'captured'`, `provider: 'demo_simulated'`, **`is_verified: 0`**, receipt PDF `%PDF-1.4` |
| Demo email dispatch (`/api/demo/admin/messages/email`) | **No** | Returns `provider: 'demo_simulated'` (`"Simulated in Demo Mode — no real email sent."`) |
| Demo WhatsApp dispatch (`/api/demo/admin/messages/whatsapp`) | **No** | Suppressed by missing consent **or** `provider: 'demo_simulated'` (zero Graph API call) |

---

## 2. Production Impossibility Guarantee

- Demo code (`isDemoContext() === true`) short-circuits `getEmailProviderConfig()`, `getWhatsAppConfig()`, and `getRazorpayConfig()` **before** reading `process.env`.
- Demo users can **never** charge cards, create real Razorpay orders, initiate genuine refunds, send emails/WhatsApp messages, consume paid credits, or alter external accounts.
