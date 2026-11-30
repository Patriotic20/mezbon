"use client";

import React from "react";
import { useLanguage } from "@/context/LanguageContext";
import { localizeCityName } from "@/lib/i18n";
import { GuestNote } from "@/lib/guest-notes";

// Pages of a guestbook laid on top of each other, each at its own slight angle.
const TILTS = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3", "-rotate-2"];
const SHIFTS = ["", "md:translate-y-10", "md:-translate-y-4", "md:translate-y-6", ""];

export default function GuestNotes({ notes }: { notes: GuestNote[] }) {
  const { locale, t } = useLanguage();
  if (notes.length === 0) return null;

  return (
    <section className="bg-brand text-white py-24 md:py-32 overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-6 md:px-10">
        <h2 className="font-gate font-semibold text-lime text-[clamp(2.5rem,5vw,4.5rem)] leading-none tracking-[-0.01em]">
          {t.home.guestbookHeading}
        </h2>
        <ul className="mt-14 grid gap-8 md:gap-0 md:grid-cols-3 md:-space-x-6">
          {notes.slice(0, 5).map((n, i) => (
            <li
              key={n.id}
              className={`relative bg-white text-navy rounded-[24px] p-7 md:p-8 shadow-[0_18px_40px_rgb(10_22_48/0.35)] transition-transform duration-300 hover:rotate-0 hover:z-10 ${TILTS[i % TILTS.length]} ${SHIFTS[i % SHIFTS.length]}`}
            >
              <blockquote className="text-lg leading-relaxed line-clamp-4">
                “{n.quote}”
              </blockquote>
              <footer className="mt-6 flex items-center justify-between gap-3">
                <span className="text-sm">
                  <span className="font-semibold">{n.name}</span>
                  <span className="text-ink-soft">, {n.from}</span>
                </span>
                <span className="rounded-full bg-lake text-white px-3 py-1 text-xs font-semibold">
                  {localizeCityName(n.city, locale)}
                </span>
              </footer>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
