"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo, useState, type FormEvent } from "react";
import { CITY_SLUGS, type CitySlug, type HostSearchDto } from "@mezbon/shared";
import { AppLink, cx, RollButton, Skeleton } from "@/components/app-ui";
import { CityChips, HostCard } from "@/components/host-bits";
import { api } from "@/lib/api";
import { useFormat, useHref, useMe } from "@/lib/hooks";

const STEPS = ["search", "request", "meet", "pay"] as const;

/** City photographs. Khiva has none yet, so its card is drawn without one rather than with another city's. */
const CITY_PHOTO: Partial<Record<CitySlug, string>> = {
  tashkent: "/images/city-tashkent.webp",
  samarkand: "/images/city-samarkand.webp",
  bukhara: "/images/city-bukhara.webp",
};

const sectionHeading = "font-display text-[clamp(2.75rem,6vw,5.5rem)] font-bold leading-[0.95] tracking-[-0.035em]";

export default function HomePage() {
  const t = useTranslations();
  const router = useRouter();
  const toHref = useHref();
  const format = useFormat();
  const { data: me } = useMe();
  const [heroCity, setHeroCity] = useState("");
  const [peopleCity, setPeopleCity] = useState("");

  const { data, isPending } = useQuery({
    queryKey: ["hosts", "home"],
    // The cheapest tour, so the cards can say "from".
    queryFn: () => api<HostSearchDto>("/hosts", { query: { durationHours: 2, adults: 1 } }),
  });
  const hosts = useMemo(() => data?.items ?? [], [data]);
  // Every figure below is counted from what the API returned; nothing is made up.
  const everyHostShown = data !== undefined && data.total <= hosts.length;
  const languageCount = useMemo(() => new Set(hosts.flatMap((h) => h.languages.map((l) => l.code))).size, [hosts]);
  const counts = useMemo(() => {
    const byCity: Record<string, number> = { "": hosts.length };
    for (const host of hosts) byCity[host.city] = (byCity[host.city] ?? 0) + 1;
    return byCity;
  }, [hosts]);
  const shown = peopleCity ? hosts.filter((h) => h.city === peopleCity) : hosts;

  const stats = [
    { value: CITY_SLUGS.length, label: t("home.statCities") },
    { value: data ? data.total : "–", label: t("home.statHosts") },
    { value: data ? languageCount : "–", label: t("home.statLangs") },
  ];

  const find = (e: FormEvent) => {
    e.preventDefault();
    router.push(toHref(heroCity ? `/hosts?city=${heroCity}` : "/hosts"));
  };

  return (
    <>
      {/* ================= HERO ================= */}
      <section aria-labelledby="hero-title" className="relative flex min-h-[100dvh] flex-col overflow-hidden text-white">
        <Image src="/images/sam-registan.webp" alt={t("home.heroAlt")} fill priority sizes="100vw" className="object-cover object-[50%_55%]" />
        <div className="absolute inset-0 bg-brand/45 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/10 to-brand-deep/85" />

        <div className="relative flex flex-1 flex-col items-center justify-center px-5 pb-10 pt-32 text-center">
          <h1 id="hero-title" className="rise font-display text-[clamp(4.5rem,19vw,19rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.045em]">
            {t("home.heroWord")}
          </h1>
          <p className="rise rise-2 mt-6 max-w-[36ch] text-lg leading-snug text-white/95 md:text-xl">{t("home.heroLead")}</p>
        </div>

        {/* Glass finder */}
        <form onSubmit={find} className="rise rise-3 glass relative mx-auto mb-8 flex w-[calc(100%-2.5rem)] max-w-5xl flex-col gap-3 rounded-[28px] p-3 md:mb-12 md:p-4 lg:flex-row lg:items-center">
          <fieldset className="min-w-0 flex-1">
            <legend className="sr-only">{t("home.cityLegend")}</legend>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:flex-wrap lg:pb-0">
              {CITY_SLUGS.map((slug) => {
                const on = heroCity === slug;
                return (
                  <label key={slug} className="shrink-0">
                    <input type="radio" name="hero-city" value={slug} checked={on} onChange={() => setHeroCity(slug)} className="peer sr-only" />
                    <span
                      className={cx(
                        "inline-flex h-10 cursor-pointer items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors",
                        "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sun",
                        on ? "bg-white text-ink" : "bg-white/12 text-white hover:bg-white/22",
                      )}
                    >
                      {t(`cities.${slug}`)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <RollButton type="submit" className="w-full justify-between lg:w-auto">
            {t("home.find")}
          </RollButton>
        </form>
      </section>

      {/* ================= STATEMENT ================= */}
      <section className="mx-auto w-full max-w-[1320px] px-5 pb-20 pt-24 md:px-10 md:pb-28 md:pt-36">
        <h2 className="max-w-[14ch] text-balance font-display text-[clamp(2.75rem,7.4vw,7.25rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.035em]">
          {t("home.statementA")} <span className="text-brand">{t("home.statementB")}</span>
        </h2>

        <div className="mt-16 grid items-end gap-12 md:mt-24 md:grid-cols-[1fr_1.15fr] md:gap-20">
          <dl className="grid grid-cols-3 gap-6">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dd className="font-display text-[clamp(2.75rem,5vw,4.5rem)] font-bold leading-none tracking-[-0.03em] tabular-nums">{stat.value}</dd>
                <dt className="mt-2 text-sm text-muted-foreground md:text-base">{stat.label}</dt>
              </div>
            ))}
          </dl>
          <p className="max-w-[40ch] text-[clamp(1.25rem,2vw,1.6rem)] font-medium leading-[1.35] tracking-[-0.01em]">
            {t("home.manifesto")
              .split(" ")
              .map((word, i) => (
                <span key={i} className="fill-word">
                  {word}{" "}
                </span>
              ))}
          </p>
        </div>
      </section>

      {/* ================= HOW IT WORKS (brand band) ================= */}
      <section id="how-it-works" className="scroll-mt-24 bg-brand py-20 text-white md:py-28">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <h2 className="font-display text-[clamp(2.25rem,4.6vw,4rem)] font-bold leading-none tracking-[-0.03em]">{t("home.howTitle")}</h2>
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step} className="glass-dark flex flex-col rounded-3xl p-7">
                <span className="tag text-brand-light">[ 0{i + 1} ]</span>
                <h3 className="mt-6 font-display text-2xl font-bold leading-[1.1] tracking-[-0.02em]">{t(`home.steps.${step}.title`)}</h3>
                <p className="mt-3 leading-relaxed text-white/85">{t(`home.steps.${step}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ================= PEOPLE ================= */}
      <section id="hosts" className="scroll-mt-24 py-20 md:py-28">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <div className="flex items-end justify-between gap-6">
            <h2 className={sectionHeading}>
              {t("home.peopleA")} <em className="font-serif font-normal italic tracking-[-0.01em]">{t("home.peopleB")}</em>
            </h2>
            <AppLink href="/hosts" className="hidden whitespace-nowrap pb-3 font-semibold text-brand hover:underline sm:inline-flex">
              {t("home.peopleAll")}
            </AppLink>
          </div>

          {/* Counts are shown only when every host fits on this page; a partial count would mislead. */}
          <CityChips value={peopleCity} onChange={setPeopleCity} counts={everyHostShown ? counts : undefined} className="mt-10" />

          {isPending ? (
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-[4/5]" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <div className="surface-card mt-12 max-w-2xl rounded-3xl p-8 md:p-10">
              <p className="text-lg leading-relaxed text-ink">{t("hosts.empty")}</p>
              <div className="mt-6">
                <RollButton href="/hosts">{t("home.find")}</RollButton>
              </div>
            </div>
          ) : (
            <ul className="mt-12 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((host) => (
                <HostCard key={host.id} host={host} query="" price={data ? t("hosts.priceFrom", { price: format.usd(data.price.totalCents) }) : undefined} />
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ================= CITIES (deep band) ================= */}
      <section className="bg-brand-deep py-20 text-white md:py-28">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <h2 className={sectionHeading}>
            {t("home.lanesA")} <em className="font-serif font-normal italic tracking-[-0.01em]">{t("home.lanesB")}</em>
          </h2>
        </div>

        <ul className="lane mt-12 flex gap-5 overflow-x-auto px-5 pb-6 scroll-px-5 md:px-10 md:scroll-px-10 xl:px-[max(2.5rem,calc((100vw-1320px)/2+2.5rem))] xl:scroll-px-[max(2.5rem,calc((100vw-1320px)/2+2.5rem))]">
          {CITY_SLUGS.map((slug) => {
            const photo = CITY_PHOTO[slug];
            return (
              <li key={slug} className="w-[78vw] shrink-0 sm:w-[340px]">
                <AppLink href={`/hosts?city=${slug}`} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-gradient-to-br from-brand-400 via-brand to-ink">
                    {photo && <Image src={photo} alt={t(`cities.${slug}`)} fill sizes="340px" className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />}
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/70 to-transparent" />
                    <div className="glass absolute inset-x-3 bottom-3 rounded-[18px] px-4 py-3">
                      <span className="block font-display text-2xl font-bold leading-tight">{t(`cities.${slug}`)}</span>
                      <span className="mt-1 line-clamp-2 block text-sm leading-snug text-white/90">{t(`home.cityDesc.${slug}`)}</span>
                    </div>
                  </div>
                </AppLink>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ================= HOST CTA ================= */}
      {me?.role !== "HOST" && (
        <section className="relative overflow-hidden text-white">
          <Image src="/images/namangan-valley.webp" alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-brand/55 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-brand-deep/35 to-brand/40" />
          <div className="relative mx-auto max-w-[1320px] px-5 py-28 md:px-10 md:py-40">
            <h2 className="max-w-[13ch] font-display text-[clamp(3rem,7vw,6.5rem)] font-bold leading-[0.95] tracking-[-0.035em]">
              {t("home.hostA")} <em className="font-serif font-normal italic tracking-[-0.01em]">{t("home.hostB")}</em>
            </h2>
            <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-white/95 md:text-xl">{t("home.hostBody")}</p>
            <div className="mt-10">
              <RollButton href={me ? "/become-host" : "/register?role=HOST"}>{t("nav.becomeHost")}</RollButton>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
