"use client";

import { motion } from "framer-motion";
import { IndianRupee, Users, Megaphone, BadgeCheck } from "lucide-react";
import { DUMMY_STATS } from "@/lib/dummy-stats";

const stats = [
  { icon: IndianRupee, label: "Funds Raised", display: DUMMY_STATS.raised },
  { icon: Users, label: "Generous Donors", display: DUMMY_STATS.donors },
  { icon: Megaphone, label: "Campaigns Funded", display: DUMMY_STATS.campaigns },
  { icon: BadgeCheck, label: "Platform Fee", display: "0%" },
];

export function ImpactCounterStrip() {
  return (
    <section className="relative py-14 bg-gradient-to-br from-[#1a1a1a] via-[#2d1f1a] to-[#1a1a1a] overflow-hidden">
      {/* Subtle grain */}
      <div className="grain-overlay absolute inset-0 pointer-events-none opacity-50" />

      {/* Ambient ribbon color accents */}
      <div className="ambient-orb absolute -top-20 -left-20 w-[300px] h-[300px] bg-gradient-to-br from-varak-primary/15 to-transparent" />
      <div className="ambient-orb absolute -bottom-20 -right-20 w-[300px] h-[300px] bg-gradient-to-br from-varak-pink/10 to-transparent" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-4">
          {stats.map((stat, i) => {
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white/10 mb-3">
                  <stat.icon className="h-5 w-5 text-varak-warm-wash" />
                </div>
                <div className="text-3xl md:text-4xl font-heading text-white tracking-tight mb-1 tabular-nums">{stat.display}</div>
                <div className="text-xs text-white/70 font-medium uppercase tracking-[0.15em]">
                  {stat.label}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
