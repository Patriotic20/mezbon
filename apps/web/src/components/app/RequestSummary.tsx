"use client";

import React from "react";
import Image from "next/image";
import Link from "@/components/locale-link";
import type { TourRequest } from "@/lib/api/types";
import { formatHostMoney, formatMoney } from "@/lib/pricing";
import { cityName } from "@/lib/geo";
import { useAppT } from "@/lib/i18n-app";
import { Countdown, StatusPill } from "./ui";

const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const UZ_DAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

/** "1-dekabr, seshanba, 10:00" in Uzbek; browsers ship no reliable uz locale data. */
export function formatTourDate(date: string, time: string, locale: string): string {
  if (locale === "uz") {
    const [, m, d] = date.split("-").map(Number);
    const dow = new Date(`${date}T12:00:00+05:00`).getUTCDay();
    return `${d}-${UZ_MONTHS[m - 1]}, ${UZ_DAYS[dow]}, ${time}`;
  }
  const d = new Date(`${date}T${time}:00+05:00`);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale === "ru" ? "ru-RU" : "uz-UZ", {
    weekday: "short",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tashkent",
  }).format(d);
}

/** Row in "My trips": who, when, status, countdown while pending. */
export default function RequestSummary({ r, href, perspective }: { r: TourRequest; href: string; perspective: "guest" | "host" }) {
  const { t, locale } = useAppT();
  const people = r.party.adults + r.party.children + r.party.infants;
  return (
    <li>
      <Link href={href} className="card rounded-[22px] p-4 md:p-5 flex items-center gap-4 hover:bg-ink/10 transition-colors">
        <span className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-ink/5">
          {perspective === "guest" && r.hostPhotoUrl && <Image src={r.hostPhotoUrl} alt="" fill sizes="64px" className="object-cover object-top" />}
          {perspective === "guest" && !r.hostPhotoUrl && (
            <span className="absolute inset-0 grid place-items-center bg-brand text-white font-display font-bold text-xl tabular-nums">{r.applicationsCount}</span>
          )}
          {perspective === "host" && (
            <span className="absolute inset-0 grid place-items-center font-display font-bold text-2xl">{r.guestName.slice(0, 1)}</span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-lg truncate">{perspective === "guest" ? (r.hostName ?? cityName(r.city, locale)) : r.guestName}</span>
            <StatusPill status={r.status} />
          </span>
          <span className="block text-sm text-muted mt-0.5">
            {cityName(r.city, locale)} · {formatTourDate(r.date, r.startTime, locale)} · {t.common.hours(r.durationHours)} · {people}×
          </span>
          {r.status === "pending" && (
            <span className="block text-sm text-brand mt-0.5">
              {perspective === "guest" && r.applicationsCount > 0 ? (
                t.flow.applicants(r.applicationsCount)
              ) : (
                <>
                  {t.trips.respondBy}: <Countdown to={r.respondBy} /> {t.trips.timeLeft}
                </>
              )}
            </span>
          )}
        </span>
        <span className="text-right shrink-0 tabular-nums">
          <span className="block font-bold">{perspective === "guest" ? formatMoney(r.price.totalUsd, r.price, locale) : formatHostMoney(r.price.hostUsd, r.price, locale)}</span>
        </span>
      </Link>
    </li>
  );
}
