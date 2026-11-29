"use client";

import React, { useMemo, useState } from "react";
import Link from "@/components/locale-link";
import { useRouter } from "@/lib/nav";
import RollButton from "@/components/RollButton";
import { Alert, ChipButton, Field, Stepper, inputCls, selectCls, useNow } from "./ui";
import { api, ApiError, type Gender, type PaymentRegion } from "@/lib/api";
import { useSession } from "@/context/SessionContext";
import { DURATIONS, MAX_GROUP, formatUsd, formatUzs, quote, validateParty } from "@/lib/pricing";
import { responseWindow, tourStart } from "@/lib/booking-rules";
import { CITIES, LANGUAGES, cityName } from "@/lib/geo";
import { errorText, useAppT } from "@/lib/i18n-app";

const TIMES = Array.from({ length: 27 }, (_, i) => {
  const m = 7 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

function tashkentToday(): string {
  return new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * Guest posts an open request: city, language, wishes (+ optional host gender).
 * Every host in that city is notified; hosts apply; the guest picks one on /trips/[id].
 */
export default function RequestForm({ initialCity = "" }: { initialCity?: string }) {
  const { t, locale } = useAppT();
  const router = useRouter();
  const { me } = useSession();
  const [city, setCity] = useState(initialCity);
  const [language, setLanguage] = useState<string>(locale);
  const [wishes, setWishes] = useState("");
  const [hostGender, setHostGender] = useState<Gender | "">("");
  const [date, setDate] = useState(tashkentToday);
  const [time, setTime] = useState("10:00");
  const [duration, setDuration] = useState(3);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [meetingPoint, setMeetingPoint] = useState("");
  const [region, setRegion] = useState<PaymentRegion>(locale === "uz" ? "local" : "foreign");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const party = { adults, children, infants };
  const price = useMemo(
    () => quote({ durationHours: duration, party: { adults, children, infants }, date }),
    [duration, adults, children, infants, date]
  );
  const seasonPct =
    price.seasonFactor === 1 ? null : `${price.seasonFactor > 1 ? "+" : "−"}${Math.round(Math.abs(price.seasonFactor - 1) * 100)}%`;

  const now = useNow(30_000);
  const win = useMemo(() => (now ? responseWindow(new Date(now), tourStart(date, time)) : null), [now, date, time]);
  const winError = typeof win === "string" ? win : null;
  const partyError = validateParty(party);

  const windowText =
    !win || typeof win === "string"
      ? ""
      : win.deadline.getTime() - now < 3_600_000
        ? t.booking.minutes(Math.round((win.deadline.getTime() - now) / 60_000))
        : t.booking.hoursShort(Math.round((win.deadline.getTime() - now) / 3_600_000));

  const canSubmit =
    me?.session.role === "guest" &&
    !!city &&
    !!language &&
    wishes.trim().length >= 3 &&
    !!win &&
    !winError &&
    !partyError &&
    meetingPoint.trim().length > 1;

  // Remember an unfinished form across the login redirect.
  const next = `/request/new${city ? `?city=${city}` : ""}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.createRequest({
        city,
        language,
        wishes: wishes.trim(),
        hostGender: hostGender || undefined,
        date,
        startTime: time,
        durationHours: duration,
        party,
        meetingPoint: meetingPoint.trim(),
        paymentRegion: region,
      });
      router.push(`/trips/${r.id}`);
    } catch (err) {
      setError(errorText(t, err instanceof ApiError ? err.code : ""));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start" aria-label={t.flow.newTitle}>
      <div className="card rounded-[28px] p-6 md:p-8 flex flex-col gap-6">
        <Field label={t.flow.city}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.flow.city}>
            {CITIES.map((c) => (
              <ChipButton key={c.id} on={city === c.id} onClick={() => setCity(c.id)}>
                {c.name[locale]}
              </ChipButton>
            ))}
          </div>
        </Field>

        <Field label={t.flow.language} htmlFor="rq-lang">
          <select id="rq-lang" value={language} onChange={(e) => setLanguage(e.target.value)} className={selectCls}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.native}</option>
            ))}
          </select>
        </Field>

        <Field label={t.flow.wishes} htmlFor="rq-wishes">
          <textarea
            id="rq-wishes"
            rows={4}
            value={wishes}
            placeholder={t.flow.wishesPlaceholder}
            onChange={(e) => setWishes(e.target.value)}
            className={`${inputCls} h-auto py-3 resize-y`}
          />
          <span className="block mt-1.5 text-xs text-muted">{t.flow.wishesHint}</span>
        </Field>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label={t.booking.date} htmlFor="rq-date">
            <input id="rq-date" type="date" min={tashkentToday()} value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </Field>
          <Field label={t.booking.time} htmlFor="rq-time">
            <select id="rq-time" value={time} onChange={(e) => setTime(e.target.value)} className={selectCls}>
              {TIMES.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label={t.booking.duration}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.booking.duration}>
            {DURATIONS.map((d) => (
              <ChipButton key={d} on={duration === d} onClick={() => setDuration(d)}>
                {t.common.hours(d)}
              </ChipButton>
            ))}
          </div>
        </Field>

        <div className="flex flex-col gap-3">
          {[
            { id: "rq-adults", label: t.booking.adults, hint: t.booking.adultsHint, value: adults, min: 1, max: MAX_GROUP - children, set: setAdults },
            { id: "rq-children", label: t.booking.children, hint: t.booking.childrenHint, value: children, min: 0, max: MAX_GROUP - adults, set: setChildren },
            { id: "rq-infants", label: t.booking.infants, hint: t.booking.infantsHint, value: infants, min: 0, max: 4, set: setInfants },
          ].map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4">
              <span>
                <span className="font-semibold">{r.label}</span>
                <span className="block text-xs text-muted">{r.hint}</span>
              </span>
              <Stepper id={r.id} label={r.label} value={r.value} min={r.min} max={r.max} onChange={r.set} />
            </div>
          ))}
        </div>

        <Field label={t.booking.meetingPoint} htmlFor="rq-meet">
          <input id="rq-meet" value={meetingPoint} placeholder={t.booking.meetingPlaceholder} onChange={(e) => setMeetingPoint(e.target.value)} className={inputCls} />
        </Field>

        <fieldset>
          <legend className="text-sm font-semibold text-ink">{t.flow.preferences}</legend>
          <p className="text-xs text-muted mt-0.5">{t.flow.preferencesNote}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t.flow.hostGender}>
            <span className="text-sm text-muted mr-1">{t.flow.hostGender}:</span>
            {(["", "female", "male"] as const).map((g) => (
              <ChipButton key={g || "any"} on={hostGender === g} onClick={() => setHostGender(g)}>
                {g === "" ? t.common.any : g === "female" ? t.common.female : t.common.male}
              </ChipButton>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold text-ink mb-2">{t.booking.payment}</legend>
          {/* Guests from Russia (deposit online, the rest in cash) are not supported by the API yet. */}
          {(["local", "foreign"] as PaymentRegion[]).map((r) => (
            <label key={r} className={`flex items-start gap-3 rounded-2xl px-4 py-3 cursor-pointer border ${region === r ? "border-brand bg-ink/5" : "border-line"}`}>
              <input type="radio" name="rq-region" value={r} checked={region === r} onChange={() => setRegion(r)} className="mt-1 accent-[#0c5468]" />
              <span>
                <span className="block font-semibold">{t.region[r]}</span>
                <span className="block text-xs text-muted">{t.regionNote[r]}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-28 card rounded-[28px] p-6 flex flex-col gap-4">
        <div>
          <p className="text-sm font-semibold text-muted">{t.flow.estimate}</p>
          <p className="mt-1 font-display font-bold text-4xl tabular-nums tracking-[-0.02em]">{formatUsd(price.totalUsd)}</p>
          <p className="text-sm text-muted tabular-nums">≈ {formatUzs(price.totalUzs, locale)}</p>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-sm tabular-nums">
            <dt className="text-muted">{t.booking.adultsLine(adults)} · {t.common.hours(duration)}</dt>
            <dd>{formatUsd(price.adultsUsd)}</dd>
            {children > 0 && (
              <>
                <dt className="text-muted">{t.booking.childrenLine(children)}</dt>
                <dd>{formatUsd(price.childrenUsd)}</dd>
              </>
            )}
            {seasonPct && <dt className="col-span-2 text-muted">{t.booking.season(seasonPct)}</dt>}
          </dl>
          <p className="mt-3 text-xs text-muted leading-relaxed">{t.flow.estimateNote}</p>
        </div>

        {city && (
          <p className="text-sm text-ink">
            <span className="font-semibold">{cityName(city, locale)}</span> · {t.tourType.walk_only}
          </p>
        )}

        {winError && <Alert tone="warn">{errorText(t, winError)}</Alert>}
        {partyError && <Alert tone="warn">{errorText(t, partyError)}</Alert>}
        {win && typeof win !== "string" && (
          <Alert>
            {t.flow.applyWithin(windowText)} {win.onlyActiveHosts ? t.flow.onlyActive : ""}
          </Alert>
        )}
        <p className="text-xs text-muted leading-relaxed">{t.flow.payNote} {t.booking.limitNote}</p>
        {error && <Alert tone="warn">{error}</Alert>}

        {!me ? (
          <Link
            href={`/auth/login?next=${encodeURIComponent(next)}`}
            className="inline-flex items-center justify-center py-3.5 rounded-full bg-sun text-navy font-semibold hover:bg-sun-deep transition-colors text-center px-4"
          >
            {t.booking.loginFirst}
          </Link>
        ) : me.session.role === "host" ? (
          <Alert>{t.booking.hostCannotBook}</Alert>
        ) : (
          <RollButton type="submit" className={`w-full justify-between ${canSubmit && !busy ? "" : "opacity-50 pointer-events-none"}`}>
            {busy ? t.booking.sending : t.booking.submit}
          </RollButton>
        )}
      </aside>
    </form>
  );
}
