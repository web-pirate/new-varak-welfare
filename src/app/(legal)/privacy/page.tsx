import type { Metadata } from "next";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <h1 className="font-heading text-4xl mb-8">Privacy Policy</h1>
      <div className="prose prose-neutral max-w-none space-y-6 text-muted-foreground">
        <p>Last updated: March 2026</p>
        <h2 className="font-heading text-xl text-foreground">1. Information We Collect</h2>
        <p>We collect personal information including name, email, phone number, and payment details when you create an account, donate, or start a fundraiser.</p>
        <h2 className="font-heading text-xl text-foreground">2. How We Use Information</h2>
        <p>Your information is used to process donations, verify campaigns, issue receipts, and communicate platform updates. We never sell or share your data with third parties for marketing.</p>
        <p>Your phone number and email are used only to contact you about your donation and updates about campaigns you supported. We do not make sales or fundraising calls. If you give your PAN for an 80G receipt, it is used only for that receipt and tax records, and is never shown publicly.</p>
        <h2 className="font-heading text-xl text-foreground">3. Data Security</h2>
        <p>We use industry-standard encryption (SSL/TLS) and secure payment gateways (Razorpay/Stripe) to protect your data.</p>
        <h2 className="font-heading text-xl text-foreground">4. Your Rights</h2>
        <p>You have the right to access, correct, or delete your personal data. Contact <a href={CONTACT_MAILTO} className="underline">{CONTACT_EMAIL}</a> for requests.</p>
      </div>
    </div>
  );
}
