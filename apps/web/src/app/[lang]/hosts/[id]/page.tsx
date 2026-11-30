"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, Lock, MapPin, Star } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { HostReviewDto, PublicHostDto } from "@mezbon/shared";
import { Alert, Avatar, Card, Page, PageLoading, Stars } from "@/components/app-ui";
import { BookingForm } from "@/components/booking-form";
import { ActiveNowBadge, HostPortrait } from "@/components/host-bits";
import { api } from "@/lib/api";
import { useErrorText, useFormat } from "@/lib/hooks";

const sectionTitle = "font-display text-xl font-bold tracking-[-0.01em] text-ink";
const chip = "rounded-full bg-ink/5 px-3.5 py-1.5 text-sm font-semibold text-ink";

export default function HostPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations();
  const router = useRouter();
  const format = useFormat();
  const errorText = useErrorText();

  const host = useQuery({ queryKey: ["host", id], queryFn: () => api<PublicHostDto>(`/hosts/${id}`) });
  const reviews = useQuery({ queryKey: ["host-reviews", id], queryFn: () => api<HostReviewDto[]>(`/hosts/${id}/reviews`) });

  if (host.error) {
    return (
      <Page narrow>
        <Alert tone="danger">{errorText(host.error)}</Alert>
      </Page>
    );
  }
  if (!host.data) return <PageLoading />;
  const h = host.data;
  const label = (ns: "cities" | "languages", key: string) => (t.has(`${ns}.${key}`) ? t(`${ns}.${key}`) : key);

  return (
    <Page>
      <button type="button" onClick={() => router.back()} className="mb-5 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        {t("common.back")}
      </button>
      <div className="grid gap-8 lg:grid-cols-[1fr_26rem]">
        <div className="space-y-8">
          <div className="grid gap-6 sm:grid-cols-[15rem_1fr] sm:items-center">
            <div className="relative aspect-square w-60 max-w-full overflow-hidden rounded-3xl">
              <HostPortrait host={h} />
            </div>
            <div className="min-w-0">
              {h.activeNow ? (
                <ActiveNowBadge className="mb-3" />
              ) : (
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-ink/[0.07] px-3 py-1.5 text-xs font-bold text-muted-foreground">
                  <span className="size-2 rounded-full bg-ink/30" aria-hidden />
                  {t("hosts.notActiveNow")}
                </span>
              )}
              <h1 className="display text-[clamp(2.5rem,5vw,4.25rem)] text-ink">
                {h.firstName} {h.lastName}
              </h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
                {h.age !== null && <span>{t("hosts.age", { age: h.age })}</span>}
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {label("cities", h.city)}
                  {t.has(`regions.${h.city}`) && `, ${t(`regions.${h.city}`)}`}
                </span>
                {/* Only hosts who passed moderation have a public profile. */}
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="size-4 shrink-0 text-brand" aria-hidden />
                  {t("hosts.verifiedShort")}
                </span>
              </p>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="inline-flex gap-0.5" aria-hidden>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={n <= Math.round(h.ratingAvg) ? "size-[18px] fill-sun text-sun" : "size-[18px] fill-ink/10 text-ink/10"} />
                  ))}
                </span>
                {h.ratingCount > 0 && <span className="font-bold tabular-nums text-ink">{h.ratingAvg.toFixed(2)}</span>}
                <span className="text-muted-foreground">
                  {h.ratingCount > 0 && "· "}
                  {t("hosts.reviews", { count: h.ratingCount })}
                </span>
              </p>
              {h.avgResponseMinutes !== null && (
                <p className="mt-1.5 text-sm text-muted-foreground">{t("hosts.respondsUsually", { minutes: Math.max(1, h.avgResponseMinutes) })}</p>
              )}
            </div>
          </div>

          <Card className="space-y-7">
            <section>
              <h2 className={sectionTitle}>{t("hosts.about")}</h2>
              <p className="mt-2 whitespace-pre-line text-lg leading-relaxed text-ink">{h.bio}</p>
              {h.interests.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {h.interests.map((interest) => (
                    <li key={interest} className={chip}>
                      {interest}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="font-semibold text-ink">{t("hosts.speaks")}</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {h.languages.map((l) => (
                  <li key={l.code} className={chip}>
                    {label("languages", l.code)} <span className="font-normal text-muted-foreground">· {t(`levels.${l.level}`)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl bg-ink/5 px-5 py-4">
              <h2 className="font-semibold text-ink">{t("hosts.walkTitle")}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("hosts.walkText")}</p>
            </section>

            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <Lock className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden />
                {t("hosts.phoneNote")}
              </li>
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden />
                {t("hosts.meetingNote")}
              </li>
            </ul>
          </Card>

          <Card>
            <h2 className={sectionTitle}>{t("hosts.reviewsTitle")}</h2>
            {reviews.data?.length ? (
              <ul className="mt-5 space-y-5">
                {reviews.data.map((review) => (
                  <li key={review.id} className="flex gap-3">
                    <Avatar name={review.author.firstName} src={review.author.photoUrl} size={44} />
                    <div>
                      <p className="flex flex-wrap items-center gap-x-2 font-semibold text-ink">
                        {review.author.firstName} <Stars value={review.rating} />
                        <span className="text-sm font-normal text-muted-foreground">{format.date(review.createdAt)}</span>
                      </p>
                      {review.text && <p className="mt-1 leading-relaxed text-ink">{review.text}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">{t("hosts.noReviews")}</p>
            )}
          </Card>
        </div>

        <div className="lg:sticky lg:top-28 lg:h-fit">
          <BookingForm host={h} />
        </div>
      </div>
    </Page>
  );
}
