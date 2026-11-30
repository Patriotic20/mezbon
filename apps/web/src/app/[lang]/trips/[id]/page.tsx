"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "@/components/locale-link";
import { useParams, useRouter } from "@/lib/nav";
import { ArrowLeft, Check, MapPin, Phone } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import Applicants from "@/components/app/Applicants";
import Chat from "@/components/app/Chat";
import HostCard from "@/components/app/HostCard";
import RollButton from "@/components/RollButton";
import { formatTourDate } from "@/components/app/RequestSummary";
import { Alert, Countdown, Empty, Panel, RatingInput, Skeleton, Stars, StatusPill, inputCls, useNow } from "@/components/app/ui";
import { api, ApiError, type Host, type TourRequest } from "@/lib/api";
import { useSession } from "@/context/SessionContext";
import { cancellationOutcome, guestCancellationCase, tourEnd } from "@/lib/booking-rules";
import { cityName, languageName } from "@/lib/geo";
import { formatMoney, formatUzs } from "@/lib/pricing";
import { errorText, useAppT } from "@/lib/i18n-app";

function stepIndex(r: TourRequest, now: number): number {
  if (r.status === "pending") return 0;
  if (r.status === "completed") return 3;
  if (r.status === "confirmed" || r.status === "disputed") {
    return now >= new Date(`${r.date}T${r.startTime}:00+05:00`).getTime() ? 2 : 1;
  }
  return 0;
}

function TripDetailPageInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useAppT();
  const { me, ready } = useSession();
  const [r, setR] = useState<TourRequest | null | undefined>(undefined);
  const [similar, setSimilar] = useState<Host[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");
  const [complaint, setComplaint] = useState("");
  const [showComplaint, setShowComplaint] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const now = useNow(15_000);

  const load = useCallback(() => {
    api.getRequest(id).then(setR).catch(() => setR(null));
  }, [id]);

  useEffect(() => {
    if (!ready) return;
    if (!me) {
      router.replace(`/auth/login?next=/trips/${id}`);
      return;
    }
    load();
    const iv = window.setInterval(load, 10_000);
    window.addEventListener("mezbon-data-change", load);
    return () => {
      window.clearInterval(iv);
      window.removeEventListener("mezbon-data-change", load);
    };
  }, [ready, me, id, load, router]);

  useEffect(() => {
    if (r && (r.status === "rejected" || r.status === "expired")) api.similarHosts(r.id).then(setSimilar).catch(() => {});
  }, [r]);

  const act = async (fn: () => Promise<TourRequest>, done?: string) => {
    setError(null);
    try {
      setR(await fn());
      if (done) setFlash(done);
    } catch (e) {
      setError(errorText(t, e instanceof ApiError ? e.code : ""));
    }
  };

  if (r === undefined)
    return (
      <AppShell>
        <Skeleton className="h-40" />
        <Skeleton className="h-80 mt-6" />
      </AppShell>
    );
  if (r === null)
    return (
      <AppShell>
        <Empty text={t.request.notFound}>
          <Link href="/trips" className="font-semibold text-brand hover:underline">{t.trips.title}</Link>
        </Empty>
      </AppShell>
    );

  const step = stepIndex(r, now);
  const ended = tourEnd(r.date, r.startTime, r.durationHours).getTime() <= now;
  const cancelCase = r.status === "confirmed" ? guestCancellationCase(r, new Date(now)) : null;
  const lateRefund = cancelCase === "guest_late" ? cancellationOutcome(r, "guest_late").refundUsd : null;
  const people = [
    t.booking.adultsLine(r.party.adults),
    r.party.children ? t.booking.childrenLine(r.party.children) : "",
    r.party.infants ? t.booking.infantsLine(r.party.infants) : "",
  ].filter(Boolean).join(", ");

  return (
    <AppShell>
      <Link href="/trips" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" aria-hidden /> {t.trips.title}
      </Link>

      <header className="mt-6 flex items-center gap-5">
        {r.hostId && r.hostPhotoUrl ? (
          <Link href={`/hosts/${r.hostId}`} className="relative w-20 h-20 rounded-[22px] overflow-hidden shrink-0">
            <Image src={r.hostPhotoUrl} alt={r.hostName ?? ""} fill sizes="80px" className="object-cover object-top" />
          </Link>
        ) : (
          <span className="w-20 h-20 rounded-[22px] shrink-0 grid place-items-center bg-brand text-white" aria-hidden>
            <MapPin className="w-8 h-8" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="font-display font-bold text-[clamp(2rem,4vw,3rem)] leading-none tracking-[-0.03em]">{r.hostName ?? cityName(r.city, locale)}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-3 text-ink">
            <StatusPill status={r.status} />
            <span>{r.hostName ? `${cityName(r.city, locale)} · ` : ""}{formatTourDate(r.date, r.startTime, locale)}</span>
          </p>
        </div>
      </header>

      <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Progress">
        {t.request.steps.map((label, i) => (
          <li key={label} className="flex flex-col gap-2">
            <span className={`h-1.5 rounded-full ${i <= step && !["rejected", "expired", "cancelled_by_guest", "cancelled_by_host"].includes(r.status) ? "bg-sun" : "bg-ink/15"}`} />
            <span className={`text-xs md:text-sm ${i === step ? "font-semibold" : "text-muted"}`}>{label}</span>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          {flash && <Alert>{flash}</Alert>}
          {error && <Alert tone="warn">{error}</Alert>}

          {r.status === "pending" && (
            <Panel>
              <h2 className="font-display font-bold text-2xl">{t.flow.waiting}</h2>
              {new Date(r.respondBy).getTime() > now && (
                <p className="mt-3 text-sm text-muted">
                  {t.flow.applyBy}: <span className="font-display font-bold text-3xl text-brand align-middle tabular-nums"><Countdown to={r.respondBy} /></span>
                </p>
              )}
              <p className="mt-3 text-ink">{t.flow.waitingNote(cityName(r.city, locale))}</p>
              <p className="mt-2 text-sm text-muted">{t.flow.payNote}</p>
              <div className="mt-5">
                {confirmCancel ? (
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => act(() => api.cancelRequest(r.id))} className="h-11 px-5 rounded-full bg-brand text-white font-semibold cursor-pointer">{t.request.confirmCancel}</button>
                    <button type="button" onClick={() => setConfirmCancel(false)} className="h-11 px-5 rounded-full bg-ink/5 font-semibold cursor-pointer">{t.common.back}</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmCancel(true)} className="font-semibold text-muted hover:text-ink underline cursor-pointer">{t.request.cancel}</button>
                )}
              </div>
            </Panel>
          )}

          {r.status === "pending" && <Applicants r={r} onApproved={setR} />}

          {(r.status === "rejected" || r.status === "expired") && (
            <Panel>
              <p className="text-ink">{r.status === "rejected" ? t.request.rejectedNote : r.applicationsCount === 0 ? t.flow.noApplicants : t.flow.notApproved}</p>
              <Link href={`/request/new?city=${r.city}`} className="mt-4 inline-flex items-center h-11 px-5 rounded-full bg-sun text-navy font-semibold">{t.flow.newRequest}</Link>
              {similar.length > 0 && (
                <ul className="mt-6 grid sm:grid-cols-3 gap-5">
                  {similar.map((h) => <HostCard key={h.id} host={h} />)}
                </ul>
              )}
            </Panel>
          )}

          {(r.status === "confirmed" || r.status === "completed" || r.status === "disputed") && r.contacts && (
            <Panel>
              {r.status === "confirmed" && <p className="text-ink flex items-center gap-2"><Check className="w-5 h-5 text-brand" aria-hidden /> {t.request.confirmedNote}</p>}
              <h2 className="mt-4 font-display font-bold text-2xl">{t.request.contacts}</h2>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                <dt className="text-muted">{t.request.phone}</dt>
                <dd>
                  <a href={`tel:${r.contacts.hostPhone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 font-semibold hover:underline select-all">
                    <Phone className="w-4 h-4" aria-hidden /> {r.contacts.hostPhone}
                  </a>
                </dd>
                {r.contacts.hostSocials.telegram && (<><dt className="text-muted">Telegram</dt><dd className="select-all">{r.contacts.hostSocials.telegram}</dd></>)}
                {r.contacts.hostSocials.instagram && (<><dt className="text-muted">Instagram</dt><dd className="select-all">{r.contacts.hostSocials.instagram}</dd></>)}
                {r.contacts.hostSocials.whatsapp && (<><dt className="text-muted">WhatsApp</dt><dd className="select-all">{r.contacts.hostSocials.whatsapp}</dd></>)}
              </dl>
            </Panel>
          )}

          {r.status === "confirmed" && ended && (
            <Panel>
              <h2 className="font-display font-bold text-2xl">{t.request.tourDone}</h2>
              <p className="mt-2 text-ink">{t.request.tourDoneNote}</p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <RollButton onClick={() => act(() => api.confirmTourCompleted(r.id))}>{t.request.confirmDone}</RollButton>
                <button type="button" onClick={() => setShowComplaint(true)} className="font-semibold text-muted hover:text-ink underline cursor-pointer">{t.request.complain}</button>
              </div>
            </Panel>
          )}

          {r.status === "confirmed" && !ended && (
            <Panel>
              <p className="text-sm text-muted">
                {cancelCase === "guest_early" ? t.request.cancelPolicyEarly : t.request.cancelPolicyLate(formatMoney(lateRefund ?? 0, r.price, locale))}
              </p>
              <div className="mt-4">
                {confirmCancel ? (
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => act(() => api.cancelRequest(r.id))} className="h-11 px-5 rounded-full bg-brand text-white font-semibold cursor-pointer">{t.request.confirmCancel}</button>
                    <button type="button" onClick={() => setConfirmCancel(false)} className="h-11 px-5 rounded-full bg-ink/5 font-semibold cursor-pointer">{t.common.back}</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmCancel(true)} className="font-semibold text-muted hover:text-ink underline cursor-pointer">{t.request.cancelConfirmed}</button>
                )}
              </div>
            </Panel>
          )}

          {r.status === "completed" && (
            <Panel>
              {r.review ? (
                <>
                  <h2 className="font-display font-bold text-2xl">{t.request.yourReview}</h2>
                  <div className="mt-2"><Stars value={r.review.rating} size="w-5 h-5" /></div>
                  {r.review.text && <p className="mt-2 text-ink">{r.review.text}</p>}
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    act(() => api.reviewRequest(r.id, rating, review.trim()));
                  }}
                >
                  <h2 className="font-display font-bold text-2xl">{t.request.rate}</h2>
                  <div className="mt-3"><RatingInput value={rating} onChange={setRating} /></div>
                  <textarea aria-label={t.request.reviewPlaceholder} rows={3} value={review} onChange={(e) => setReview(e.target.value)} placeholder={t.request.reviewPlaceholder} className={`${inputCls} h-auto py-3 mt-3 resize-y`} />
                  <div className="mt-4"><RollButton type="submit">{t.request.sendReview}</RollButton></div>
                </form>
              )}

            </Panel>
          )}

          {showComplaint && r.status !== "disputed" && (
            <Panel>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (complaint.trim()) act(() => api.complain(r.id, complaint.trim()), t.request.complainSent);
                }}
              >
                <h2 className="font-display font-bold text-2xl">{t.request.complain}</h2>
                <textarea aria-label={t.request.complain} rows={4} value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder={t.request.complainPlaceholder} className={`${inputCls} h-auto py-3 mt-3 resize-y`} />
                <div className="mt-4 flex gap-3">
                  <button type="submit" className="h-11 px-5 rounded-full bg-sun text-navy font-semibold cursor-pointer">{t.common.send}</button>
                  <button type="button" onClick={() => setShowComplaint(false)} className="h-11 px-5 rounded-full bg-ink/5 font-semibold cursor-pointer">{t.common.cancel}</button>
                </div>
              </form>
            </Panel>
          )}

          {r.status === "disputed" && <Alert>{t.request.complainSent}</Alert>}
          {r.refundUsd !== undefined && r.refundUsd > 0 && <Alert>{t.request.refunded(formatMoney(r.refundUsd, r.price, locale))}</Alert>}

          {r.hostId && <Chat requestId={r.id} me="guest" open={["confirmed", "completed", "disputed"].includes(r.status)} />}
        </div>

        <aside className="flex flex-col gap-6">
          <Panel>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 text-sm">
              <dt className="text-muted">{t.flow.languageLabel}</dt>
              <dd>{languageName(r.language)}{r.hostGender ? ` · ${r.hostGender === "female" ? t.common.female : t.common.male}` : ""}</dd>
              <dt className="text-muted">{t.flow.wishesLabel}</dt>
              <dd className="break-words whitespace-pre-line">{r.wishes}</dd>
              <dt className="text-muted">{t.request.when}</dt>
              <dd>{formatTourDate(r.date, r.startTime, locale)} · {t.common.hours(r.durationHours)}</dd>
              <dt className="text-muted">{t.request.party}</dt>
              <dd>{people}</dd>
              <dt className="text-muted">{t.request.meetingPoint}</dt>
              <dd className="break-words">{r.meetingPoint}</dd>
              <dt className="text-muted">{t.request.tourType}</dt>
              <dd>{t.tourType.walk_only}</dd>
              <dt className="pt-3 border-t border-line font-semibold">{t.booking.total}</dt>
              <dd className="pt-3 border-t border-line font-bold tabular-nums">
                {formatMoney(r.price.totalUsd, r.price, locale)}
                {r.price.tariff === "foreign" && <span className="block text-xs font-normal text-muted">≈ {formatUzs(r.price.totalUzs, locale)}</span>}
              </dd>
            </dl>
            <p className="mt-4 text-xs text-muted">{t.tourTypeNote.walk_only}</p>
          </Panel>

        </aside>
      </div>
    </AppShell>
  );
}

/** useParams() must sit under Suspense with Next 16 cache components. */
export default function TripDetailPage() {
  return (
    <Suspense>
      <TripDetailPageInner />
    </Suspense>
  );
}
