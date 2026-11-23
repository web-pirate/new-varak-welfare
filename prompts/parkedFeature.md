# Parked features

Features that were built or designed, then taken off the site for a later version.

## Funds used (public spend ledger on a campaign page)

**Status:** removed from the site. Nothing of it is in the code now.

**Why parked:** the panel showed "Funds used (0)" on every new campaign. An empty ledger reads as "no proof of where money goes", and it can leak private text (see Risks). It needs real data and a proper design before it goes back.

**What it was**
- A "Funds used (n)" tab on `src/app/(marketing)/campaigns/[slug]/page.tsx`, between Comments and Docs.
- Lists each completed withdrawal: note, how long ago, and the amount. Empty state: "No funds released yet. Every release is verified with the treating hospital and listed here."
- Data: `loadCampaign` in `src/server/queries/campaigns.ts` included `withdrawals` filtered to `status: "COMPLETED"`, ordered by `processedAt` descending, selecting `id`, `amount`, `note`, `processedAt`.

**How to bring it back**
1. In `loadCampaign`, add to the `include`: `withdrawals: { where: { status: "COMPLETED" }, orderBy: { processedAt: "desc" }, select: { id: true, amount: true, processedAt: true } }`. Add `note` only once a public-safe field exists (see Risks).
2. In the campaign page, add `<TabsTrigger value="funds">Funds used ({campaign.withdrawals.length})</TabsTrigger>` and a matching `<TabsContent value="funds">` that lists date and amount.

**Risks to fix first**
- `Withdrawal.note` is free text typed by the fundraiser when requesting (`requestWithdrawal`), and an admin can overwrite it on processing. Do not show it publicly. Add a separate admin-written public field (for example `publicNote`) and show only that.
- Never select bank fields (`bankAccountNumber`, `bankIfsc`, `bankAccountName`).

**Better version for later**
- Attach a bill or hospital receipt to each completed release (new column or table, and an upload step on the admin withdrawals screen).
- A "where your money goes" panel in the donate popup and the FAQ.
- One fund-flow statement used on every page. The FAQ currently says funds go to "the hospital" in one place and "the hospital or patient's bank account" in another, and says both "withdraw anytime" and "within 24-48 hours of approval". Confirm the real policy, including what happens to unspent funds and who pays the Razorpay fee.
- A useful empty state: the fund-flow promise, the fee note and the hospital name, not "No funds released yet".

**Evidence:** `reports/donor-panel-2026-11-15.md` (this theme was the top blocker for 67 of 100 simulated donors, second only to the placeholder organiser).
