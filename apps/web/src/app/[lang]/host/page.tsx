"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "@/components/locale-link";
import { useRouter } from "@/lib/nav";
import { MessageSquare, Phone } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import Chat from "@/components/app/Chat";
import { formatTourDate } from "@/components/app/RequestSummary";
import { Alert, Countdown, Empty, Field, Panel, PageHeader, StatusPill, Toggle, inputCls, selectCls, useNow } from "@/components/app/ui";
import {
  api,
  ApiError,
  type HostEarnings,
  type HostPrivate,
  type OpenRequestForHost,
  type TourRequest,
} from "@/lib/api";
import { useSession } from "@/context/SessionContext";
import { tourStart } from "@/lib/booking-rules";
import { CITIES, cityName, languageName } from "@/lib/geo";
import { formatHostMoney, formatUzs } from "@/lib/pricing";
import { errorText, useAppT } from "@/lib/i18n-app";

export default function HostCabinetPage() {
  const { t, locale } = useAppT();
  const router = useRouter();
  const { me, ready, refresh } = useSession();
  const [host, setHost] = useState<HostPrivate | null>(null);
  const [requests, setRequests] = useState<TourRequest[]>([]);
  const [feed, setFeed] = useState<OpenRequestForHost[]>([]);
  const [applyMsg, setApplyMsg] = useState<Record<string, string>>({});
  const [earnings, setEarnings] = useState<HostEarnings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatFor, setChatFor] = useState<string | null>(null);
  const [cancelFor, setCancelFor] = useState<string | null>(null);
  const now = useNow(30_000);

  const load = useCallback(async () => {
    try {
      const [m, rs, e, f] = await Promise.all([api.me(), api.listMyRequests(), api.getEarnings(), api.listOpenRequestsForHost()]);
      if (m?.host) setHost(m.host);
      setRequests(rs);
      setFeed(f);
      setEarnings(e);
    } catch {
      /* keep the last good state */
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!me) {
      router.replace("/auth/login?next=/host");
      return;
    }
    if (me.session.role !== "host") {
      router.replace("/trips");
      return;
    }
    const first = window.setTimeout(load, 0);
    const iv = window.setInterval(load, 10_000);
    window.addEventListener("mezbon-data-change", load);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(iv);
      window.removeEventListener("mezbon-data-change", load);
    };
  }, [ready, me, router, load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(errorText(t, e instanceof ApiError ? e.code : ""));
    }
  };

  if (!host)
    return (
      <AppShell>
        <p className="text-muted">{t.common.loading}</p>
      </AppShell>
    );

  const upcoming = requests.filter((r) => r.status === "confirmed");
  const history = requests.filter((r) => !["pending", "confirmed"].includes(r.status));

  const details = (r: TourRequest, hostUsd = r.price.hostUsd) => (
    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
      <dt className="text-muted">{t.request.when}</dt>
      <dd>{formatTourDate(r.date, r.startTime, locale)} · {t.common.hours(r.durationHours)}</dd>
      <dt className="text-muted">{t.request.party}</dt>
      <dd>
        {[
          t.booking.adultsLine(r.party.adults),
          r.party.children ? t.booking.childrenLine(r.party.children) : "",
          r.party.infants ? t.booking.infantsLine(r.party.infants) : "",
        ]
          .filter(Boolean)
          .join(", ")}
      </dd>
      <dt className="text-muted">{t.request.meetingPoint}</dt>
      <dd className="break-words">{r.meetingPoint}</dd>
      <dt className="text-muted">{t.dash.youGet}</dt>
      <dd className="font-bold tabular-nums">{formatHostMoney(hostUsd, r.price, locale)}</dd>
    </dl>
  );

  const chatToggle = (r: TourRequest) => (
    <button
      type="button"
      onClick={() => setChatFor(chatFor === r.id ? null : r.id)}
      className="inline-flex items-center gap-2 h-11 px-4 rounded-full bg-ink/5 hover:bg-ink/10 font-semibold cursor-pointer"
    >
      <MessageSquare className="w-4 h-4" aria-hidden /> {t.request.chat}
    </button>
  );

  return (
    <AppShell wide>
      <PageHeader title={t.dash.title} lead={`${host.firstName} ${host.lastName} · ${cityName(host.city, locale)}`}>
        <Link href={`/hosts/${host.id}`} className="font-semibold text-brand hover:underline">{t.dash.openProfile}</Link>
      </PageHeader>

      {host.review === "pending" && <div className="mt-6"><Alert tone="warn">{t.dash.verificationPending}</Alert></div>}
      {(host.review === "draft" || host.review === "rejected" || !host.payoutCardMasked) && (
        <ReviewPanel host={host} onChanged={async (h) => { setHost(h); await refresh(); }} />
      )}
      {error && <div className="mt-6"><Alert tone="warn">{error}</Alert></div>}

      <Panel className="mt-8 flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-[60ch]">
          <label htmlFor="active-now" className="font-display font-bold text-2xl cursor-pointer">{t.dash.activeNow}</label>
          <p className="mt-1 text-sm text-muted">{t.dash.activeNowNote}</p>
        </div>
        <Toggle
          id="active-now"
          checked={host.isActiveNow}
          label={t.dash.activeNow}
          onChange={(v) => act(async () => { setHost(await api.setActiveNow(v)); await refresh(); })}
        />
      </Panel>

      {earnings && (
        <section className="mt-6 grid grid-cols-2 gap-4" aria-label={t.dash.earnings}>
          {/* Tips and the internal balance (commission for guests from Russia) are not in the API yet. */}
          {[
            { label: t.dash.inEscrow, value: earnings.inEscrowUzs, note: t.dash.inEscrowNote },
            { label: t.dash.released, value: earnings.releasedUzs, note: host.payoutCardMasked ?? t.dash.noCard },
          ].map((k) => (
            <div key={k.label} className="card rounded-[22px] p-5">
              <p className="text-sm text-muted">{k.label}</p>
              <p className={`mt-1 font-display font-bold text-3xl tabular-nums ${k.value < 0 ? "text-brand" : ""}`}>{formatUzs(k.value, locale)}</p>
              <p className="mt-1 text-xs text-muted">{k.note}</p>
            </div>
          ))}
        </section>
      )}

      <div className="mt-10 grid lg:grid-cols-2 gap-8 items-start">
        <section aria-labelledby="h-incoming">
          <h2 id="h-incoming" className="font-display font-bold text-3xl">{t.flow.feedTitle(cityName(host.city, locale))}</h2>
          {feed.length === 0 ? (
            <div className="mt-4"><Empty text={t.flow.feedEmpty} /></div>
          ) : (
            <ul className="mt-4 flex flex-col gap-4">
              {feed.map(({ request: r, hostPrice, speaksLanguage, myApplication }) => (
                <li key={r.id} id={`req-${r.id}`} className={`card rounded-[22px] p-5 ${myApplication ? "ring-2 ring-brand/40" : ""}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display font-bold text-xl">{r.guestName}</span>
                    {new Date(r.respondBy).getTime() > now && (
                      <span className="text-brand font-semibold tabular-nums"><Countdown to={r.respondBy} /></span>
                    )}
                  </div>
                  <p className="mt-3 text-xs font-semibold text-muted">{t.flow.guestWants}</p>
                  <p className="mt-1 text-ink leading-relaxed whitespace-pre-line break-words">{r.wishes}</p>
                  <p className="mt-2 text-sm">
                    <span className="text-muted">{t.flow.languageLabel}:</span> <span className="font-semibold">{languageName(r.language)}</span>
                  </p>
                  {!speaksLanguage && <p className="mt-2 text-sm font-semibold text-[#9A3412]">{t.flow.langWarn(languageName(r.language))}</p>}
                  {r.hostGender && r.hostGender !== host.gender && <p className="mt-1 text-sm font-semibold text-[#9A3412]">{t.flow.genderWarn}</p>}
                  {details(r, hostPrice.hostUsd)}
                  {myApplication ? (
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center h-9 px-4 rounded-full bg-[#E1F4E9] text-[#0F6B42] text-sm font-semibold">{t.flow.applied}</span>
                      <span className="text-sm text-muted">{t.flow.appliedNote}</span>
                      <button type="button" onClick={() => act(() => api.withdrawApplication(r.id))} className="text-sm font-semibold text-muted hover:text-ink underline cursor-pointer">{t.flow.withdraw}</button>
                    </div>
                  ) : (
                    <form
                      className="mt-5 flex flex-col gap-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        act(() => api.applyToRequest(r.id, applyMsg[r.id]));
                      }}
                    >
                      <label htmlFor={`msg-${r.id}`} className="text-sm font-semibold">{t.flow.applyMessage}</label>
                      <textarea
                        id={`msg-${r.id}`}
                        rows={2}
                        value={applyMsg[r.id] ?? ""}
                        placeholder={t.flow.applyMessagePlaceholder}
                        onChange={(e) => setApplyMsg({ ...applyMsg, [r.id]: e.target.value })}
                        className={`${inputCls} h-auto py-3 resize-y`}
                      />
                      <button type="submit" className="self-start h-11 px-6 rounded-full bg-sun text-navy font-semibold hover:bg-sun-deep transition-colors cursor-pointer">
                        {t.flow.apply}
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="h-upcoming">
          <h2 id="h-upcoming" className="font-display font-bold text-3xl">{t.dash.upcoming}</h2>
          {upcoming.length === 0 ? (
            <div className="mt-4"><Empty text={t.dash.noUpcoming} /></div>
          ) : (
            <ul className="mt-4 flex flex-col gap-4">
              {upcoming.map((r) => {
                const started = now - tourStart(r.date, r.startTime).getTime();
                return (
                  <li key={r.id} id={`req-${r.id}`} className="card rounded-[22px] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display font-bold text-xl">{r.guestName}</span>
                      <StatusPill status={r.status} />
                    </div>
                    {details(r)}
                    {r.contacts?.guestPhone && (
                      <a href={`tel:${r.contacts.guestPhone.replace(/\s/g, "")}`} className="mt-3 inline-flex items-center gap-2 font-semibold hover:underline">
                        <Phone className="w-4 h-4" aria-hidden /> {r.contacts.guestPhone}
                      </a>
                    )}
                    <div className="mt-5 flex flex-wrap gap-3">
                      {chatToggle(r)}
                      {started > 30 * 60_000 && (
                        <button type="button" onClick={() => act(() => api.markGuestNoShow(r.id))} className="h-11 px-4 rounded-full bg-ink/5 hover:bg-ink/10 font-semibold cursor-pointer">{t.dash.guestNoShow}</button>
                      )}
                      {cancelFor === r.id ? (
                        <>
                          <button type="button" onClick={() => act(() => api.hostCancel(r.id))} className="h-11 px-4 rounded-full bg-brand text-white font-semibold cursor-pointer">{t.request.confirmCancel}</button>
                          <button type="button" onClick={() => setCancelFor(null)} className="h-11 px-4 rounded-full bg-ink/5 font-semibold cursor-pointer">{t.common.back}</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setCancelFor(r.id)} className="h-11 px-4 font-semibold text-muted hover:text-ink underline cursor-pointer">{t.dash.hostCancel}</button>
                      )}
                    </div>
                    {cancelFor === r.id && <p className="mt-2 text-sm text-brand">{t.dash.hostCancelNote}</p>}
                    {chatFor === r.id && <div className="mt-4"><Chat requestId={r.id} me="host" open /></div>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {history.length > 0 && (
        <section className="mt-12" aria-labelledby="h-history">
          <h2 id="h-history" className="font-display font-bold text-3xl">{t.dash.history}</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {history.map((r) => (
              <li key={r.id} id={`req-${r.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card border border-line px-5 py-3">
                <span className="font-semibold">{r.guestName}</span>
                <span className="text-sm text-muted">{formatTourDate(r.date, r.startTime, locale)}</span>
                <StatusPill status={r.status} />
                <span className="tabular-nums font-semibold">{formatHostMoney(r.price.hostUsd, r.price, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ProfileEditor host={host} onSaved={(h) => setHost(h)} />
    </AppShell>
  );
}

/** A new or sent-back host adds a payout card and sends the profile to moderation. */
function ReviewPanel({ host, onChanged }: { host: HostPrivate; onChanged: (h: HostPrivate) => Promise<void> }) {
  const { t } = useAppT();
  const [card, setCard] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<HostPrivate>) => {
    setBusy(true);
    setError(null);
    try {
      await onChanged(await fn());
      setCard("");
    } catch (e) {
      setError(errorText(t, e instanceof ApiError ? e.code : ""));
    } finally {
      setBusy(false);
    }
  };

  const note =
    host.review === "rejected"
      ? t.dash.rejectedNote(host.rejectionReason ?? "—")
      : host.review === "draft"
        ? t.dash.draftNote
        : host.review === "approved"
          ? t.dash.approvedNote
          : t.dash.verificationPending;

  return (
    <Panel className="mt-6">
      <h2 className="font-display font-bold text-2xl">{t.dash.reviewTitle}</h2>
      <p className="mt-2 text-ink">{note}</p>
      <form
        className="mt-5 grid sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (card.trim()) run(() => api.setPayoutCard(card));
        }}
      >
        <Field label={t.dash.cardNumber} htmlFor="payout-card" hint={host.payoutCardMasked ?? undefined}>
          <input
            id="payout-card"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="8600 •••• •••• ••••"
            value={card}
            onChange={(e) => setCard(e.target.value)}
            className={inputCls}
          />
        </Field>
        <button type="submit" disabled={busy || !card.trim()} className="h-12 px-6 rounded-full bg-brand text-white font-semibold hover:bg-brand-deep disabled:opacity-50 cursor-pointer">
          {t.dash.saveCard}
        </button>
      </form>
      <p className="mt-2 text-xs text-muted">{t.dash.reviewNote}</p>
      {error && <div className="mt-4"><Alert tone="warn">{error}</Alert></div>}
      {(host.review === "draft" || host.review === "rejected") && (
        <button
          type="button"
          disabled={busy || !host.payoutCardMasked}
          onClick={() => run(() => api.submitForReview())}
          className="mt-5 h-12 px-7 rounded-full bg-sun text-navy font-semibold hover:bg-sun-deep disabled:opacity-50 cursor-pointer"
        >
          {t.dash.submitReview}
        </button>
      )}
    </Panel>
  );
}

function ProfileEditor({ host, onSaved }: { host: HostPrivate; onSaved: (h: HostPrivate) => void }) {
  const { t, locale } = useAppT();
  const [bio, setBio] = useState(host.bio);
  const [interests, setInterests] = useState(host.interests.join(", "));
  const [city, setCity] = useState(host.city);
  const [phone, setPhone] = useState(host.phone);
  const [telegram, setTelegram] = useState(host.socials.telegram ?? "");
  const [instagram, setInstagram] = useState(host.socials.instagram ?? "");
  const [whatsapp, setWhatsapp] = useState(host.socials.whatsapp ?? "");
  const [saved, setSaved] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = CITIES.find((x) => x.id === city);
    const h = await api.updateHostProfile({
      bio,
      interests: interests.split(",").map((s) => s.trim()).filter(Boolean),
      city,
      region: c?.region.uz ?? host.region,
      phone,
      socials: { telegram: telegram || undefined, instagram: instagram || undefined, whatsapp: whatsapp || undefined },
    });
    onSaved(h);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <Panel className="mt-12">
      <h2 className="font-display font-bold text-3xl">{t.dash.profile}</h2>
      <form onSubmit={save} className="mt-6 grid md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <Field label={t.auth.bio} htmlFor="p-bio">
            <textarea id="p-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className={`${inputCls} h-auto py-3 resize-y`} />
          </Field>
        </div>
        <Field label={t.host.interests} htmlFor="p-int" hint={t.dash.interestsHint}>
          <input id="p-int" value={interests} onChange={(e) => setInterests(e.target.value)} className={inputCls} />
        </Field>
        <Field label={t.auth.city} htmlFor="p-city">
          <select id="p-city" value={city} onChange={(e) => setCity(e.target.value)} className={selectCls}>
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name[locale]}</option>
            ))}
          </select>
        </Field>
        <Field label={t.auth.phone} htmlFor="p-phone">
          <input id="p-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
        </Field>
        <fieldset className="md:col-span-2 grid sm:grid-cols-3 gap-3">
          <legend className="text-sm font-semibold text-ink mb-2">{t.auth.socials}</legend>
          <input aria-label="Telegram" placeholder="Telegram" value={telegram} onChange={(e) => setTelegram(e.target.value)} className={inputCls} />
          <input aria-label="Instagram" placeholder="Instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} className={inputCls} />
          <input aria-label="WhatsApp" placeholder="WhatsApp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputCls} />
        </fieldset>
        <div className="md:col-span-2 flex items-center gap-4">
          <button type="submit" className="h-12 px-7 rounded-full bg-sun text-navy font-semibold hover:bg-sun-deep transition-colors cursor-pointer">{t.common.save}</button>
          {saved && <span role="status" className="text-brand font-semibold">{t.common.saved}</span>}
        </div>
      </form>
    </Panel>
  );
}
