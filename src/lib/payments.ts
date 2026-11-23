import Razorpay from "razorpay";
import { prisma } from "@/lib/prisma";
import { fromNotes } from "@/lib/donation-notes";

export { hmacSha256, safeEqual } from "./signature";

/**
 * Stops the monthly billing of a user who deleted their account. Throws if Razorpay still shows one running,
 * so the Clerk webhook answers 500 and retries instead of leaving the card being charged.
 */
export async function cancelUserSubscriptions(clerkId: string) {
  const subs = await prisma.subscription.findMany({
    where: { user: { clerkId }, status: { in: ["ACTIVE", "PAUSED"] }, gatewaySubscriptionId: { not: null } },
    select: { id: true, gatewaySubscriptionId: true },
  });
  if (subs.length === 0) return;
  const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
  for (const s of subs) {
    const id = s.gatewaySubscriptionId!;
    try {
      await razorpay.subscriptions.cancel(id, false);
    } catch (e) {
      // Already cancelled or finished on their side is fine; anything else must retry
      const status = (await razorpay.subscriptions.fetch(id)).status;
      if (status !== "cancelled" && status !== "completed" && status !== "expired") throw e;
    }
    await prisma.subscription.update({ where: { id: s.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
  }
}

/**
 * A full refund takes the donation back out of the campaign total, once (only a COMPLETED row moves to REFUNDED).
 * shortcut: partial refunds are ignored (no refunded-amount column), handle them by hand until the schema tracks it.
 */
export async function refundDonation(paymentId: string, refundPaise: number) {
  const d = await prisma.donation.findUnique({ where: { gatewayPaymentId: paymentId }, select: { id: true, amount: true, campaignId: true, totalAmount: true } });
  if (!d) return;
  if (refundPaise < Number(d.totalAmount) * 100) {
    console.error(`Partial refund on payment ${paymentId} not applied to the campaign total`);
    return;
  }
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.donation.updateMany({ where: { id: d.id, status: "COMPLETED" }, data: { status: "REFUNDED" } });
    if (count === 0) return;
    await tx.campaign.update({ where: { id: d.campaignId }, data: { amountRaised: { decrement: d.amount }, donorCount: { decrement: 1 } } });
  });
}

/**
 * Records a paid donation and credits the campaign exactly once. There is no pending
 * state: the row is created here, already COMPLETED, from the details stored on the
 * Razorpay order. The browser callback and the webhook can race; gatewayPaymentId is
 * unique, so the loser's transaction rolls back (no double credit). Throws on anything
 * unexpected so the webhook answers 500 and Razorpay retries. Returns the donation id.
 */
export async function completeDonation(orderId: string, paymentId: string, signature?: string) {
  const existing = await prisma.donation.findUnique({ where: { gatewayPaymentId: paymentId }, select: { id: true } });
  if (existing) return existing.id;

  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
  const order = await razorpay.orders.fetch(orderId);
  // Not one of our donation orders (e.g. a monthly subscription charge): nothing to record, and nothing to retry
  if (!order.notes?.campaignId) return null;
  const d = fromNotes(order.notes, Number(order.amount));

  try {
    return await prisma.$transaction(async (tx) => {
      const donation = await tx.donation.create({
        data: {
          amount: d.amount,
          tipAmount: d.tipAmount,
          totalAmount: d.amount + d.tipAmount,
          donorName: d.donorName,
          donorEmail: d.donorEmail,
          donorPhone: d.donorPhone,
          isAnonymous: d.isAnonymous,
          panNumber: d.panNumber,
          donorCity: d.donorCity,
          paymentGateway: "RAZORPAY",
          gatewayOrderId: orderId,
          gatewayPaymentId: paymentId,
          gatewaySignature: signature,
          status: "COMPLETED",
          campaignId: d.campaignId,
          donorId: d.donorId,
        },
        select: { id: true },
      });
      await tx.campaign.update({
        where: { id: d.campaignId },
        data: { amountRaised: { increment: d.amount }, donorCount: { increment: 1 } },
      });
      return donation.id;
    });
  } catch (e) {
    // Unique violation: the other path (callback or webhook) got there first
    if ((e as { code?: string }).code === "P2002") {
      const won = await prisma.donation.findUnique({ where: { gatewayPaymentId: paymentId }, select: { id: true } });
      if (won) return won.id;
    }
    throw e;
  }
}
