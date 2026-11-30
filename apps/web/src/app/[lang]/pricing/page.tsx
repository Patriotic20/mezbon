"use client";

import React, { useMemo, useState } from "react";
import AppShell from "@/components/app/AppShell";
import RollButton from "@/components/RollButton";
import { ChipButton, Panel, PageHeader, Stepper } from "@/components/app/ui";
import { DURATIONS, MAX_GROUP, formatMoney, formatUzs, quote } from "@/lib/pricing";
import { useTariff } from "@/lib/tariff";
import { useAppT } from "@/lib/i18n-app";

export default function PricingPage() {
  const { t, locale } = useAppT();
  const [duration, setDuration] = useState(2);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(1);
  const tariff = useTariff();
  const calc = useMemo(
    () => quote({ durationHours: duration, party: { adults, children, infants: 0 }, tariff }),
    [duration, adults, children, tariff]
  );

  // The worked example from the project description, in the visitor's own money.
  const example = quote({ durationHours: 3, party: { adults: 2, children: 1, infants: 1 }, tariff });
  const cell = (hours: number, people: number) => {
    const p = quote({ durationHours: hours, party: { adults: people, children: 0, infants: 0 }, tariff });
    return formatMoney(p.tourUsd, p, locale);
  };

  return (
    <AppShell wide>
      <PageHeader title={t.pricing.title} lead={t.pricing.lead} />
      <p className="mt-4 text-ink max-w-[70ch]">{t.pricing.split}</p>

      <div className="mt-10 grid lg:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        <Panel>
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[560px] text-sm md:text-base tabular-nums">
              <caption className="sr-only">{t.pricing.title}</caption>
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
                    <th scope="row" className="text-left font-semibold py-3 pr-3">{t.common.hours(d)}</th>
                    {Array.from({ length: MAX_GROUP }, (_, i) => (
                      <td key={i} className={`text-right py-3 px-2 ${d === duration && i + 1 === adults ? "text-brand font-bold" : ""}`}>
                        {cell(d, i + 1)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-8 grid md:grid-cols-2 gap-6">
            <div>
              <h2 className="font-display font-bold text-xl">{t.pricing.extraPeople}</h2>
              <p className="mt-2 text-ink leading-relaxed">{t.pricing.extraPeopleNote}</p>
            </div>
            <div>
              <h2 className="font-display font-bold text-xl">{t.pricing.kids}</h2>
              <p className="mt-2 text-ink leading-relaxed">{t.pricing.kidsNote}</p>
            </div>
          </div>
          <div className="mt-6 rounded-2xl bg-ink/5 p-4">
            <p className="font-semibold">{t.pricing.example}</p>
            <p className="mt-1 text-ink tabular-nums">
              {t.common.hours(3)}, {t.booking.adultsLine(2)}, {t.booking.childrenLine(1)}, {t.booking.infantsLine(1)}:{" "}
              {formatMoney(example.adultsUsd, example, locale)} + {formatMoney(example.childrenUsd, example, locale)} + 0 ={" "}
              <strong>{formatMoney(example.totalUsd, example, locale)}</strong>. {t.booking.hostGets}: {formatMoney(example.hostUsd, example, locale)},{" "}
              {t.booking.platformGets.toLowerCase()}: {formatMoney(example.platformUsd, example, locale)}.
            </p>
          </div>
        </Panel>

        <Panel className="lg:sticky lg:top-28">
          <h2 className="font-display font-bold text-2xl">{t.booking.breakdown}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {DURATIONS.map((d) => (
              <ChipButton key={d} on={duration === d} onClick={() => setDuration(d)}>{t.common.hours(d)}</ChipButton>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{t.booking.adults}</span>
              <Stepper id="pc-adults" label={t.booking.adults} value={adults} min={1} max={MAX_GROUP - children} onChange={setAdults} />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold">{t.booking.children} <span className="text-xs text-muted">{t.booking.childrenHint}</span></span>
              <Stepper id="pc-children" label={t.booking.children} value={children} min={0} max={MAX_GROUP - adults} onChange={setChildren} />
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-[1fr_auto] gap-y-2 tabular-nums">
            <dt className="text-muted">{t.booking.total}</dt>
            <dd className="font-display font-bold text-3xl">{formatMoney(calc.totalUsd, calc, locale)}</dd>
            {tariff === "foreign" && (
              <>
                <dt className="text-muted text-sm">≈</dt>
                <dd className="text-muted text-sm text-right">{formatUzs(calc.totalUzs, locale)}</dd>
              </>
            )}
            <dt className="text-muted">{t.booking.hostGets} (70%)</dt>
            <dd className="text-right">{formatMoney(calc.hostUsd, calc, locale)}</dd>
            <dt className="text-muted">{t.booking.platformGets} (30%)</dt>
            <dd className="text-right">{formatMoney(calc.platformUsd, calc, locale)}</dd>
          </dl>
          <div className="mt-6">
            <RollButton href="/hosts" className="w-full justify-between">{t.search.title}</RollButton>
          </div>
        </Panel>
      </div>

      <section className="mt-12 grid lg:grid-cols-2 gap-6">
        <Panel>
          <h2 className="font-display font-bold text-2xl">{t.pricing.escrow}</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {t.pricing.escrowSteps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-7 h-7 shrink-0 rounded-full bg-sun text-navy text-sm font-bold grid place-items-center">{i + 1}</span>
                <span className="text-ink leading-relaxed">{s}</span>
              </li>
            ))}
          </ol>
          <h3 className="mt-8 font-display font-bold text-xl">{t.pricing.payments}</h3>
          <dl className="mt-3 flex flex-col gap-3">
            {(["local", "foreign"] as const).map((r) => (
              <div key={r}>
                <dt className="font-semibold">{t.region[r]}</dt>
                <dd className="text-sm text-muted">{t.regionNote[r]}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel>
            <h2 className="font-display font-bold text-2xl">{t.pricing.cancellation}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted text-left">
                    <th scope="col" className="font-medium py-2 pr-3">{t.pricing.situation}</th>
                    <th scope="col" className="font-medium py-2 px-2">{t.pricing.toGuest}</th>
                    <th scope="col" className="font-medium py-2 pl-2">{t.pricing.toHost}</th>
                  </tr>
                </thead>
                <tbody>
                  {t.pricing.rows.map((row) => (
                    <tr key={row[0]} className="border-t border-line align-top">
                      <td className="py-2.5 pr-3">{row[0]}</td>
                      <td className="py-2.5 px-2 tabular-nums">{row[1]}</td>
                      <td className="py-2.5 pl-2">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel>
            <h2 className="font-display font-bold text-2xl">{t.pricing.responseTitle}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted text-left">
                    {t.pricing.responseHead.map((h) => (
                      <th key={h} scope="col" className="font-medium py-2 pr-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.pricing.responseRows.map((row) => (
                    <tr key={row[0]} className="border-t border-line">
                      {row.map((c, i) => (
                        <td key={i} className="py-2.5 pr-3">{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-muted">{t.pricing.responseNote}</p>
          </Panel>
        </div>
      </section>
    </AppShell>
  );
}
