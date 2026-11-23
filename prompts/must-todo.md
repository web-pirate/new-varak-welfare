# Must fix before promoting the site

Source: the two audits of 2026-11-15/16 (ponytail audit and the site-audit skill) and the donor panel rerun (`reports/donor-panel-2026-11-15.md`). The "should fix soon" list is in `prompts/todo.md`.

## Done in this round (2026-11-16)
- Anonymous donors no longer show up: the leaderboard skips anonymous gifts, the fundraiser list hides their email, and the home ticker and campaign page get no name or city for them.
- Careers page: the four invented job openings are gone ("no open positions right now").
- Stats typed by hand now read from `src/lib/dummy-stats.ts` (FAQ, contact form, why-section, hero label).
- Donate popup: after Razorpay takes the money, a failed confirmation no longer returns to a live Donate button. It shows "Payment received. Please do not pay again." with the support phone.

## Open
1. **Contact forms do nothing.** `src/app/(marketing)/contact/page.tsx:60` is a bare `<form>` with no handler, so "Send Message" reloads the page and sends nothing. `src/components/marketing/expert-contact-form.tsx:22-25` only sets a success state with no request, while the page promises "Response within 2 hours". Wire both to email or WhatsApp (needs an email service or a WhatsApp number), or hide them until that works.
2. **Payment abuse protection is thin.**
   - The limiter is in memory (`src/lib/rate-limit.ts`): each serverless instance counts on its own.
   - `create-order` trusts `cf-connecting-ip` first (`src/app/api/payments/create-order/route.ts`), which anyone can fake if they reach the site without Cloudflare, so the per-IP cap can be bypassed. Turnstile is the real guard today.
   - `/api/upload` and `/api/payments/verify` have no limit at all.
   - Fix: add the Cloudflare rules listed in `prompts/todo.md` and lock the origin to Cloudflare; add a per-user limit on `/api/upload` and a per-IP limit on `/api/payments/verify`; add a global cap on create-order; move to Upstash only if abuse shows up.
3. **Invented content, kept on purpose for now. Replace with real data or remove before promoting.**
   - Five invented patients with "verified" badges (`success-stories.tsx`, repeated in `patient-carousel.tsx`).
   - Dummy totals shown as fact (`src/lib/dummy-stats.ts`: ₹1.8Cr+, 6,400+ donors, 320+ campaigns, 180+ monthly donors, 120+ districts).
   - Placeholder named donors in the live ticker (`live-donation-ticker.tsx`) whenever the database has none.
   - Invented numbers in the funding calculator ("18 days", "200+ donors", `funding-calculator.tsx`).
4. **80G wording, kept for now.**
   - The FAQ badge says "80G Certified" (`faq-section.tsx`) but the approval is provisional (`src/lib/contact.ts`).
   - The receipt PDF is titled "Certificate of Appreciation" and shows an 80G number, but has no donor PAN (`src/app/api/donations/[id]/receipt/route.ts`).
   - The FAQ says the receipt has "all the details needed to claim", which is not true yet.
   - Ask your CA, then rename the PDF to "Donation Receipt", and drop or soften the badge until the approval is final. See the receipt split in `prompts/todo.md`.
