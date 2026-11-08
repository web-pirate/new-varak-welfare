# TODO

## Second audit (2026-11-08), branch `donation-flow-hardening`
Done
- [x] Webhook fails loudly without `RAZORPAY_WEBHOOK_SECRET` (no fallback to the key secret)
- [x] Length limits on donation fields (name, email, phone, campaign id)
- [x] Campaign page overflowed phones (grid column and tabs); popup now fits
- [x] `/campaigns` search and page capped; `/cancer-types` cached 5 min
- [x] Rate limit on `/api/subscriptions/create` (5 a minute per user); cap of 3 pending campaigns per user
- [x] Tests for signatures and Turnstile (`src/lib/payments.test.mjs`)
- [x] Footer "Trust & Safety" points to `/about` (placeholder until a real page exists)
- [x] Turnstile on `create-order`; `TURNSTILE_SECRET_KEY` set in Vercel (Production and Preview)
- [x] `pnpm-lock.yaml` updated so Vercel installs; preview deploy is Ready

Open: you
- [ ] Add the production and preview domains to the Turnstile widget's allowed hostnames in Cloudflare
- [ ] Confirm `RAZORPAY_WEBHOOK_SECRET` in Vercel matches the Razorpay dashboard secret
- [ ] Cloudflare rules: rate-limit `/api/payments/*`, `/api/subscriptions/*`, `/api/upload`, `/api/files/*`, `/campaigns?search`; skip `/api/webhooks/*`
- [ ] Look up the stuck ₹500 donation in the Razorpay dashboard (payment ID)
- [ ] Decide: promote to production (`vercel deploy --prod`) or merge the PR to `main`
- [ ] Delete `package-lock.json` (Vercel uses pnpm) or keep both in step

Open: code
- [ ] Turnstile on guest fundraiser, upload and subscriptions; optional hostname check
- [ ] Per-instance rate limit: move to Upstash/Redis or rely on Cloudflare
- [ ] Re-run the full e2e suite (earlier 8 failures not re-verified); check other pages for the missing `grid-cols-1` pattern
- [ ] Write a real `/trust-safety` page
- [ ] Fix 5 ESLint errors (set-state-in-effect in header, wizard, use-razorpay; refs in monthly stepper; plain `<a>` in past-donations)
- [ ] Real-data cleanup (hero stats and sample patient stories typed in code); PAN for 80G receipts; share tracking and WhatsApp share; Ambassador and Messenger badges; Hindi; typography brief font; A/B test of amount sets; hold-to-confirm button

---

# From the first ponytail audit (not re-checked this session)

## Must fix
- [ ] 1. Hide unapproved campaigns from the public page; stop loading creator email (`src/server/queries/campaigns.ts`, `campaigns/[slug]/page.tsx`)
- [ ] 2. Block withdrawals unless campaign is APPROVED/COMPLETED (`src/server/actions/withdrawal.ts`)

## Should fix
- [ ] 3. Record monthly subscription charges as money (`webhooks/razorpay`)
- [ ] 4. Handle `payment.refunded` (reverse `amountRaised`/`donorCount`)
- [ ] 5. Don't send anonymous donors' names to the browser (`getRecentDonations`, `loadCampaign`)
- [ ] 6. Remove fake placeholder donations from the ticker (`live-donation-ticker.tsx`)
- [ ] 7. Stop double `viewCount` increment per visit (use React `cache()`, move increment out of loader)
- [ ] 8. Rate-limit uploads per user; delete Cloudinary files on removal (`api/upload`)
- [ ] 9. Clerk `user.deleted`: blank personal data when delete fails; log errors
- [ ] 10. Encrypt PAN at rest; avoid storing Aadhaar
- [ ] 11. Guard `completeDonation` against missing order id (`src/lib/payments.ts`)
- [ ] 12. Add a test for `completeDonation` (credit once under double call)

## Nice to have
- [ ] 13. `requireAdmin()` helper instead of 8 copied admin checks
- [ ] 14. Reuse `hmacSha256`/`safeEqual` in `subscriptions/verify` (they now live in `src/lib/signature.ts`)
- [ ] 15. `updateCampaignStatus`: only allow valid status transitions
- [ ] 16. Rename `middleware.ts` to `proxy.ts` (Next 16)

## Landing: monthly + campaign donations
- [ ] Hero: "Give monthly | Give once" toggle, monthly pre-selected, middle amount highlighted, impact line per amount (`Hero`, `MonthlyGivingSection`)
- [ ] Featured campaigns right under the hero; "Make it monthly" upsell in `CampaignCard` / `DonationModal`
- [ ] Thank-you step after a one-time gift: "Keep this impact going, ₹X/month"
- [ ] Monthly section: "Cancel anytime", 80G receipt, monthly impact update; add Razorpay mandate wording
- [ ] Real urgency only (true deadlines/gaps); no forced monthly, keep one-time option
- [ ] A/B test monthly-default vs one-time-default; track conversion, average gift, 3-month retention
- [ ] Depends on #3 (record subscription charges) so monthly impact can be shown

## Other
- [ ] Submit sitemap in Google Search Console after deploy
- [ ] ~~Set Cloudinary keys~~ obsolete: uploads moved to R2 and `cloudinary` is removed; set the R2 keys in Vercel instead
- [ ] Enable Web Analytics in the Vercel dashboard
- [ ] Set `NEXT_PUBLIC_APP_URL` to the real domain in Vercel
- [ ] Replace logo share image with a 1200x630 banner
