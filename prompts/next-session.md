# Next session: start here

Written 2026-11-11 (updated end of day). Read this first, then `prompts/todo.md` (the one task list). Older background is in `prompts/session-log.md` (partly out of date) and `prompts/environments.md`.

## Where things stand
- Repo: `varak-welfare-society`, branch `hero-mobile-polish`, about 40 uncommitted files. Nothing from this session is committed or pushed.
- Dev server: `npm run dev` on http://localhost:3000. It may not be running in a new session. **Restart it after any schema change** (a stale Prisma client caused a "Unknown field `payments`" error today).
- Rules (from memory): run the ponytail audit before every push; push to a new branch on origin, never `main`.
- AGENTS.md says this Next.js (16) has breaking changes; read `node_modules/next/dist/docs/` before writing Next-specific code.
- `tsc` is clean and `npm test` passes (41 tests). Nothing was tested with a real payment, a real subscription charge, or looked at in a browser by me.

## Databases (important)
- `.env.local` -> local Postgres `varak_dev`. It wins over `.env` (Supabase, live). `npm run db:deploy` therefore hits **local**.
- Migrations `3_subscription_payments` and `4_donation_city` are applied **locally only**. Before the new code goes live run `npm run db:deploy:prod` (uses `.env.production`). Until then the live Subscriptions page, the monthly-charge webhook, the homepage ticker query and donation recording will error.

## Done in earlier sessions (still uncommitted)
No pending donation rows (`completeDonation` in `src/lib/payments.ts`, details on Razorpay order notes); dashboard view toggle; donation certificate PDF (`/api/donations/[id]/receipt`); `pdf-lib` added (use `npm` locally, Vercel uses pnpm).

## Done this session
1. **Fluid type scale** (perfect fourth 1.333, 1.2 on phones): tokens `--text-step-1..5` in `src/app/globals.css`. Only the hero headline uses `text-step-5` so far (40px to 67px, was 44 to 80). Not looked at in a browser.
2. **Audit fix #1:** `completeDonation` returns `null` for orders with no `campaignId` note, and the Razorpay webhook skips `payment.captured` with no `order_id`. Monthly subscription charges no longer make the webhook return 500 and retry for 24h.
3. **Two entities, no confusion:** `Donation` = one gift to one campaign (unchanged). `Subscription` = the monthly agreement. New `SubscriptionPayment` = one row per monthly charge, no campaign (goes to the general fund). The `subscription.charged` webhook writes it, idempotent on `gatewayPaymentId`; throws if the subscription row does not exist yet so Razorpay retries.
4. **Monthly giving history** on `/dashboard/donor/subscriptions`: total given plus last 12 charges per subscription.
5. **Donor city on the live ticker:** `create-order` reads `x-vercel-ip-city` or `cf-ipcity`, stores it in order notes, saved to new `Donation.donorCity`, shown as "from {city}" for non-anonymous donors only. Test updated.

## Do these first
1. **Safety:** Razorpay keys in `.env` are live. Use `rzp_test_` keys before any payment test.
2. **Apply migrations 3 and 4 to production** (see Databases) before deploying.
3. **Webhook setup:** `RAZORPAY_WEBHOOK_SECRET` matches the dashboard; subscribe to `payment.captured` and the `subscription.*` events; auto-capture on.
4. **Test end to end** with test keys: a one-time donation (close the tab right after paying; the row should still appear), then a monthly subscription and its first charge. Check `amountRaised` rises once, and the charge appears in the history.
5. **Check the ticker city:** the host must send location headers. Vercel does by default; Cloudflare needs "Add visitor location headers" on. Local dev has none.
6. **Look at the hero** on phone and desktop for the new type size and headline wrapping.
7. **Admin pages:** `npx prisma studio`, set your `User.role` to `SUPER_ADMIN` (local DB first), then open `/dashboard/admin`.

## Open findings from the ponytail audit (not yet done)
- **#2 (must):** rate limit and Turnstile trust `cf-connecting-ip`, which can be faked if the site is reachable without Cloudflare. Use `x-forwarded-for` or `ipAddress()` from `@vercel/functions`, or lock the origin to Cloudflare.
- **#3:** no test for `completeDonation` (idempotency, amount mismatch, the new null case). One test with a fake prisma and Razorpay.
- **#4:** no reconciliation job for a lost webhook (more than about 24h): a paid payment has no row.
- **#5:** no per-user limit on `/api/upload` (add `allow(\`up:${userId}\`, 20, 60_000)`).
- **#6:** commit and push (audit first, new branch).
- **#7:** Clerk webhook saves `email_addresses[0]`, not the primary email.
- **#8-10:** duplicate Razorpay client and signature code; campaign cap race; rename `middleware.ts` to `proxy.ts`.

## Known gaps and risks
- Certificate has no registration, PAN or 80G number until `NGO_REG_NO`, `NGO_PAN`, `NGO_80G_NO` are set. Prints "Rs." and `?` for non-Latin names. Logo path not verified on Vercel.
- No receipt or download for monthly payments; history shows only the latest 12 charges.
- No new test for the `subscription.charged` webhook branch.
- PAN and now city are in Razorpay order notes; PAN is still unencrypted in the database. Mention the city in the privacy policy.
- Old `PENDING`/`FAILED` donation rows may remain. Refunds (`payment.refunded`) are not recorded.
- `/dashboard/donor/*` and `/dashboard/fundraiser/*` pages do not check the role; only the menu does.
- Hero subtitle and buttons still use fixed sizes, so they do not scale with the new type tokens.

## Suggested next work (in order)
1. Audit #2, then #3 and #4 (money safety), then commit and push.
2. Refund handling; withdrawal guard (campaign approved, KYC verified); hide unapproved campaigns.
3. CI, error monitoring, donation emails; then the monthly-giving items in `prompts/todo.md`.
