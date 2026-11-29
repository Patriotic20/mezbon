"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "@/components/locale-link";
import { useRouter } from "@/lib/nav";
import { ArrowUpRight } from "lucide-react";
import LokafyNavbar from "@/components/LokafyNavbar";
import LokafyFooter from "@/components/LokafyFooter";
import RollButton from "@/components/RollButton";
import HostCard from "@/components/app/HostCard";
import { GUEST_NOTES } from "@/lib/guest-notes";
import { useLanguage } from "@/context/LanguageContext";
import { localizeCityContent, localizeCityName } from "@/lib/i18n";
import { CITY_CATALOG } from "@/types/lokafy";
import { api, type Host } from "@/lib/api";
import { CITIES } from "@/lib/geo";
import ScrollHero from "@/components/scroll/ScrollHero";
import CityLane from "@/components/scroll/CityLane";
import "@/components/v2/v2.css";

const chip =
  "inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer";

const requestHref = (city?: string) => (city ? `/request/new?city=${city}` : "/request/new");

/**
 * Landing, merged version: variant 1's sections and colours (pinned blur
 * hero, two steps, sideways city lane, host CTA) with variant 2's editorial
 * typography (statement, four-step "how it works", host filter tabs).
 */
export default function LokafyHomePage() {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const [hosts, setHosts] = useState<Host[]>([]);
  const [hostsLoading, setHostsLoading] = useState(true);
  const [heroCity, setHeroCity] = useState<string>("");
  const [hostCityFilter, setHostCityFilter] = useState<string>("ALL");
  const [knockAt, setKnockAt] = useState<{ x: number; y: number } | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    api
      .listHosts({})
      .then((h) => {
        if (!cancelled) setHosts(h);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHostsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (hostsLoading) return;
    const hash = window.location.hash;
    if (hash === "#lokafyers" || hash === "#how-it-works") {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        requestAnimationFrame(() => target.scrollIntoView({ behavior: "auto" }));
      }
    }
  }, [hostsLoading]);

  // Find: a circle spreads from the button, then the request form opens for that city.
  const find = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const href = requestHref(heroCity || undefined);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    if (reduce || !submitter) {
      router.push(href);
      return;
    }
    const r = submitter.getBoundingClientRect();
    setKnockAt({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    router.prefetch(href);
    window.setTimeout(() => router.push(href), 520);
  };

  const displayedHosts =
    hostCityFilter === "ALL"
      ? hosts
      : hosts.filter((h) => h.city === hostCityFilter);
  const countByCity = (city: string) =>
    hosts.filter((h) => h.city === city).length;

  // Real figures from the catalogue and the hosts the API returns.
  const languageCount = useMemo(
    () => new Set(hosts.flatMap((h) => h.languages.map((l) => l.code))).size,
    [hosts]
  );
  const stats = [
    { value: CITIES.length, label: t.home.statCities },
    { value: hostsLoading ? "–" : hosts.length, label: t.home.statHosts },
    { value: hostsLoading ? "–" : languageCount, label: t.home.statLangs },
  ];

  return (
    <div className="v2 min-h-screen flex flex-col bg-surface text-ink">
      <LokafyNavbar />

      <main className="grow" data-exit-blur>
        {/* ================= HERO (pinned scroll scene) ================= */}
        <ScrollHero
          labelledBy="hero-title"
          background={
            <>
              <Image
                src="/images/loca/sam-registan.webp"
                alt={t.hero.imgAlt}
                fill
                priority
                sizes="100vw"
                className="object-cover object-[50%_55%]"
              />
              <div className="absolute inset-0 bg-brand/45 mix-blend-multiply" />
              <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/10 to-brand-deep/85" />
            </>
          }
          headline={
            <>
              <h1
                id="hero-title"
                className="rise font-display font-extrabold uppercase leading-[0.82] tracking-[-0.045em] text-[clamp(5.5rem,21vw,19rem)]"
              >
                {t.home.heroWord}
              </h1>
              <p className="rise rise-2 mt-6 max-w-[36ch] text-lg md:text-xl leading-snug text-white/95">
                {t.home.heroLead}
              </p>
            </>
          }
          finder={
              <form
                onSubmit={find}
                className="rise rise-3 relative mx-auto mb-8 md:mb-12 w-[calc(100%-2.5rem)] max-w-5xl glass rounded-[28px] p-3 md:p-4 flex flex-col lg:flex-row lg:items-center gap-3"
              >
                <fieldset className="flex-1 min-w-0">
                  <legend className="sr-only">{t.home.cityLegend}</legend>
                  <div className="flex gap-2 overflow-x-auto lg:flex-wrap -mx-1 px-1 pb-1 lg:pb-0">
                    {CITIES.map((c) => {
                      const on = heroCity === c.id;
                      return (
                        <label key={c.id} className="shrink-0">
                          <input
                            type="radio"
                            name="hero-city"
                            value={c.id}
                            checked={on}
                            onChange={() => setHeroCity(c.id)}
                            className="peer sr-only"
                          />
                          <span
                            className={`${chip} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sun ${
                              on
                                ? "bg-white text-navy"
                                : "bg-white/12 text-white hover:bg-white/22"
                            }`}
                          >
                            {c.name[locale]}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <RollButton type="submit" className="w-full lg:w-auto justify-between">
                  {t.home.find}
                </RollButton>
              </form>
          }
        />

        {/* ================= STATEMENT (editorial) ================= */}
        <section aria-labelledby="st-title" className="v2-ch">
          <div className="v2-wrap">
            <h2 id="st-title" className="v2-statement">
              {t.home.statementA} <em>{t.home.statementB}</em>
            </h2>
            <div className="v2-statement__cols">
              <p className="v2-manifesto">{t.home.manifesto}</p>
              <p className="v2-tally">
                {stats.map((s) => (
                  <span key={s.label}>
                    <b>{s.value}</b> {s.label}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </section>

        {/* ================= HOW IT WORKS (the new request flow) ================= */}
        <section id="how-it-works" aria-labelledby="how-title" className="v2-ch scroll-mt-[96px]">
          <div className="v2-wrap">
            <h2 id="how-title" className="v2-h2">
              {t.home.howHeading}
            </h2>
            <ol className="v2-steps v2-steps--four">
              {t.home.howSteps.map((step, i) => (
                <li key={step.title}>
                  <span className="v2-steps__n" aria-hidden>
                    {i + 1}
                  </span>
                  <h3 className="v2-steps__title">{step.title}</h3>
                  <p className="v2-steps__body">{step.body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
              <RollButton href="/request/new">{t.home.wayOpenLink}</RollButton>
              <a href="#lokafyers" className="v2-textlink">
                {t.home.wayDirectLink}
                <ArrowUpRight aria-hidden className="w-4 h-4" strokeWidth={2} />
              </a>
            </div>
          </div>
        </section>

        {/* ================= TWO WAYS (navy) ================= */}
        <section
          id="two-steps"
          className="scroll-mt-[96px] bg-brand text-white py-20 md:py-28"
        >
          <div className="max-w-[1320px] mx-auto px-5 md:px-10">
            <h2 className="font-display font-bold text-[clamp(2.25rem,4.6vw,4rem)] leading-[1] tracking-[-0.03em]">
              {t.home.waysHeading}
            </h2>

            <div className="mt-12 grid md:grid-cols-[1fr_auto_1fr] gap-5">
              <article className="relative overflow-hidden rounded-[24px] p-7 md:p-10 flex flex-col bg-brand-deep">
                <span className="tag text-white/90">[ {t.home.wayOpenTag} ]</span>
                <h3 className="mt-6 font-display font-bold text-3xl md:text-[2.5rem] leading-[1.05] tracking-[-0.02em]">
                  {t.home.wayOpenTitle}
                </h3>
                <p className="mt-4 text-white/90 text-lg leading-relaxed max-w-[44ch]">
                  {t.home.wayOpenBody}
                </p>
                <div className="mt-auto pt-10 flex flex-wrap items-center justify-between gap-5">
                  <div className="flex flex-wrap gap-2">
                    {CITIES.slice(0, 3).map((c) => (
                      <span key={c.id} className="glass rounded-full px-3.5 py-1.5 text-sm font-semibold">
                        {c.name[locale]}
                      </span>
                    ))}
                  </div>
                  <RollButton href="/request/new">{t.home.wayOpenLink}</RollButton>
                </div>
              </article>

              {/* Either way works: a quiet "or" between the two paths. */}
              <div className="flex md:flex-col items-center justify-center gap-3 text-white/70" aria-hidden>
                <span className="h-px md:h-auto md:w-px flex-1 bg-white/20" />
                <span className="grid place-items-center w-12 h-12 rounded-full border border-white/25 font-serif italic text-lg text-white">
                  {t.home.orWord}
                </span>
                <span className="h-px md:h-auto md:w-px flex-1 bg-white/20" />
              </div>

              <article className="glass-dark rounded-[24px] p-7 md:p-10 flex flex-col">
                <span className="tag text-lake-light">[ {t.home.wayDirectTag} ]</span>
                <h3 className="mt-6 font-display font-bold text-3xl md:text-[2.5rem] leading-[1.05] tracking-[-0.02em]">
                  {t.home.wayDirectTitle}
                </h3>
                <p className="mt-4 text-white/85 text-lg leading-relaxed max-w-[44ch]">
                  {t.home.wayDirectBody}
                </p>
                <div className="mt-auto pt-10 flex flex-wrap items-center justify-between gap-5">
                  <div className="flex -space-x-3">
                    {hosts.slice(0, 5).map((h) => (
                      <Image
                        key={h.id}
                        src={h.photoUrl}
                        alt=""
                        width={52}
                        height={52}
                        className="w-[52px] h-[52px] rounded-full object-cover object-top ring-4 ring-brand-deep"
                      />
                    ))}
                  </div>
                  <RollButton href="#lokafyers" tone="white">
                    {t.home.wayDirectLink}
                  </RollButton>
                </div>
              </article>

            </div>
          </div>
        </section>

        {/* ================= HOSTS ================= */}
        <section id="lokafyers" aria-labelledby="people-title" className="v2-ch v2-court scroll-mt-[96px]">
          <div className="v2-wrap">
            <h2 id="people-title" className="v2-h2">
              {t.home.peopleA} <em>{t.home.peopleB}</em>
            </h2>
            <div role="group" aria-label={t.home.cityLegend} className="v2-filter">
              {[{ key: "ALL", label: t.common.all as string, n: hosts.length }]
                .concat(CITIES.map((c) => ({ key: c.id, label: c.name[locale], n: countByCity(c.id) })))
                // A city with no hosts yet is not a useful filter.
                .filter((f) => f.key === "ALL" || f.n > 0)
                .map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={hostCityFilter === f.key}
                    onClick={() => setHostCityFilter(f.key)}
                    className="v2-filter__btn"
                  >
                    {f.label}
                    <sup className="tabular-nums">{f.n}</sup>
                  </button>
                ))}
            </div>

            {hostsLoading ? (
              <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="aspect-[4/5] rounded-[24px] bg-ink/5 animate-pulse" />
                ))}
              </div>
            ) : displayedHosts.length === 0 ? (
              <div className="mt-12 max-w-2xl border-t border-ink/15 pt-8">
                <h3 className="font-display font-bold text-3xl">{t.lokafyersSection.emptyTitle}</h3>
                <p className="mt-3 text-muted text-lg leading-relaxed">{t.lokafyersSection.emptyBody}</p>
                <Link href={requestHref(hostCityFilter === "ALL" ? undefined : hostCityFilter)} className="v2-textlink mt-6">
                  {t.home.wayOpenLink}
                  <ArrowUpRight aria-hidden className="w-4 h-4" strokeWidth={2} />
                </Link>
              </div>
            ) : (
              <ul className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
                {displayedHosts.map((host) => (
                  <HostCard key={host.id} host={host} />
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* ================= CITIES (pinned: scroll down → cards travel left) ================= */}
        <CityLane
          heading={
              <div className="max-w-[1320px] mx-auto px-5 md:px-10 flex items-end justify-between gap-6">
                <h2 className="font-display font-bold text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.95] tracking-[-0.035em]">
                  {t.home.lanesA}{" "}
                  <em className="font-serif font-normal italic tracking-[-0.01em]">
                    {t.home.lanesB}
                  </em>
                </h2>
                <Link
                  href="/cities"
                  className="hidden sm:inline-flex font-semibold text-sun hover:underline whitespace-nowrap pb-3"
                >
                  {t.home.lanesLink}
                </Link>
              </div>
          }
        >
            {CITY_CATALOG.map((city) => {
              const c = localizeCityContent(city, locale);
              return (
                <li key={city.slug} className="shrink-0 w-[min(78vw,340px,calc((100svh-15rem)*0.75))]">
                  <Link href={`/cities/${city.slug}`} className="group block">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[24px] bg-navy-2">
                      <Image
                        src={city.coverImage}
                        alt={c.name}
                        fill
                        sizes="340px"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-navy/70 to-transparent" />
                      <div className="glass absolute left-3 right-3 bottom-3 rounded-[18px] px-4 py-3">
                        <span className="block font-display font-bold text-2xl leading-tight">
                          {c.name}
                        </span>
                        <span className="block mt-1 text-sm text-white/90 leading-snug line-clamp-2">
                          {c.shortDesc}
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
        </CityLane>

        {/* ================= GUESTBOOK (only real notes; hidden while empty) ================= */}
        {GUEST_NOTES.length > 0 && (
          <section aria-labelledby="guests-title" className="v2-ch v2-ch--white">
            <div className="v2-wrap">
              <h2 id="guests-title" className="v2-h2">
                {t.home.guestbookHeading}
              </h2>
              <ul className="v2-notes">
                {GUEST_NOTES.slice(0, 6).map((n) => (
                  <li key={n.id}>
                    <blockquote>“{n.quote}”</blockquote>
                    <p className="v2-notes__by">
                      <b>{n.name}</b>, {n.from} · {localizeCityName(n.city, locale)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ================= HOST CTA ================= */}
        <section className="relative overflow-hidden text-white">
          <Image
            src="/images/loca/namangan-valley.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-brand/55 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-brand-deep/35 to-brand/40" />
          <div className="relative max-w-[1320px] mx-auto px-5 md:px-10 py-28 md:py-40">
            <h2 className="font-display font-bold text-[clamp(3rem,7vw,6.5rem)] leading-[0.95] tracking-[-0.035em] max-w-[13ch]">
              {t.home.hostA}{" "}
              <em className="font-serif font-normal italic tracking-[-0.01em]">
                {t.home.hostB}
              </em>
            </h2>
            <p className="mt-6 text-lg md:text-xl text-white/95 max-w-[42ch] leading-relaxed">
              {t.home.hostBody}
            </p>
            <div className="mt-10">
              <RollButton href="/auth/register?role=HOST">
                {t.hostCta.button}
              </RollButton>
            </div>
          </div>
        </section>
      </main>

      <LokafyFooter />

      {knockAt && (
        <div
          aria-hidden
          className="knock"
          style={
            {
              "--kx": `${knockAt.x}px`,
              "--ky": `${knockAt.y}px`,
            } as React.CSSProperties
          }
        />
      )}
    </div>
  );
}
