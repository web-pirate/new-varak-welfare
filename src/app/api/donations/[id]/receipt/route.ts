import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { prisma } from "@/lib/prisma";
import { isOwnerOrAdmin } from "@/lib/file-access";
import { CONTACT_ADDRESS, CONTACT_EMAIL, CONTACT_PHONE, NGO_80G_NO, NGO_DARPAN_ID, NGO_PAN, NGO_REG_NO } from "@/lib/contact";

const notFound = () => new NextResponse("Not found", { status: 404 });
// shortcut: built-in PDF fonts only draw Latin-1, so other scripts (e.g. Hindi names) become "?", upgrade by embedding a Unicode font
const latin = (s: string) => s.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");

/** Builds the receipt PDF on the spot from the donation row; nothing is stored. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await prisma.donation.findUnique({
    where: { id },
    include: {
      campaign: { select: { title: true, beneficiaryName: true } },
      donor: { select: { clerkId: true } },
    },
  });
  // 404 for "not yours" as well, so donation ids can't be probed
  if (!d || d.status !== "COMPLETED" || !(await isOwnerOrAdmin(d.donor?.clerkId ?? ""))) return notFound();

  const date = d.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const receiptNo = `VRK-${d.createdAt.toISOString().slice(0, 7).replace("-", "")}-${d.id.slice(-8).toUpperCase()}`;
  const rs = (n: unknown) => `Rs. ${Number(n).toLocaleString("en-IN")}`;
  const donor = d.isAnonymous ? "Anonymous Donor" : d.donorName ?? "Generous Donor";
  const tip = Number(d.tipAmount) > 0;

  const pdf = await PDFDocument.create();
  const W = 842, H = 595; // A4 landscape
  const page = pdf.addPage([W, H]);
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const serifBoldItalic = await pdf.embedFont(StandardFonts.TimesRomanBoldItalic);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const primary = rgb(0.76, 0.333, 0.227); // brand #C2553A
  const gold = rgb(0.72, 0.54, 0.23);
  const dark = rgb(0.15, 0.13, 0.12);
  const grey = rgb(0.4, 0.4, 0.4);

  // Centred text that shrinks to fit the frame
  const center = (text: string, y: number, font: PDFFont, size: number, color = dark, maxW = 700) => {
    const t = latin(text);
    while (size > 8 && font.widthOfTextAtSize(t, size) > maxW) size -= 1;
    page.drawText(t, { x: (W - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color });
  };
  const rule = (page_: PDFPage, x1: number, x2: number, y: number, color = gold) =>
    page_.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: 0.8, color });

  page.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderColor: primary, borderWidth: 3 });
  page.drawRectangle({ x: 30, y: 30, width: W - 60, height: H - 60, borderColor: gold, borderWidth: 0.8 });

  // Header: logo, society name, contact and registration details
  const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "logo.png")));
  page.drawImage(logo, { x: W / 2 - 34, y: 482, width: 68, height: 68 });
  center("Varak Welfare Society", 456, serifBold, 24, primary);
  center(`${CONTACT_ADDRESS}  |  ${CONTACT_PHONE}  |  ${CONTACT_EMAIL}`, 440, sans, 9, grey);
  // Set these in the environment once the society has them; nothing is printed until then
  const legal = [
    `Reg. No. ${process.env.NGO_REG_NO ?? NGO_REG_NO}`,
    `NGO Darpan ID ${NGO_DARPAN_ID}`,
    `PAN ${process.env.NGO_PAN ?? NGO_PAN}`,
    `80G URN ${process.env.NGO_80G_NO ?? NGO_80G_NO}`,
  ].filter(Boolean);
  if (legal.length) center(legal.join("  |  "), 427, sans, 9, grey);
  rule(page, 90, W - 90, 414);

  // Certificate body
  center("CERTIFICATE OF APPRECIATION", 382, serifBold, 26);
  center("This is proudly presented to", 352, serifItalic, 14, grey);
  center(donor, 314, serifBoldItalic, 34, primary);
  rule(page, 220, W - 220, 304);
  center("in grateful recognition of their generous contribution of", 282, serifItalic, 14, grey);
  center(rs(d.amount), 248, serifBold, 30);
  center("towards the campaign", 224, serifItalic, 13, grey);
  center(d.campaign.title, 202, serifBold, 17);
  center(`for ${d.campaign.beneficiaryName}`, 183, serifItalic, 13, grey);

  // Details strip
  const cols: [string, string][] = [
    ["RECEIPT NO.", receiptNo],
    ["DATE", date],
    [tip ? "TOTAL PAID (incl. tip)" : "TOTAL PAID", rs(d.totalAmount)],
    ["PAYMENT ID", d.gatewayPaymentId ?? "-"],
  ];
  const colW = (W - 160) / cols.length;
  cols.forEach(([label, value], i) => {
    const x = 80 + i * colW;
    page.drawText(label, { x, y: 130, size: 7.5, font: sans, color: grey });
    page.drawText(latin(value), { x, y: 116, size: 10, font: sans, color: dark });
  });
  rule(page, 80, W - 80, 148);

  // Signature and footer
  rule(page, W - 260, W - 90, 82, dark);
  page.drawText("Authorised Signatory", { x: W - 260, y: 68, size: 9, font: sans, color: grey });
  page.drawText("Varak Welfare Society", { x: W - 260, y: 56, size: 9, font: serifBold, color: dark });
  page.drawText("Your kindness gives hope. Thank you for standing with a family in need.", {
    x: 80, y: 74, size: 11, font: serifItalic, color: primary,
  });
  page.drawText(`Computer-generated certificate. For verification, write to ${CONTACT_EMAIL} quoting the receipt number.`, {
    x: 80, y: 56, size: 7.5, font: sans, color: grey,
  });

  return new NextResponse(Buffer.from(await pdf.save()), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${receiptNo}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
