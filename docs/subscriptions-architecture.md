# NEXUS subscription infrastructure — implementation plan

## Status
Planning and UI only. No live payment provider, payment credentials, subscription tables, production database changes, or automatic benefit grants are enabled. All checkout controls remain disabled.

## Proposed India pricing (prepaid duration, one-time total)
| Tier | 1 month | 3 months | 6 months | 12 months |
|---|---:|---:|---:|---:|
| Plus | ₹99 | ₹269 | ₹499 | ₹899 |
| Pro | ₹199 | ₹549 | ₹999 | ₹1,799 |

Multi-month prices are discounted prepaid terms. They should not silently auto-renew. Final tax-inclusive checkout amount and applicable terms must be shown before payment.

## Recommended stack
- Razorpay Checkout for Indian payment methods (UPI, cards and netbanking, subject to merchant account eligibility).
- Supabase Postgres for immutable payment records, current entitlements and subscription-period history.
- Supabase Edge Functions for authenticated order creation and server-side payment verification.
- A public Razorpay webhook Edge Function that verifies the provider signature against the exact raw request body.
- Supabase Realtime or a short client refresh to reflect a verified entitlement change immediately.

## Purchase-to-benefit flow
1. Signed-in user selects tier and duration. Browser sends only the plan key; it never chooses the payable amount.
2. Authenticated Edge Function validates the user's Supabase JWT, reads the server-side price catalogue, creates a pending order/payment row, and creates a Razorpay order using the secret stored in Supabase Function secrets.
3. Razorpay Checkout collects payment. The browser success callback is only a UX signal and cannot activate benefits.
4. Razorpay sends a webhook. Edge Function verifies X-Razorpay-Signature using the webhook secret and raw body, checks provider payment/order IDs and expected amount/currency, and processes each event idempotently.
5. A single database transaction marks the payment paid and upserts the user's entitlement with tier, start time, expiry time and source payment. Duplicate webhook deliveries must not extend the entitlement twice.
6. Profile and UI read entitlement from a server-controlled table/view. Benefits become available on the next realtime event/refresh after commit.
7. Refunds, chargebacks and failed payments update payment state and entitlement according to a documented policy. Expiry is checked server-side on every privileged feature; a scheduled expiry job is for cleanup/notifications, not the sole access control.

## Suggested data model (not applied)
- membership_plans: trusted catalogue of plan key, duration months, amount in paise, currency, active flag and version.
- membership_orders: user, plan/version, expected amount, currency, Razorpay order ID, status and timestamps.
- membership_payments: unique provider payment ID, unique event/payment idempotency key, order relation, amount, verified status, refund status and provider timestamps.
- membership_entitlements: one current row per user with tier, starts_at, expires_at, status and source payment; server writes only.
- membership_entitlement_events: append-only audit trail for grants, renewals, expiries, refunds and admin corrections.

## Security requirements
- Never expose Razorpay key secret, webhook secret, Supabase service-role/secret key in browser code or public GitHub.
- RLS enabled on every exposed table. Users may read only their own entitlement and order history; clients cannot insert/update paid state, amount, tier or expiry.
- Webhook function is unauthenticated at the Supabase JWT layer only because Razorpay cannot send a user JWT; it must validate Razorpay's HMAC signature itself.
- Verify amount, currency, provider order ID, captured/authorized status and event identity; reject mismatches.
- Unique constraints and transactional idempotency prevent replay/double grants.
- Use server-side entitlement checks for each paid feature; hiding/showing UI alone is not authorization.
- Keep a human support/refund path and a full audit log.

## Required before activation
1. Owner creates/approves a Razorpay merchant account and completes KYC/bank settlement setup.
2. Owner supplies credentials through Supabase Edge Function Secrets (never chat, source files or GitHub).
3. Confirm refund, cancellation, tax invoice, renewal and consumer terms.
4. Approve and apply a reviewed Supabase migration with RLS policies.
5. Deploy and test Edge Functions using Razorpay test mode, including duplicate webhooks, tampered signatures, amount mismatch, refund, chargeback and expiry.
6. Only then enable checkout buttons and run a small live transaction/refund test.

## Important pricing note
The monthly equivalent shown in the page is informational only; the customer pays the full prepaid total at checkout. Prices are proposals and may need adjustment after payment-provider fees, taxes, support and operating costs are modelled.