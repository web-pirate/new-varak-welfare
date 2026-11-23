"use client";

import { useEffect, useRef } from "react";

type Card = {
  key: string;
  title: string;
  stat: string;
  line: string;
  bg: [string, string];
  ink: string;
  accent: string;
};

// India figures: GLOBOCAN 2022 (IARC/WHO). Rounded; colorectal and leukaemia vary by source, so kept conservative.
const CARDS: Card[] = [
  { key: "breast", title: "Breast Cancer", stat: "1.9 lakh", line: "NEW CASES IN INDIA EVERY YEAR", bg: ["#FCD9E8", "#F5A3C4"], ink: "#4A1442", accent: "#E8618C" },
  { key: "lung", title: "Lung Cancer", stat: "~82,000", line: "NEW CASES IN INDIA EVERY YEAR", bg: ["#DCE7FF", "#A9C3F5"], ink: "#14306B", accent: "#3F6FD8" },
  { key: "colorectal", title: "Colorectal Cancer", stat: "60,000+", line: "NEW CASES IN INDIA EVERY YEAR", bg: ["#E4DEFF", "#B6A8F2"], ink: "#1B1B5E", accent: "#6C63D6" },
  { key: "blood", title: "Blood Cancer", stat: "~50,000", line: "LEUKAEMIA CASES A YEAR IN INDIA", bg: ["#FFDCD6", "#F4A59A"], ink: "#7A1410", accent: "#D93A32" },
];

function Ribbon({ color, w = 22 }: { color: string; w?: number }) {
  return (
    <g fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 -70 C -42 -70 -46 -18 0 38 C 46 -18 42 -70 0 -70 Z" />
      <path d="M0 38 L -40 112" />
      <path d="M0 38 L 40 112" />
    </g>
  );
}

function CardSvg({ c }: { c: Card }) {
  const id = `aw-${c.key}`;
  return (
    <svg viewBox="0 0 240 420" role="img" aria-label={`${c.title}: about ${c.stat} new cases in India every year`} className="w-full h-auto block">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.bg[0]} />
          <stop offset="1" stopColor={c.bg[1]} />
        </linearGradient>
        <clipPath id={`${id}-clip`}><rect width="240" height="420" rx="22" /></clipPath>
        <clipPath id={`${id}-photo`}><rect x="24" y="98" width="192" height="282" rx="16" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect width="240" height="420" fill={`url(#${id}-bg)`} />

        {/* title + real fact */}
        <text x="120" y="38" textAnchor="middle" fontSize="21" fill={c.ink} style={{ fontFamily: "var(--font-heading), serif", fontWeight: 600 }}>{c.title}</text>
        <text x="120" y="68" textAnchor="middle" fontSize="20" fill={c.accent} style={{ fontFamily: "var(--font-heading), serif", fontWeight: 700 }}>{c.stat}</text>
        <text x="120" y="83" textAnchor="middle" fontSize="8" letterSpacing="0.9" fill={c.ink} opacity="0.75">{c.line}</text>

        {/* stock photo in a white frame */}
        <rect x="20" y="94" width="200" height="290" rx="20" fill="#fff" />
        <image href={`/awareness/${c.key}.webp`} x="24" y="98" width="192" height="282" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-photo)`} />

        {/* awareness ribbon badge */}
        <circle cx="120" cy="384" r="19" fill="#fff" />
        <g transform="translate(120 380.5) scale(0.16)"><Ribbon color={c.accent} w={26} /></g>

        <rect y="402" width="240" height="18" fill={c.ink} opacity="0.1" />
        <text x="120" y="414" textAnchor="middle" fontSize="7.5" letterSpacing="0.4" fill={c.ink} opacity="0.8">Source: GLOBOCAN 2022 (IARC / WHO)</text>
      </g>
    </svg>
  );
}

/** Horizontal, scroll-snap row of awareness cards that advances on its own and wraps around. */
export function AwarenessCards({ className }: { className?: string }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = rowRef.current;
      if (!el || paused.current) return;
      const step = (el.firstElementChild as HTMLElement).offsetWidth + 16;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + step, behavior: "smooth" });
    }, 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      ref={rowRef}
      className={`flex gap-4 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className ?? ""}`}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      {CARDS.map((c) => (
        <div key={c.key} className="snap-start shrink-0 w-[190px] rounded-[22px] shadow-[0_12px_32px_-12px_rgba(90,40,28,0.35)]">
          <CardSvg c={c} />
        </div>
      ))}
    </div>
  );
}
