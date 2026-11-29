"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { GENDERS, LANGUAGE_CODES, type HostSearchDto } from "@mezbon/shared";
import { Alert, Button, Card, cx, Empty, Field, Page, Select, Skeleton } from "@/components/app-ui";
import { CityChips, HostCard, TourFields, tourFromParams, tourToParams, useTourPrice } from "@/components/host-bits";
import { api, tashkentInstant } from "@/lib/api";
import { useErrorText, useFormat, useHref } from "@/lib/hooks";

export default function HostsPage() {
  const t = useTranslations();
  const params = useSearchParams();
  const router = useRouter();
  const toHref = useHref();
  const errorText = useErrorText();
  const format = useFormat();
  // On a phone the filters start folded away, so the hosts are what the page opens on.
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The URL is the state: a search can be shared or reloaded as it is.
  const tour = tourFromParams(params);
  const language = params.get("language") ?? "";
  const gender = params.get("gender") ?? "";
  const page = Number(params.get("page") ?? "1") || 1;
  const startAt = tashkentInstant(tour.date, tour.time);

  const update = (patch: Record<string, string | number | undefined>, keepPage = false) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      if (value === "") next.delete(key);
      else next.set(key, String(value));
    }
    if (!keepPage) next.delete("page");
    router.replace(`${toHref("/hosts")}?${next}`, { scroll: keepPage });
  };

  const { data, error, isPending, isPlaceholderData } = useQuery({
    queryKey: ["hosts", params.toString()],
    queryFn: () =>
      api<HostSearchDto>("/hosts", {
        query: {
          city: tour.city,
          startAt: startAt?.toISOString(),
          durationHours: tour.durationHours,
          adults: tour.adults,
          children: tour.children,
          language,
          gender,
          page,
        },
      }),
    placeholderData: keepPreviousData,
  });

  const pages = data ? Math.ceil(data.total / data.pageSize) : 0;
  // Shown from the local calculation, so it changes with the filters before the server answers.
  const localPrice = useTourPrice(tour);
  const price = localPrice ? format.usd(localPrice.totalCents) : data ? format.usd(data.price.totalCents) : "";
  const carry = tourToParams(tour).toString();

  return (
    <Page title={t("hosts.title")} lead={t("hosts.lead")}>
      <CityChips value={tour.city} onChange={(city) => update({ city })} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[20rem_1fr]">
        <div className="lg:sticky lg:top-28 lg:h-fit">
          <Button variant="secondary" className="lg:hidden" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal className="size-4" aria-hidden />
            {t("hosts.filters")}
          </Button>
          <Card className={cx("mt-4 grid gap-5 sm:grid-cols-2 lg:mt-0 lg:grid lg:grid-cols-1", !filtersOpen && "hidden")}>
            <TourFields withCity={false} value={tour} onChange={(patch) => update({ ...patch })} />
            <Field label={t("common.language")}>
              <Select value={language} onChange={(e) => update({ language: e.target.value })}>
                <option value="">{t("common.any")}</option>
                {LANGUAGE_CODES.map((code) => (
                  <option key={code} value={code}>
                    {t(`languages.${code}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("hosts.hostGender")}>
              <Select value={gender} onChange={(e) => update({ gender: e.target.value })}>
                <option value="">{t("common.any")}</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {t(`gender.${g}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </Card>
        </div>

        <div>
          {error ? (
            <Alert tone="danger">{errorText(error)}</Alert>
          ) : isPending ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-[4/5]" />
              ))}
            </div>
          ) : data.total === 0 ? (
            <Empty title={t("hosts.empty")} />
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <p className="text-muted-foreground">{t("hosts.found", { count: data.total })}</p>
                {/* One price for the tour chosen in the filters, whoever the host is. */}
                <p className="text-ink">
                  <span className="font-display text-2xl font-bold tabular-nums">{price}</span> <span className="text-muted-foreground">{t("hosts.priceLine")}</span>
                </p>
              </div>
              <ul className={cx("grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3", isPlaceholderData && "opacity-60")}>
                {data.items.map((host) => (
                  <HostCard key={host.id} host={host} query={carry} price={price} />
                ))}
              </ul>
              {pages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-4">
                  <Button variant="secondary" disabled={page <= 1} onClick={() => update({ page: page - 1 }, true)}>
                    ← {t("common.prev")}
                  </Button>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {page} / {pages}
                  </span>
                  <Button variant="secondary" disabled={page >= pages} onClick={() => update({ page: page + 1 }, true)}>
                    {t("common.next")} →
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
