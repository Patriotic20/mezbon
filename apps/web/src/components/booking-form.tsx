"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { DEFAULT_UZS_PER_USD, MAX_PEOPLE, usdCentsToUzs, type BookingDto, type PublicHostDto, type QuoteDto } from "@mezbon/shared";
import { api, tashkentInstant } from "@/lib/api";
import { useErrorText, useFormat, useHref, useMe } from "@/lib/hooks";
import { TourFields, tourFromParams, tourToParams, useTourPrice } from "./host-bits";
import { Alert, Button, ButtonLink, Card, Field, Input, Stepper, Textarea } from "./app-ui";

/** The request a guest sends to a host: when, how many people, where to meet. */
export function BookingForm({ host }: { host: PublicHostDto }) {
  const t = useTranslations();
  const format = useFormat();
  const errorText = useErrorText();
  const router = useRouter();
  const toHref = useHref();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const { data: me } = useMe();

  const [tour, setTour] = useState(() => tourFromParams(params));
  const [infants, setInfants] = useState(0);
  const [meetingPoint, setMeetingPoint] = useState("");
  const [note, setNote] = useState("");

  const startAt = tashkentInstant(tour.date, tour.time);
  // No more than ten people in all; if the paying group grows, the infants give way.
  const maxInfants = MAX_PEOPLE - tour.adults - tour.children;
  const infantsCount = Math.min(infants, maxInfants);
  const group = { durationHours: tour.durationHours, adults: tour.adults, children: tour.children, infants: infantsCount };
  // The price on screen is calculated here, at once; the server repeats the same
  // calculation when the request is sent and says whether the host is free.
  const quote = useQuery({
    queryKey: ["quote", host.id, startAt?.toISOString(), group],
    queryFn: () => api<QuoteDto>("/pricing/quote", { method: "POST", body: { hostId: host.id, startAt, ...group } }),
    enabled: startAt !== null,
    placeholderData: keepPreviousData,
  });

  const book = useMutation({
    mutationFn: () =>
      api<BookingDto>("/bookings", {
        method: "POST",
        // No real payment system is connected yet: the API's test provider accepts this token.
        body: { hostId: host.id, startAt, ...group, meetingPoint, note, paymentToken: "tok_test_card" },
      }),
    onSuccess: async (booking) => {
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      router.push(toHref(`/bookings/${booking.id}`));
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    book.mutate();
  };

  const q = quote.data;
  const price = useTourPrice(tour, infantsCount);
  const uzsPerUsd = q?.price.uzsPerUsd ?? DEFAULT_UZS_PER_USD;
  const here = `/hosts/${host.id}?${tourToParams(tour)}`;
  const isSelf = me?.id === host.id;

  return (
    <Card>
      <h2 className="text-lg font-semibold text-brand-900">{t("bookingForm.title")}</h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <TourFields withCity={false} value={tour} onChange={(patch) => setTour({ ...tour, ...patch })} />
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">{t("common.infants")}</span>
          <Stepper label={t("common.infants")} value={infantsCount} min={0} max={maxInfants} onChange={setInfants} />
          <span className="mt-1 block text-xs text-slate-500">{t("bookingForm.ageHint")}</span>
        </div>
        <Field label={t("bookingForm.meetingPoint")} hint={t("bookingForm.meetingPointHint")}>
          <Input required minLength={3} maxLength={300} value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} />
        </Field>
        <Field label={t("bookingForm.note")} hint={t("bookingForm.noteHint")}>
          <Textarea maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>

        {price && (
          <dl className="space-y-1 rounded-xl bg-sand-100 p-4 text-sm">
            <div className="flex items-baseline justify-between text-base font-bold text-brand-900">
              <dt>{t("common.total")}</dt>
              <dd className="font-display text-2xl tabular-nums">{format.usd(price.totalCents)}</dd>
            </div>
            <p className="text-xs text-slate-500">{t("bookingForm.inUzs", { amount: format.uzs(usdCentsToUzs(price.totalCents, uzsPerUsd)) })}</p>
            <p className="pt-1 text-xs text-slate-600">
              {t("bookingForm.samePrice")} {t("bookingForm.costsNote")}
            </p>
          </dl>
        )}

        {quote.error && <Alert tone="danger">{errorText(quote.error)}</Alert>}
        {q?.reason && <Alert tone="warning">{t(`errors.${q.reason}`)}</Alert>}
        {q?.bookable && q.respondBy && <p className="text-sm text-slate-600">{t("bookingForm.respondBy", { time: format.dateTime(q.respondBy) })}</p>}
        {book.error && <Alert tone="danger">{errorText(book.error)}</Alert>}

        {me ? (
          <Button type="submit" variant="accent" className="w-full" loading={book.isPending} disabled={!q?.bookable || isSelf}>
            {startAt ? t("bookingForm.submit") : t("bookingForm.pickDate")}
          </Button>
        ) : (
          <ButtonLink href={`/login?next=${encodeURIComponent(here)}`} variant="accent" className="w-full">
            {t("bookingForm.loginFirst")}
          </ButtonLink>
        )}
        <p className="text-xs text-slate-500">{t("bookingForm.payNote")}</p>
        <Alert tone="info">{t("bookingForm.testMode")}</Alert>
      </form>
    </Card>
  );
}
