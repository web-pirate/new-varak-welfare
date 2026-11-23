// A donation row is only created once Razorpay says the money is paid, so the donor's
// details travel on the Razorpay order (notes: strings only, max 15 keys, 256 chars each).

export type DonationNotes = {
  campaignId: string;
  amount: number;
  tipAmount: number;
  donorId?: string | null;
  donorName?: string;
  donorEmail?: string;
  donorPhone?: string;
  isAnonymous: boolean;
  panNumber?: string;
  donorCity?: string;
};

export function toNotes(d: DonationNotes & { campaignTitle: string }): Record<string, string> {
  const notes: Record<string, string> = {
    campaignId: d.campaignId,
    campaignTitle: d.campaignTitle.slice(0, 200),
    amount: String(d.amount),
    tipAmount: String(d.tipAmount),
    isAnonymous: String(d.isAnonymous),
  };
  for (const k of ["donorId", "donorName", "donorEmail", "donorPhone", "panNumber", "donorCity"] as const) {
    if (d[k]) notes[k] = d[k]!;
  }
  return notes;
}

/** Reads notes back and checks they add up to what Razorpay actually charged. Throws if not. */
export function fromNotes(notes: Record<string, unknown> | undefined, orderAmountPaise: number): DonationNotes {
  const n = notes ?? {};
  const amount = Number(n.amount);
  const tipAmount = Number(n.tipAmount ?? 0);
  if (typeof n.campaignId !== "string" || !n.campaignId || !Number.isInteger(amount) || !Number.isInteger(tipAmount)) {
    throw new Error("order has no donation details");
  }
  if ((amount + tipAmount) * 100 !== orderAmountPaise) {
    throw new Error("order amount does not match donation details");
  }
  const s = (k: string) => (typeof n[k] === "string" && n[k] ? (n[k] as string) : undefined);
  return {
    campaignId: n.campaignId,
    amount,
    tipAmount,
    donorId: s("donorId"),
    donorName: s("donorName"),
    donorEmail: s("donorEmail"),
    donorPhone: s("donorPhone"),
    isAnonymous: n.isAnonymous === "true",
    panNumber: s("panNumber"),
    donorCity: s("donorCity"),
  };
}
