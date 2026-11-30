"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "@/lib/nav";
import { SlidersHorizontal } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import HostCard from "@/components/app/HostCard";
import { ChipButton, Empty, Field, PageHeader, Skeleton, Toggle, selectCls } from "@/components/app/ui";
import { api, type Gender, type Host, type HostSearchFilters } from "@/lib/api";
import { CITIES, LANGUAGES } from "@/lib/geo";
import { useAppT } from "@/lib/i18n-app";


function readFilters(sp: URLSearchParams): HostSearchFilters {
  return {
    city: sp.get("city") || undefined,
    language: sp.get("language") || undefined,
    gender: (sp.get("gender") as Gender) || undefined,
    activeNow: sp.get("activeNow") === "1" || undefined,
    sort: (sp.get("sort") as HostSearchFilters["sort"]) || "recommended",
  };
}

function SearchInner() {
  const { t, locale } = useAppT();
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const key = sp.toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(key)), [key]);
  // Results are tagged with the query they belong to; a new query shows the skeleton.
  const [result, setResult] = useState<{ key: string; hosts: Host[] } | null>(null);
  const hosts = result?.key === key ? result.hosts : null;
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .listHosts(filters)
      .then((h) => alive && setResult({ key, hosts: h }))
      .catch(() => alive && setResult({ key, hosts: [] }));
    return () => {
      alive = false;
    };
  }, [filters, key]);

  const set = (patch: Partial<HostSearchFilters>) => {
    const next = { ...filters, ...patch };
    const p = new URLSearchParams();
    if (next.city) p.set("city", next.city);
    if (next.language) p.set("language", next.language);
    if (next.gender) p.set("gender", next.gender);
    if (next.activeNow) p.set("activeNow", "1");
    if (next.sort && next.sort !== "recommended") p.set("sort", next.sort);
    router.replace(`${pathname}${p.toString() ? `?${p}` : ""}`, { scroll: false });
  };

  const activeCount = [filters.language, filters.gender, filters.activeNow].filter(Boolean).length;

  return (
    <>
      <PageHeader title={t.search.title} lead={t.search.lead} />

      <div className="mt-10 flex gap-2 overflow-x-auto pb-2 -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap" role="group" aria-label={t.search.city}>
        <ChipButton on={!filters.city} onClick={() => set({ city: undefined })}>
          {t.search.allCities}
        </ChipButton>
        {CITIES.map((c) => (
          <ChipButton key={c.id} on={filters.city === c.id} onClick={() => set({ city: c.id })}>
            {c.name[locale]}
          </ChipButton>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-card border border-line hover:bg-ink/5 font-semibold cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden />
          {t.search.filters}
          {activeCount > 0 && (
            <span className="ml-1 min-w-6 h-6 px-1.5 rounded-full bg-sun text-navy text-xs font-bold grid place-items-center">{activeCount}</span>
          )}
        </button>
        <label className="flex items-center gap-3 text-sm">
          <span className="text-muted">{t.search.sort}</span>
          <select
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value as HostSearchFilters["sort"] })}
            className={`${selectCls} h-11 w-auto`}
          >
            <option value="recommended">{t.search.sortRecommended}</option>
            <option value="rating">{t.search.sortRating}</option>
            <option value="response">{t.search.sortResponse}</option>
          </select>
        </label>
      </div>

      {showFilters && (
        <div className="mt-4 card rounded-[24px] p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Field label={t.search.language} htmlFor="f-lang">
            <select id="f-lang" value={filters.language ?? ""} onChange={(e) => set({ language: e.target.value || undefined })} className={selectCls}>
              <option value="">{t.search.anyLanguage}</option>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.native}</option>
              ))}
            </select>
          </Field>
          <Field label={t.search.gender} htmlFor="f-gender">
            <select id="f-gender" value={filters.gender ?? ""} onChange={(e) => set({ gender: (e.target.value as Gender) || undefined })} className={selectCls}>
              <option value="">{t.common.any}</option>
              <option value="female">{t.common.female}</option>
              <option value="male">{t.common.male}</option>
            </select>
          </Field>
          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-4">
            <label htmlFor="f-active" className="flex items-center gap-3 font-semibold cursor-pointer">
              <Toggle id="f-active" checked={!!filters.activeNow} onChange={(v) => set({ activeNow: v || undefined })} label={t.search.activeOnly} />
              {t.search.activeOnly}
            </label>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={() => set({ language: undefined, gender: undefined, activeNow: undefined })}
                className="text-sm font-semibold text-brand hover:underline cursor-pointer"
              >
                {t.search.resetFilters}
              </button>
            )}
          </div>
        </div>
      )}

      <p className="mt-8 text-muted" aria-live="polite">
        {hosts ? t.search.results(hosts.length) : t.common.loading}
      </p>

      {hosts === null ? (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-[4/5]" />
          ))}
        </div>
      ) : hosts.length === 0 ? (
        <div className="mt-6">
          <Empty text={t.search.empty}>
            <button type="button" onClick={() => router.replace(pathname)} className="font-semibold text-brand hover:underline cursor-pointer">
              {t.search.resetFilters}
            </button>
          </Empty>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
          {hosts.map((h) => (
            <HostCard key={h.id} host={h} />
          ))}
        </ul>
      )}
    </>
  );
}

export default function HostsPage() {
  return (
    <AppShell wide>
      <Suspense>
        <SearchInner />
      </Suspense>
    </AppShell>
  );
}
