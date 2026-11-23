# Todo

One list for the whole project (merged from the old root `TODO.md` on 2026-11-11).

## Rules
- Run the ponytail audit before every push, then push to a new branch on origin, never `main` (see memory `audit-before-push`, `push-to-new-branch`).

## First thing (about 10 minutes)
- [x] `npx clerk@latest deploy status`. Expect SSL to have finished. If SSL is still pending, check the Clerk Dashboard domains page for an error.
- [ ] Reset the Supabase DB password (Project Settings -> Database), then update `.env.production`. It was shared in chat.
- [ ] Delete the stray `env` file in the repo root if it is not yours (it is gitignored, but holds secret-like keys). Status: it looks like an older copy of `.env`; waiting for your OK to delete.
- [ ] Delete `package-lock.json` (Vercel uses pnpm) or keep both in step. Note: `pdf-lib` was added to both lockfiles on 2026-11-11.

## Open: you (payments and Cloudflare)
- [ ] Swap the live Razorpay keys in `.env` for `rzp_test_` keys (Razorpay Dashboard -> test mode). Status: `.env` still has live keys; waiting for test keys.
- [ ] Confirm Razorpay Subscriptions is enabled on the account.
- [ ] Confirm `RAZORPAY_WEBHOOK_SECRET` in Vercel matches the Razorpay dashboard secret. Donations are now created only by the `payment.captured` webhook or the browser callback, so a wrong secret means paid donations are never recorded.
- [ ] Confirm Razorpay auto-capture is on, and that the webhook is subscribed to `payment.captured`.
- [ ] Look up the stuck ₹500 donation in the Razorpay dashboard (payment ID).
- [ ] Add the production and preview domains to the Turnstile widget's allowed hostnames in Cloudflare.
- [ ] Cloudflare rules: rate-limit `/api/payments/*`, `/api/subscriptions/*`, `/api/upload`, `/api/files/*`, `/campaigns?search`; skip `/api/webhooks/*`.
- [ ] Decide: promote to production (`vercel deploy --prod`) or merge the PR to `main`.
- [ ] Run one test monthly gift end to end on `/monthly-giving` and check the row in `Subscription`. Include the homepage button flow: signed in (checkout opens at once with the chosen amount) and signed out (sign-in, then back with checkout opening).
- [ ] Razorpay webhook: subscribe to `refund.processed` (refund handling does nothing without it). Clerk webhook: make sure `user.deleted` is enabled.
- [ ] Try the campaign wizard: step 2 now requires the hospital name; older saved drafts with it blank are stopped at step 2. Check the new step labels on mobile.
- [ ] Open a pending campaign as its owner: shows "Still under review" and no Donate button; a logged-out visitor gets a 404.

## Look at what was built
- [ ] Open http://localhost:3000/monthly-giving in a browser. Check the stepper layout and animation on desktop and mobile, light and dark. Status: dev server running, page returns 200; visual check is yours.
- [ ] Check `/sign-in` and `/sign-up` render and sign in works. Status: `/sign-in` returns 200; sign-in not tested.
- [ ] Check the new dashboard view toggle (`Admin | Fundraiser | Donor`) in the sidebar, desktop and mobile drawer.

## Webhooks (local testing)
- [ ] Start a tunnel (ngrok or cloudflared) for local testing.
- [ ] Clerk (dev): add webhook `/api/webhooks/clerk`, set `CLERK_WEBHOOK_SECRET` in `.env`.
- [ ] Razorpay (test): add webhook `/api/webhooks/razorpay` with the `subscription.*` and `payment.*` events.

## Next: instant receipt for guest donors (decided 2026-11-15, not built)
Guests can donate without signing in, but a guest donation has no account, so the receipt PDF (`/api/donations/[id]/receipt`) returns "not found" and `/dashboard/donor/past-donations` needs a login. Site copy now says "download from your dashboard" and "sign in before you donate". Plan:
- [ ] On the donate popup's success screen, show a "Download your receipt" button (not an auto-download: phone and in-app browsers block it). The verify route already returns `donationId`.
- [ ] Make the link a signed, short-lived URL (HMAC of the donation id plus expiry) and accept it in the receipt route next to the existing owner/admin check, so only the payer can open it and ids cannot be guessed.
- [ ] Add an optional PAN field to the donate popup. The popup does not collect PAN today (the API already accepts it).
- [ ] Ask your CA first: for an 80G claim the donor's PAN or Aadhaar is normally needed, and the NGO files a donation statement and issues a certificate from it. The instant PDF may only be a payment receipt. Until confirmed, call it a "donation receipt", not an "80G certificate". Also add the 80G approval's validity dates to the receipt.
- [ ] Later: a "find my receipt" lookup (payment id plus email or phone) for guests who close the tab, and/or an emailed copy (needs an email service such as Resend, an API key and a verified sender; no email code exists today).

### Split into two documents: donation receipt and 80G certificate (idea, 2026-11-15, not built)
- [ ] Donation receipt: instant for every donor, signed-in or guest (name, amount, date, campaign, payment id, society registration details). This is the signed download button above. Rename the current PDF from "certificate" to "Donation Receipt".
- [ ] 80G certificate: separate, only for donors who ask. As I understand it, the formal certificate is issued after the society files its yearly donor statement with the tax department, so it may be available later and not instantly. Confirm timing and format with your CA before promising anything.
- [ ] Donate popup: optional checkbox "I want an 80G tax certificate" that reveals PAN (and possibly address). Success screen: always "Download receipt"; for 80G show "available after year-end" or a link once it exists.
- [ ] Store PAN safely (see "Encrypt PAN at rest" below). Do not call anything an "80G certificate" until the approval is final and the CA agrees.
- [ ] Build order: receipt first, 80G second.

## Should fix soon (from the 2026-11-15/16 audits)
- [ ] Receipt date and number use the server's UTC time: a gift just after midnight India time prints the previous day and month (`src/app/api/donations/[id]/receipt/route.ts:26-27`). Use `Asia/Kolkata` for both.
- [ ] Server actions that throw (`createCampaign` in `src/server/actions/campaign.ts:28,31,35`, `requestWithdrawal` in `src/server/actions/withdrawal.ts:15,31,45`) show only a generic message in production, because Next hides thrown error text. Return `{ error }` results instead. Admin actions use `alert()` with the same problem.
- [ ] Input limits: `src/lib/validations/campaign.ts:4-17` has no maximum length on `story`, `beneficiaryName`, `hospitalName`, `hospitalCity`, `beneficiaryRelation`, and no maximum on `goalAmount`. `src/lib/validations/donation.ts:9` accepts any text as a phone number and fails with a raw "Too big" for "+91 98765 43210".
- [ ] Dependencies (`pnpm audit --prod`: 13 high): `zod` to 4.6.6 or later, `next` to 16.4.6, `source-map-js` and `browserslist` (via next). `node_modules` is out of step with `package.json` (Prisma 7.4.2 installed against ^7.10.1).
- [ ] Small copy and page fixes: the cancer-types page title is 72 characters (`cancer-types/page.tsx:21`); `/privacy` mentions Stripe (not used), says PAN is collected for 80G (the popup has no PAN field), and says "Last updated: March 2026"; the donate popup's privacy link has `target="_blank"` with no `rel="noopener noreferrer"` (`donation-modal.tsx`); the support phone in the popup is plain text, not a `tel:` link; Google Analytics 4 and Vercel Analytics load with no consent notice or privacy mention; `next.config.ts` allows `placehold.co`, which nothing uses; the mobile menu has no Dashboard link when signed in; inputs are 36px high, a little under the 40px target.
- [ ] The careers page now has no openings; decide whether to keep the page or hide it from the footer.
- [ ] Anonymous donors who sign in get a receipt reading "Anonymous Donor", and the popup drops their name. Decide whether to keep the name privately for the receipt (`receipt/route.ts:29`, `donation-modal.tsx`).
- [ ] The Comments tab can never have content (nothing creates a `Comment`), yet every campaign view loads all comments and updates (`src/server/queries/campaigns.ts`). Remove the include and tab; add `take: 50` on updates.
- [ ] Dead code: `getPlatformStats`, `formatNumber` (`src/lib/utils.ts`), `getDistricts`, the duplicate `@@index([gatewayPaymentId])` in `prisma/schema.prisma`. `tipAmount` still exists in the API (the popup always sends 0), so a direct API call can add a tip of up to ₹1,00,000 that is never credited to the campaign.
- [ ] Receipt route: `.filter(Boolean)` on the registration lines never filters anything (the values are never empty), and the comment above it is wrong. Move the PDF drawing into its own function so it can be tested.
- [ ] `/api/subscriptions/verify` always writes `status: "ACTIVE"`, which can undo a newer cancelled or halted webhook. Use the status from the Razorpay fetch already made there.
- [ ] Two quick withdrawal clicks can show a raw database error (`P2034`). Catch it and say "Please try again".
- [ ] Awareness cards: the autoplay timer also runs on phones where the row is hidden; add a pause control (`src/components/marketing/awareness-cards.tsx`).
- [ ] Medical documents become public once a campaign is approved (`src/app/api/files/documents/[owner]/[file]/route.ts`). Make sure families are told.
- [ ] Add tests for `completeDonation` (a double call credits once) and `refundDonation` (a double call reverses once).

## Code: must fix
- [ ] Stop loading the creator's email in `loadCampaign` (not rendered, but selected; `src/server/queries/campaigns.ts`). The unapproved-campaign gate is done (see Done).
- [ ] Withdrawals: also require the owner's KYC verified (`src/server/actions/withdrawal.ts`). The campaign-status check is done.
- [ ] Anonymous donors: don't send names to the browser when `isAnonymous` is true (`getRecentDonations`, `loadCampaign`, `server/queries/campaigns.ts`).
- [ ] Marketing numbers: hero says 50Cr+, About says 100Cr+, real total is about 1.29Cr. Use real stats or remove the claims; also remove fake placeholder donations from the ticker (`live-donation-ticker.tsx`).
- [ ] Commit the ~45 uncommitted files in small groups (current branch `hero-mobile-polish`). Prod runs older code than local. Keep one lockfile (npm or pnpm), not both.
- [ ] Refunds: partial refunds are only logged, not applied (`refundDonation` in `src/lib/payments.ts`). Needs a refunded-amount column. Full refunds are done.
- [ ] Missed-webhook safety: a donation exists only after Razorpay confirms payment, so a lost webhook loses the record. Consider a small cron that checks Razorpay for captured payments with no donation row.

## Code: should fix
- [ ] Monthly charges: record `subscription.charged` as money. Today it credits no campaign and no stat. Decide whether it creates `Donation` rows (`webhooks/razorpay`).
- [ ] Stop double `viewCount` increment per visit (use React `cache()`, move increment out of loader); count it in one place only. Also cap `comments` and `updates` in `loadCampaign` (`take: 50`); both are unbounded.
- [ ] Rate limit: `create-order` trusts `cf-connecting-ip` first, which anyone can fake when hitting `*.vercel.app` directly. Use `x-forwarded-for`/`x-real-ip` only, or lock the origin to Cloudflare.
- [ ] Donor subscriptions page has no Cancel, Pause or Resume buttons (`dashboard/donor/subscriptions`). Add: cancel (Razorpay cancel), resume a paused one (Razorpay resume), "start a new monthly gift" for a cancelled one (cancelled is final on Razorpay).
- [ ] Copy promises "Cancel or pause anytime" (`monthly-giving` page benefits, "Cancel Anytime" badge on the home section) but donors cannot do it yet. Build the buttons above or change the copy.
- [ ] Home monthly section: "Join 2,400+ monthly donors" is hardcoded. Use the real count or remove it. Confirm the "80G Tax Benefits" badge is true.
- [ ] Home monthly section: the impact lines were softened; confirm the "can save a life" headline wording.
- [ ] Uploads: rate-limit per user; delete files on removal (`api/upload`). Check whether medical documents should be private (signed links).
- [ ] Clerk `user.deleted`: anonymize the kept user row (email, phone, name) when the delete is blocked. Today the old row keeps the unique email, so signing up again with it probably fails (untested). Also stop swallowing the delete error and log it. Subscription cancel is done.
- [ ] Encrypt PAN at rest (it is also now stored in Razorpay order notes); restrict bank account columns; avoid storing Aadhaar.
- [ ] Add tests: `completeDonation` credits once on a double call; withdrawal over the free balance is refused.
- [ ] Donor stat counts donations, not donors; use distinct donors and the same `APPROVED` rule as the amount.
- [ ] Remove the `as never` casts on the home page and convert Prisma `Decimal` amounts to numbers.
- [ ] Per-instance rate limit: move to Upstash/Redis or rely on Cloudflare.
- [ ] Turnstile on guest fundraiser, upload and subscriptions; optional hostname check.
- [ ] Re-run the full e2e suite (earlier 8 failures not re-verified); check other pages for the missing `grid-cols-1` pattern.
- [ ] Fix 5 ESLint errors (set-state-in-effect in header, wizard, use-razorpay; refs in monthly stepper; plain `<a>` in past-donations).
- [ ] Add CI (typecheck + lint + unit tests) and error monitoring (Sentry or similar).
- [ ] Content-Security-Policy header.
- [ ] Donation emails: receipt/thank-you to donors; approval/rejection mail to fundraisers.
- [ ] Role checks on `/dashboard/donor/*` and `/dashboard/fundraiser/*` pages (only admin pages check the role today).

## Nice to have
- [ ] `requireAdmin()` helper instead of 8 copied admin checks.
- [ ] Reuse `hmacSha256`/`safeEqual` in `subscriptions/verify` (they live in `src/lib/signature.ts`).
- [ ] `updateCampaignStatus`: only allow valid status transitions.
- [ ] Remove unused `zustand` and `src/stores/ui-store.ts`.
- [ ] A payment that completes after a campaign is suspended still credits it (`completeDonation`); add a status check or flag for refund.
- [ ] Stepper: initial amount from `?amount=` is only read on first mount.
- [ ] Rename `middleware.ts` to `proxy.ts` (Next 16).
- [ ] Admin audit log (who approved, rejected or paid out what).
- [ ] Write a real `/trust-safety` page (footer link points to `/about` for now).
- [ ] Real-data cleanup (hero stats and sample patient stories typed in code); PAN for 80G receipts; share tracking and WhatsApp share; Ambassador and Messenger badges; Hindi; typography brief font; A/B test of amount sets; hold-to-confirm button.

## Donation certificate (PDF, `src/app/api/donations/[id]/receipt/route.ts`)
- [ ] Set `NGO_REG_NO`, `NGO_PAN`, `NGO_80G_NO` in `.env` and Vercel (printed in the header only when set; add the real trust address to `src/lib/contact.ts` too).
- [ ] Authorised signatory: add a signature or stamp image.
- [ ] Look at a downloaded certificate; check the layout.
- [ ] Confirm `public/logo.png` is bundled on Vercel (read with `process.cwd()`); test on a preview deploy.
- [ ] Embed a Unicode font so `₹` and Hindi names print (now "Rs." and `?`).
- [ ] Guest donations (no signed-in donor) have no download link; send the certificate by email.

## Landing: monthly + campaign donations
- [ ] Hero: "Give monthly | Give once" toggle, monthly pre-selected, middle amount highlighted, impact line per amount (`Hero`, `MonthlyGivingSection`).
- [ ] Featured campaigns right under the hero; "Make it monthly" upsell in `CampaignCard` / `DonationModal`.
- [ ] Thank-you step after a one-time gift: "Keep this impact going, ₹X/month".
- [ ] Monthly section: "Cancel anytime", 80G receipt, monthly impact update; add Razorpay mandate wording.
- [ ] Real urgency only (true deadlines/gaps); no forced monthly, keep one-time option.
- [ ] A/B test monthly-default vs one-time-default; track conversion, average gift, 3-month retention.
- [ ] Depends on "record subscription charges" above so monthly impact can be shown.

## Prod database
- [ ] Run the nav `MenuItem` SQL in Supabase (written in chat, safe to re-run). Check first whether existing rows are `isActive = false`.
- [ ] Old `PENDING`/`FAILED` donation rows may still exist from before 2026-11-11; delete or ignore them, then optionally drop the enum values.

## Later
- [ ] Add seed data so nav and campaign pages are not empty. Status: local DB done via `prisma/seed-dev.mjs`; prod nav SQL was written but not run in Supabase, and prod has no campaigns.
- [ ] Mobile sticky donate button if wanted.

## Other
- [ ] Submit sitemap in Google Search Console after deploy.
- [ ] Enable Web Analytics in the Vercel dashboard.
- [ ] Set `NEXT_PUBLIC_APP_URL` to the real domain in Vercel.
- [ ] Replace logo share image with a 1200x630 banner.
- [ ] Set the R2 keys in Vercel (uploads moved to R2; the old Cloudinary item is obsolete and `cloudinary` is removed).

## Done
- [x] Unapproved (pending, rejected, suspended) campaigns are visible only to the owner and admins; owners see "Still under review" with no Donate button (2026-11-11).
- [x] Full refunds reverse the campaign total on `refund.processed` (2026-11-11).
- [x] Withdrawals refused unless the campaign is `APPROVED`/`COMPLETED` (2026-11-11).
- [x] Deleting a Clerk account cancels the user's monthly subscriptions on Razorpay first (2026-11-11).
- [x] Hospital name is required in the wizard and on the server (2026-11-11).
- [x] Wizard step indicator shows labels and visible connectors; home monthly section uses `₹` and softer impact lines (2026-11-11).
- [x] Home "Start Monthly Giving" passes the chosen amount and opens Razorpay checkout on `/monthly-giving` (2026-11-11).
- [x] No pending donations: the donation row is created only when payment succeeds (`src/lib/payments.ts`, `src/lib/donation-notes.ts`); `completeDonation` now throws on a missing order, so the webhook retries (2026-11-11).
- [x] Donation certificate PDF generated on request, nothing stored; "Receipt" column on My Donations (2026-11-11).
- [x] Dashboard view toggle in the sidebar (2026-11-11).
- [x] Guest donations: allowed (`/api/payments` is not protected by `middleware.ts`; `create-order` handles guests).
- [x] Webhook fails loudly without `RAZORPAY_WEBHOOK_SECRET` (no fallback to the key secret).
- [x] Length limits on donation fields (name, email, phone, campaign id).
- [x] Campaign page overflowed phones (grid column and tabs); popup now fits.
- [x] `/campaigns` search and page capped; `/cancer-types` cached 5 min.
- [x] Rate limit on `/api/subscriptions/create` (5 a minute per user); cap of 3 pending campaigns per user.
- [x] Tests for signatures and Turnstile (`src/lib/payments.test.mjs`).
- [x] Footer "Trust & Safety" points to `/about` (placeholder until a real page exists).
- [x] Turnstile on `create-order`; `TURNSTILE_SECRET_KEY` set in Vercel (Production and Preview).
- [x] `pnpm-lock.yaml` updated so Vercel installs; preview deploy is Ready.
- [x] Funds Raised stat showed raw rupees with a "Cr+" label. Fixed and pushed (`53edb20`).
- [x] New logo in header, sidebar and footer; favicon and Apple icon rebuilt.
- [x] Hosting: Vercel connected to `varakwelfare.org`; prod env vars set; production Clerk and Razorpay webhooks registered (per you, not verified by me).
- [x] First commit and push: `main` pushed to `web-pirate/new-varak-welfare` (latest `53edb20`).
