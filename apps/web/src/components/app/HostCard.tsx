"use client";

import React from "react";
import Image from "next/image";
import Link from "@/components/locale-link";
import { BadgeCheck, Star } from "lucide-react";
import type { Host } from "@/lib/api/types";
import { ageFromBirthYear } from "@/lib/booking-rules";
import { formatMoney, fromPrice } from "@/lib/pricing";
import { useTariff } from "@/lib/tariff";
import { cityName, languageName } from "@/lib/geo";
import { useAppT } from "@/lib/i18n-app";

export default function HostCard({ host }: { host: Host }) {
  const { t, locale } = useAppT();
  const from = fromPrice(useTariff());
  return (
    <li className="group flex flex-col">
      <Link href={`/hosts/${host.id}`} className="relative block aspect-[4/5] overflow-hidden rounded-[24px] text-white">
        <Image
          src={host.photoUrl}
          alt={`${host.firstName} ${host.lastName}`}
          fill
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 90vw"
          className="object-cover object-[center_22%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <span className="glass absolute top-3 right-3 rounded-full px-3.5 py-1.5 text-sm font-semibold tabular-nums">
          {t.common.priceFrom(formatMoney(from.tourUsd, from, locale))}
        </span>
        {host.isActiveNow && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-sun text-ink px-3 py-1.5 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-ink" aria-hidden />
            {t.common.activeNow}
          </span>
        )}
        <span className="glass absolute left-3 right-3 bottom-3 rounded-[18px] px-4 py-3 flex items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 font-display font-bold text-xl leading-tight">
              <span className="truncate">
                {host.firstName}, {ageFromBirthYear(host.birthYear)}
              </span>
              {host.verification === "verified" && (
                <BadgeCheck className="w-5 h-5 shrink-0 text-sun" aria-label={t.common.verified} />
              )}
            </span>
            <span className="block text-sm text-white/90 truncate">
              {cityName(host.city, locale)}
            </span>
          </span>
          {host.reviewsCount > 0 && (
            <span className="shrink-0 inline-flex items-center gap-1 text-sm font-semibold tabular-nums">
              <Star className="w-4 h-4 fill-sun text-sun" aria-hidden />
              {host.rating.toFixed(1)}
            </span>
          )}
        </span>
      </Link>
      <p className="mt-4 text-ink leading-snug line-clamp-2">{host.bio}</p>
      <p className="mt-2 text-sm text-muted">
        {host.languages.map((l) => languageName(l.code)).join(", ")}
      </p>
      <p className="mt-1 text-sm text-muted">{t.common.respondsIn(host.responseMinutes)}</p>
    </li>
  );
}
