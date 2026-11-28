"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { HostReviewDto, PublicHostDto } from "@mezbon/shared";
import { Alert, Avatar, Card, Page, PageLoading, Stars } from "@/components/app-ui";
import { BookingForm } from "@/components/booking-form";
import { HostFacts, HostPortrait } from "@/components/host-bits";
import { api } from "@/lib/api";
import { useErrorText, useFormat } from "@/lib/hooks";

const sectionTitle = "font-display text-xl font-bold tracking-[-0.01em] text-ink";

export default function HostPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations();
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
      <div className="grid gap-8 lg:grid-cols-[1fr_26rem]">
        <div className="space-y-8">
          <div className="grid gap-6 sm:grid-cols-[minmax(0,18rem)_1fr] sm:items-end">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl">
              <HostPortrait host={h} />
            </div>
            <div>
              <p className="text-muted-foreground">{label("cities", h.city)}</p>
              <h1 className="display mt-1 flex items-center gap-3 text-[clamp(2.5rem,5vw,4.25rem)] text-ink">
                <span>
                  {h.firstName}
                  {h.age !== null && <span className="font-normal text-muted-foreground">, {h.age}</span>}
                </span>
                {/* Only hosts who passed moderation have a public profile. */}
                <BadgeCheck className="size-8 shrink-0 text-brand" aria-label={t("hosts.verified")} />
              </h1>
              <div className="mt-4">
                <HostFacts host={h} />
              </div>
            </div>
          </div>

          <Card className="space-y-7">
            <section>
              <h2 className={sectionTitle}>{t("hosts.about")}</h2>
              <p className="mt-2 whitespace-pre-line text-lg leading-relaxed text-ink">{h.bio}</p>
              {h.interests.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {h.interests.map((interest) => (
                    <li key={interest} className="rounded-full bg-ink/5 px-3.5 py-1.5 text-sm font-semibold text-ink">
                      {interest}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className={sectionTitle}>{t("hosts.speaks")}</h2>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-ink">
                {h.languages.map((l) => (
                  <li key={l.code}>
                    {label("languages", l.code)} <span className="text-muted-foreground">· {t(`levels.${l.level}`)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className={sectionTitle}>{t(`hosts.${h.expenseMode}`)}</h2>
              <p className="mt-2 leading-relaxed text-ink">
                {t(`hosts.${h.expenseMode}_hint`)}
                {h.extrasPerPersonCents > 0 && ` ${t("hosts.extrasPerPerson", { amount: format.usd(h.extrasPerPersonCents) })}`}
              </p>
            </section>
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
