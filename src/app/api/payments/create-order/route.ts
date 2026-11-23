import { verifyTurnstile } from "@/lib/turnstile";
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { auth } from "@clerk/nextjs/server";
import { donationSchema } from "@/lib/validations/donation";
import { prisma } from "@/lib/prisma";
import { allow } from "@/lib/rate-limit";
import { toNotes } from "@/lib/donation-notes";

function getRazorpay() {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
}

// Approximate city from the host's IP lookup (Vercel, or Cloudflare with visitor location headers on); absent in local dev
function cityOf(req: NextRequest): string | undefined {
  const raw = req.headers.get("x-vercel-ip-city") || req.headers.get("cf-ipcity");
  if (!raw) return undefined;
  try {
    return decodeURIComponent(raw).slice(0, 60) || undefined; // Vercel URL-encodes the name
  } catch {
    return undefined;
  }
}

export async function POST(req: NextRequest) {
  // Open to guests, so cap orders per IP (10 a minute)
  // cf-connecting-ip is set by Cloudflare and can't be spoofed through it; x-forwarded-for is the fallback without it
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!allow(`order:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many attempts, please wait a minute and try again" }, { status: 429 });
  }
  try {
    const body = await req.json();
    if (!(await verifyTurnstile(body?.turnstileToken, "donate", ip))) {
      return NextResponse.json({ error: "Security check failed, please try again" }, { status: 403 });
    }
    const parsed = donationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    }
    const validated = parsed.data;

    const { userId } = await auth();

    // Verify campaign exists and is approved
    const campaign = await prisma.campaign.findUnique({
      where: { id: validated.campaignId },
      select: { id: true, title: true, status: true },
    });

    if (!campaign || campaign.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Campaign not found or not accepting donations" },
        { status: 400 }
      );
    }

    const totalAmount = validated.amount + validated.tipAmount;

    // Find user in our DB if authenticated
    let donorId: string | null = null;
    if (userId) {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: { id: true },
      });
      donorId = user?.id || null;
    }

    // No donation row yet: it is created only when the payment succeeds (see completeDonation)
    const order = await getRazorpay().orders.create({
      amount: totalAmount * 100, // Convert to paise
      currency: "INR",
      receipt: `donation_${Date.now()}`,
      notes: toNotes({
        campaignId: validated.campaignId,
        campaignTitle: campaign.title,
        amount: validated.amount,
        tipAmount: validated.tipAmount,
        donorId,
        donorName: validated.donorName,
        donorEmail: validated.donorEmail,
        donorPhone: validated.donorPhone,
        isAnonymous: validated.isAnonymous,
        panNumber: validated.panNumber || undefined,
        donorCity: cityOf(req),
      }),
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Create order error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Failed to create payment order" },
      { status: 500 }
    );
  }
}
