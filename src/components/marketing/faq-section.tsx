"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Shield, Lock, FileText, BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { DUMMY_STATS } from "@/lib/dummy-stats";
import { NGO_80G_NO, NGO_DARPAN_ID, NGO_PAN, NGO_REG_NO } from "@/lib/contact";

const faqs = [
  {
    question: "Is Varak genuine? Can I trust this platform?",
    answer:
      `Absolutely. Varak Cancer Welfare Society is a registered non-profit organization, registered as Varak Welfare Society (Reg. No. ${NGO_REG_NO}, NGO Darpan ID ${NGO_DARPAN_ID}, PAN ${NGO_PAN}). We operate with full transparency — every campaign undergoes 3-tier verification (team review, admin audit, hospital confirmation), all fund transfers are tracked and reported, and our financials are audited annually. We partner with leading hospitals across India and process payments through Razorpay's secure payment gateway. Over ${DUMMY_STATS.donors} donors have trusted us with their contributions.`,
  },
  {
    question: "How is my money used? Where exactly does it go?",
    answer:
      "100% of your donation goes directly to the patient's treatment. Here's the fund flow: (1) Your donation is received via Razorpay's secure gateway, (2) Funds are held in a dedicated escrow-like campaign account, (3) Upon withdrawal request, our team verifies with the treating hospital, (4) Funds are transferred directly to the hospital or patient's verified bank account within 24-48 hours. Varak is a non-profit society and never deducts anything from your donation, and there is no tip or platform charge at checkout.",
  },
  {
    question: "How does Varak ensure 0% platform fee?",
    answer:
      "Varak is a non-profit society, not a company. We don't charge a platform fee, and there is no tip or add-on at checkout. The amount you choose is the amount you pay, and every rupee of it goes to the campaign beneficiary (payment gateway charges, if any, are not taken from your donation).",
  },
  {
    question: "How are campaigns verified?",
    answer:
      "Every campaign goes through a 3-tier verification process: (1) Our team reviews documents, (2) Admin verification of medical records, (3) Hospital verification of the patient and treatment plan. Only fully verified campaigns get the 'Verified' badge.",
  },
  {
    question: "Can I get tax benefits for my donation?",
    answer:
      `Yes! Donations made through Varak are eligible for tax deduction under Section 80G of the Income Tax Act (80G Unique Registration No. ${NGO_80G_NO}). You can download your donation receipt, with all the details needed to claim the deduction, from your dashboard under Past Donations. Sign in before you donate so the receipt is saved to your account.`,
  },
  {
    question: "How quickly are funds transferred?",
    answer:
      "Once a withdrawal is requested and approved, funds are transferred directly to the hospital or patient's bank account within 24-48 business hours.",
  },
  {
    question: "What cancer types do you support?",
    answer:
      "We support fundraising for 24+ cancer types including Breast Cancer, Blood Cancer, Lung Cancer, Brain Cancer, and many more. Each represented by its unique awareness ribbon color.",
  },
  {
    question: "How do I start a fundraiser?",
    answer:
      "Starting a fundraiser takes just 5 minutes. Click 'Start a Fundraiser', fill in the patient details, upload medical documents, set your goal amount, and share your story. Our team will review and approve your campaign within 24 hours.",
  },
];

const trustBadges = [
  { icon: Shield, text: "Razorpay Secured" },
  { icon: Lock, text: "SSL Encrypted" },
  { icon: FileText, text: "80G Certified" },
  { icon: BadgeCheck, text: "Registered NGO" },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="relative py-24 bg-varak-cream overflow-hidden">
      <div className="section-divider absolute top-0 left-0 right-0" />

      <div className="ambient-orb absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl from-varak-warm-wash/8 to-transparent" />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="inline-block text-xs font-semibold text-varak-pink uppercase tracking-[0.2em] mb-3">
            Questions?
          </span>
          <h2 className="font-heading text-3xl md:text-[2.75rem] leading-tight tracking-tight">
            Frequently Asked{" "}
            <span className="text-gradient-primary">Questions</span>
          </h2>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                "rounded-none overflow-hidden transition-all duration-300",
                openIndex === i
                  ? "bg-white border border-varak-primary/10 shadow-[0_4px_20px_rgba(194,85,58,0.06)]"
                  : "bg-white/60 border border-border/40 hover:bg-white hover:border-border/60"
              )}
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left transition-colors"
              >
                <span className={cn(
                  "font-medium pr-4 transition-colors",
                  openIndex === i ? "text-varak-primary" : "text-foreground"
                )}>
                  {faq.question}
                </span>
                <div className={cn(
                  "w-7 h-7 rounded-none flex items-center justify-center flex-shrink-0 transition-all duration-300",
                  openIndex === i ? "bg-varak-primary/10 rotate-180" : "bg-muted"
                )}>
                  <ChevronDown className={cn(
                    "h-4 w-4 transition-colors",
                    openIndex === i ? "text-varak-primary" : "text-muted-foreground"
                  )} />
                </div>
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        {/* Trust badge strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-wrap justify-center gap-6 mt-12 pt-8 border-t border-border/40"
        >
          {trustBadges.map((badge) => (
            <div key={badge.text} className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="w-8 h-8 rounded-none bg-white border border-border/40 flex items-center justify-center">
                <badge.icon className="h-4 w-4 text-varak-primary/60" />
              </div>
              <span className="text-xs font-medium">{badge.text}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
