import type { Metadata } from "next";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Careers",
  description: "Join Varak Cancer Welfare Society. Help us fight cancer through technology and compassion.",
};

export default function CareersPage() {
  return (
    <div>
      <section className="py-16 md:py-24 bg-gradient-to-b from-varak-cream to-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-heading text-4xl md:text-5xl mb-6">
            Join Our Mission
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Be part of a team that&apos;s using technology and compassion to
            help cancer patients get the treatment they deserve.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl text-center mb-10">
            Open Positions
          </h2>
          <p className="text-center text-muted-foreground">
            We have no open positions right now.
          </p>
          <p className="text-center text-sm text-muted-foreground mt-8">
            Want to help anyway? Write to us at{" "}
            <a href={CONTACT_MAILTO} className="text-varak-primary hover:underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
