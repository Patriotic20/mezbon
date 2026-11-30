"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "@/components/locale-link";
import { BadgeCheck, Check, X } from "lucide-react";
import RollButton from "@/components/RollButton";
import { Alert, Stars } from "./ui";
import { api, ApiError, type Application, type TourRequest } from "@/lib/api";
import { ageFromBirthYear, rankApplications } from "@/lib/booking-rules";
import { languageName } from "@/lib/geo";
import { formatMoney, formatUzs } from "@/lib/pricing";
import { errorText, useAppT } from "@/lib/i18n-app";

type Ranked = Application & { matches: boolean; rank: number };

/**
 * Hosts who applied to the guest's open request, best first: those meeting the
 * guest's explicit needs (language, optional gender), then by rating.
 * The guest reads each host's description and approves one.
 */
export default function Applicants({ r, onApproved }: { r: TourRequest; onApproved: (r: TourRequest) => void }) {
  const { t, locale } = useAppT();
  const [apps, setApps] = useState<Ranked[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .listApplications(r.id)
      .then((list) => setApps(rankApplications(list, { language: r.language, hostGender: r.hostGender })))
      .catch(() => setApps([]));
  }, [r.id, r.language, r.hostGender]);

  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const iv = window.setInterval(load, 10_000);
    window.addEventListener("mezbon-data-change", load);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(iv);
      window.removeEventListener("mezbon-data-change", load);
    };
  }, [load, r.applicationsCount]);

  const approve = async (a: Ranked) => {
    setBusy(true);
    setError(null);
    try {
      onApproved(await api.approveApplication(r.id, a.id));
    } catch (e) {
      setError(errorText(t, e instanceof ApiError ? e.code : ""));
      setBusy(false);
      load();
    }
  };

  if (!apps || apps.length === 0) return null;
  const someMismatch = apps.some((a) => !a.matches);
  const lang = languageName(r.language);

  return (
    <section aria-labelledby="apps-title" className="flex flex-col gap-4">
      <header>
        <h2 id="apps-title" className="font-display font-bold text-2xl md:text-3xl tracking-[-0.02em]">
          {t.flow.applicants(apps.length)}
        </h2>
        <p className="mt-1 text-sm text-muted">{someMismatch || r.hostGender ? t.flow.rankedByMatch : t.flow.rankedByRating}</p>
      </header>
      {error && <Alert tone="warn">{error}</Alert>}

      <ol className="flex flex-col gap-4">
        {apps.map((a) => {
          const h = a.host;
          const expanded = open === a.id;
          const speaks = h.languages.find((l) => l.code === r.language);
          const top = a.matches && a.rank <= 3 && apps.length > 1;
          return (
            <li key={a.id} className={`card rounded-[24px] p-5 md:p-6 ${a.rank === 1 && a.matches ? "ring-2 ring-brand/60" : ""}`}>
              <div className="flex gap-4">
                <Link href={`/hosts/${h.id}`} className="relative w-20 h-20 md:w-24 md:h-24 rounded-[20px] overflow-hidden shrink-0 bg-ink/5">
                  <Image src={h.photoUrl} alt={`${h.firstName} ${h.lastName}`} fill sizes="96px" className="object-cover object-top" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {top && (
                      <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-brand text-white text-xs font-bold tabular-nums">
                        {t.flow.top} {a.rank}
                      </span>
                    )}
                    <Link href={`/hosts/${h.id}`} className="font-display font-bold text-xl md:text-2xl tracking-[-0.02em] hover:underline">
                      {h.firstName} {h.lastName}
                    </Link>
                    {h.verification === "verified" && <BadgeCheck className="w-5 h-5 text-brand" aria-label={t.common.verified} />}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5 text-ink">
                      <Stars value={h.rating} /> <span className="font-semibold tabular-nums">{h.rating.toFixed(1)}</span>
                    </span>
                    <span>{t.common.reviews(h.reviewsCount)}</span>
                    <span>{t.common.age(ageFromBirthYear(h.birthYear))}</span>
                  </p>
                  <p className={`mt-2 inline-flex items-center gap-1.5 text-sm font-semibold ${speaks ? "text-[#0F6B42]" : "text-[#9A3412]"}`}>
                    {speaks ? <Check className="w-4 h-4" aria-hidden /> : <X className="w-4 h-4" aria-hidden />}
                    {speaks ? `${t.flow.speaks(lang)} · ${t.levels[speaks.level]}` : t.flow.noLang(lang)}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-xs text-muted">{t.flow.price}</p>
                  <p className="font-display font-bold text-2xl">{formatMoney(a.price.totalUsd, a.price, locale)}</p>
                  {a.price.tariff === "foreign" && <p className="text-xs text-muted">≈ {formatUzs(a.price.totalUzs, locale)}</p>}
                </div>
              </div>

              {a.message && (
                <blockquote className="mt-4 rounded-2xl bg-surface px-4 py-3 text-ink">
                  <span className="block text-xs font-semibold text-muted mb-1">{t.flow.hostMessage}</span>
                  {a.message}
                </blockquote>
              )}

              <div className="mt-4">
                <p className={`text-ink leading-relaxed ${expanded ? "" : "line-clamp-3"}`}>{h.bio}</p>
                {expanded && h.interests.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {h.interests.map((i) => (
                      <li key={i} className="px-3 py-1 rounded-full bg-ink/5 text-sm">{i}</li>
                    ))}
                  </ul>
                )}
                {expanded && (
                  <p className="mt-3 text-sm text-muted">
                    {h.languages.map((l) => `${languageName(l.code)} (${t.levels[l.level]})`).join(" · ")}
                  </p>
                )}
                <button type="button" onClick={() => setOpen(expanded ? null : a.id)} className="mt-2 text-sm font-semibold text-brand hover:underline cursor-pointer" aria-expanded={expanded}>
                  {expanded ? t.flow.readLess : t.flow.readMore}
                </button>
              </div>

              <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center gap-3">
                {confirming === a.id ? (
                  <>
                    <RollButton onClick={() => approve(a)} className={busy ? "opacity-50 pointer-events-none" : ""}>
                      {t.flow.approveConfirm}
                    </RollButton>
                    <button type="button" onClick={() => setConfirming(null)} className="h-11 px-5 rounded-full bg-ink/5 font-semibold cursor-pointer">
                      {t.common.back}
                    </button>
                    <p className="basis-full text-xs text-muted">{t.flow.approveNote}</p>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirming(a.id)}
                    className="h-11 px-6 rounded-full bg-brand text-white font-semibold hover:bg-brand-deep transition-colors cursor-pointer"
                  >
                    {t.flow.approve}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
