"use client";

import React, { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "@/components/locale-link";
import { useParams } from "@/lib/nav";
import { ArrowLeft, BadgeCheck, Lock, MapPin } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import { Empty, Panel, Skeleton, Stars } from "@/components/app/ui";
import { api, type Host, type Review } from "@/lib/api";
import { ageFromBirthYear } from "@/lib/booking-rules";
import { DURATIONS, MAX_GROUP, formatUsd, quote } from "@/lib/pricing";
import { cityName, cityRegion, languageName } from "@/lib/geo";
import { useAppT } from "@/lib/i18n-app";

function HostProfilePageInner() {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useAppT();
  const [host, setHost] = useState<Host | null | undefined>(undefined);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    api.getHost(id).then(setHost).catch(() => setHost(null));
    api.listReviews(id).then(setReviews).catch(() => setReviews([]));
  }, [id]);

  if (host === undefined)
    return (
      <AppShell wide>
        <div className="grid lg:grid-cols-[1fr_420px] gap-10">
          <Skeleton className="h-[520px]" />
          <Skeleton className="h-[520px]" />
        </div>
      </AppShell>
    );

  if (host === null)
    return (
      <AppShell>
        <Empty text={t.host.notFound}>
          <Link href="/hosts" className="font-semibold text-brand hover:underline">{t.search.title}</Link>
        </Empty>
      </AppShell>
    );

  return (
    <AppShell wide>
      <Link href="/hosts" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" aria-hidden /> {t.common.back}
      </Link>

      <div className="mt-6 grid lg:grid-cols-[minmax(0,1fr)_440px] gap-10 items-start">
        <div className="min-w-0 flex flex-col gap-8">
          <div className="grid sm:grid-cols-[240px_1fr] gap-6 items-end">
            <div className="relative aspect-[4/5] rounded-[24px] overflow-hidden">
              <Image src={host.photoUrl} alt={`${host.firstName} ${host.lastName}`} fill priority sizes="240px" className="object-cover object-[center_22%]" />
            </div>
            <div className="min-w-0">
              {host.isActiveNow && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sun text-navy px-3 py-1 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-navy" aria-hidden /> {t.common.activeNow}
                </span>
              )}
              <h1 className="mt-3 font-display font-bold text-[clamp(2.5rem,5vw,4rem)] leading-[0.98] tracking-[-0.035em]">
                {host.firstName} {host.lastName}
              </h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
                <span>{t.common.age(ageFromBirthYear(host.birthYear))}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-4 h-4" aria-hidden />
                  {cityName(host.city, locale)}, {cityRegion(host.city, locale)}
                </span>
                {host.verification === "verified" && (
                  <span className="inline-flex items-center gap-1">
                    <BadgeCheck className="w-4 h-4 text-brand" aria-hidden /> {t.common.verified}
                  </span>
                )}
              </p>
              {host.reviewsCount > 0 && (
                <p className="mt-2 flex items-center gap-2 text-ink">
                  <Stars value={host.rating} /> <span className="font-semibold tabular-nums">{host.rating.toFixed(2)}</span>
                  <span className="text-muted">· {t.common.reviews(host.reviewsCount)}</span>
                </p>
              )}
              <p className="mt-1 text-sm text-muted">{t.common.respondsIn(host.responseMinutes)}</p>
            </div>
          </div>

          <Panel>
            <h2 className="font-display font-bold text-2xl">{t.host.about}</h2>
            <p className="mt-3 text-lg leading-relaxed text-ink max-w-[65ch]">{host.bio}</p>
            {host.interests.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2" aria-label={t.host.interests}>
                {host.interests.map((x) => (
                  <span key={x} className="rounded-full bg-ink/5 px-3 py-1.5 text-sm">{x}</span>
                ))}
              </div>
            )}
            <h3 className="mt-7 font-semibold">{t.host.languages}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {host.languages.map((l) => (
                <li key={l.code} className="rounded-full bg-ink/5 px-3 py-1.5 text-sm">
                  {languageName(l.code)} <span className="text-muted">· {t.levels[l.level]}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 rounded-2xl bg-ink/5 p-4">
              <p className="font-semibold">{t.tourType.walk_only}</p>
              <p className="mt-1 text-sm text-muted">{t.tourTypeNote.walk_only}</p>
            </div>
            <p className="mt-5 text-sm text-muted flex gap-2">
              <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden /> {t.host.contactsHidden}
            </p>
            <p className="mt-2 text-sm text-muted flex gap-2">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden /> {t.host.meeting}
            </p>
          </Panel>

          <Panel>
            <h2 className="font-display font-bold text-2xl">{t.host.priceTable}</h2>
            <p className="mt-2 text-sm text-muted">{t.host.priceTableNote} {t.host.seasonNote}</p>
            <div className="mt-5 overflow-x-auto -mx-2 px-2">
              <table className="w-full min-w-[520px] text-sm tabular-nums">
                <thead>
                  <tr className="text-muted">
                    <th scope="col" className="text-left font-medium py-2 pr-3">{t.host.duration}</th>
                    {Array.from({ length: MAX_GROUP }, (_, i) => (
                      <th key={i} scope="col" className="text-right font-medium py-2 px-2">{t.host.people(i + 1)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DURATIONS.map((d) => (
                    <tr key={d} className="border-t border-line">
                      <th scope="row" className="text-left font-semibold py-2.5 pr-3">{t.common.hours(d)}</th>
                      {Array.from({ length: MAX_GROUP }, (_, i) => (
                        <td key={i} className="text-right py-2.5 px-2">
                          {formatUsd(quote({ durationHours: d, party: { adults: i + 1, children: 0, infants: 0 } }).tourUsd)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel>
            <h2 className="font-display font-bold text-2xl">{t.host.reviewsTitle}</h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-muted">{t.host.noReviews}</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-5">
                {reviews.map((r) => (
                  <li key={r.id} className="border-t border-line pt-4 first:border-0 first:pt-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{r.guestName}</span>
                      <span className="text-sm text-muted tabular-nums">{r.date}</span>
                    </div>
                    <Stars value={r.rating} />
                    <p className="mt-1.5 text-ink leading-relaxed">{r.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="lg:sticky lg:top-28">
          <section className="card rounded-[28px] p-6 md:p-7 flex flex-col gap-4" aria-labelledby="rq-cta">
            <h2 id="rq-cta" className="font-display font-bold text-3xl tracking-[-0.02em] text-balance">
              {t.flow.profileTitle(cityName(host.city, locale))}
            </h2>
            <p className="text-ink leading-relaxed">{t.flow.profileNote(host.firstName)}</p>
            <p className="text-sm text-muted">{t.flow.payNote}</p>
            <Link
              href={`/request/new?city=${host.city}`}
              className="inline-flex items-center justify-center py-3.5 rounded-full bg-sun text-navy font-semibold hover:bg-sun-deep transition-colors"
            >
              {t.flow.profileCta}
            </Link>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

/** useParams() must sit under Suspense with Next 16 cache components. */
export default function HostProfilePage() {
  return (
    <Suspense>
      <HostProfilePageInner />
    </Suspense>
  );
}
