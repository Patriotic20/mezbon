"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";
import { TASHKENT_OFFSET_MS, type BookingDto, type HostSearchItemDto, type MeDto } from "@mezbon/shared";
import { BookingActions, Chat, Countdown, groupText } from "@/components/booking-bits";
import { SignedIn } from "@/components/guards";
import { HostCard, StatusBadge, tourToParams } from "@/components/host-bits";
import { Alert, AppLink, Avatar, Button, Card, cx, Page, PageLoading, Stars, Textarea } from "@/components/app-ui";
import { api } from "@/lib/api";
import { useErrorText, useFormat } from "@/lib/hooks";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{children}</dd>
    </div>
  );
}

function ReviewForm({ booking }: { booking: BookingDto }) {
  const t = useTranslations();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");

  const send = useMutation({
    mutationFn: () => api(`/bookings/${booking.id}/review`, { method: "POST", body: { rating, text } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["booking", booking.id] }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div role="radiogroup" aria-label={t("review.rating")} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={String(n)}
            onClick={() => setRating(n)}
            className={cx("flex size-11 items-center justify-center text-3xl", n <= rating ? "text-amber-500" : "text-sand-300")}
          >
            ★
          </button>
        ))}
      </div>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder={t("review.placeholder")} aria-label={t("review.placeholder")} />
      {send.error && <Alert tone="danger">{errorText(send.error)}</Alert>}
      <Button type="submit" loading={send.isPending} disabled={rating === 0}>
        {t("review.submit")}
      </Button>
    </form>
  );
}

function ComplaintForm({ booking }: { booking: BookingDto }) {
  const t = useTranslations();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  const send = useMutation({
    mutationFn: () => api<BookingDto>(`/bookings/${booking.id}/complaint`, { method: "POST", body: { text } }),
    onSuccess: (fresh) => queryClient.setQueryData(["booking", booking.id], fresh),
  });

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-medium text-red-700 underline">
        {t("complaint.open")}
      </button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate();
      }}
      className="space-y-3"
    >
      <p className="text-sm text-slate-600">{t("complaint.hint")}</p>
      <Textarea required minLength={10} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("complaint.open")} />
      {send.error && <Alert tone="danger">{errorText(send.error)}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" variant="danger" loading={send.isPending}>
          {t("complaint.submit")}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          {t("common.back")}
        </Button>
      </div>
    </form>
  );
}

function SimilarHosts({ booking }: { booking: BookingDto }) {
  const t = useTranslations();
  const { data } = useQuery({ queryKey: ["similar", booking.id], queryFn: () => api<HostSearchItemDto[]>(`/bookings/${booking.id}/similar-hosts`) });
  if (!data?.length) return null;

  // Carry the same tour over, so the guest only has to press "send" again.
  const local = new Date(new Date(booking.startAt).getTime() + TASHKENT_OFFSET_MS).toISOString();
  const query = tourToParams({
    city: "",
    date: local.slice(0, 10),
    time: local.slice(11, 16),
    durationHours: booking.durationHours,
    adults: booking.adults,
    children: booking.children,
  }).toString();

  return (
    <section className="mt-16">
      <h2 className="display mb-8 text-[clamp(1.75rem,3vw,2.5rem)] text-ink">{t("booking.similar")}</h2>
      <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((host) => (
          <HostCard key={host.id} host={host} query={query} />
        ))}
      </ul>
    </section>
  );
}

function BookingView({ me }: { me: MeDto }) {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations();
  const format = useFormat();
  const errorText = useErrorText();

  const { data: b, error } = useQuery({
    queryKey: ["booking", id],
    queryFn: () => api<BookingDto>(`/bookings/${id}`),
    // Deadlines pass without anyone clicking; the socket covers the rest.
    refetchInterval: 30_000,
  });

  if (error) {
    return (
      <Page narrow>
        <Alert tone="danger">{errorText(error)}</Alert>
      </Page>
    );
  }
  if (!b) return <PageLoading />;

  const other = b.side === "guest" ? b.host : b.guest;
  const contacts = Object.entries(other.contacts ?? {}).filter((entry): entry is [string, string] => Boolean(entry[1]));
  const fellThrough = b.side === "guest" && (b.status === "DECLINED" || b.status === "EXPIRED");

  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-brand-900">{format.date(b.startAt)}</h1>
        <StatusBadge status={b.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <p className="text-slate-700">{t(`booking.hint.${b.status}.${b.side}`)}</p>
            {b.status === "PENDING" && (
              <p className="mt-2 text-sm text-slate-600">
                {t(b.side === "host" ? "booking.answerIn" : "booking.hostAnswersIn")} <Countdown deadline={b.respondBy} />
              </p>
            )}
            <div className="mt-4">
              <BookingActions booking={b} />
            </div>
            {b.actions.includes("complaint") && (
              <div className="mt-4 border-t border-sand-200 pt-4">
                <ComplaintForm booking={b} />
              </div>
            )}
          </Card>

          {b.actions.includes("review") && (
            <Card>
              <h2 className="mb-3 font-semibold text-brand-900">{t("review.title", { name: b.host.firstName })}</h2>
              <ReviewForm booking={b} />
            </Card>
          )}
          {b.review && (
            <Card>
              <h2 className="font-semibold text-brand-900">{t("review.given")}</h2>
              <p className="mt-2 flex items-center gap-2">
                <Stars value={b.review.rating} /> <span className="text-sm text-slate-700">{b.review.text}</span>
              </p>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-semibold text-brand-900">{t("chat.title", { name: other.firstName })}</h2>
            <Chat booking={b} myId={me.id} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-3">
              <Avatar name={other.firstName} src={other.photoUrl} size={56} />
              <div>
                <p className="text-sm text-slate-500">{t(b.side === "guest" ? "booking.yourHost" : "booking.yourGuest")}</p>
                {b.side === "guest" ? (
                  <AppLink href={`/hosts/${other.id}`} className="text-lg font-semibold text-brand-800 underline">
                    {other.firstName}
                  </AppLink>
                ) : (
                  <p className="text-lg font-semibold text-brand-900">{other.firstName}</p>
                )}
              </div>
            </div>
            {other.contacts ? (
              <dl className="mt-3 border-t border-sand-200 pt-2">
                {contacts.length === 0 && <p className="py-1.5 text-sm text-slate-500">{t("booking.noContacts")}</p>}
                {contacts.map(([kind, value]) => (
                  <Row key={kind} label={t(`booking.contact.${kind}`)}>
                    {kind === "phone" ? (
                      <a href={`tel:${value}`} className="text-brand-700 underline">
                        {value}
                      </a>
                    ) : (
                      value
                    )}
                  </Row>
                ))}
              </dl>
            ) : (
              <p className="mt-3 border-t border-sand-200 pt-3 text-sm text-slate-500">{t("booking.contactsHidden")}</p>
            )}
          </Card>

          <Card>
            <dl>
              <Row label={t("booking.when")}>
                {format.dateTime(b.startAt)} – {format.time(b.endAt)}
              </Row>
              <Row label={t("common.duration")}>{t("common.hours", { count: b.durationHours })}</Row>
              <Row label={t("booking.group")}>{groupText(t, b)}</Row>
              <Row label={t("bookingForm.meetingPoint")}>{b.meetingPoint}</Row>
              <Row label={t("booking.expenses")}>{t(`hosts.${b.expenseMode}`)}</Row>
            </dl>
            {b.note && <p className="mt-2 rounded-xl bg-sand-100 p-3 text-sm text-slate-700">{b.note}</p>}
            <p className="mt-2 text-xs text-slate-500">{t("common.tashkentTime")}</p>
          </Card>

          <Card>
            <dl>
              <Row label={t("bookingForm.tour")}>{format.usd(b.price.tourCents)}</Row>
              {b.price.extrasCents > 0 && <Row label={t("bookingForm.extras")}>{format.usd(b.price.extrasCents)}</Row>}
              <Row label={t("common.total")}>
                <span className="text-base font-bold text-brand-900">{format.usd(b.price.totalCents)}</span>
                <span className="block text-xs font-normal text-slate-500">≈ {format.uzs(b.price.totalUzs)} UZS</span>
              </Row>
              {b.price.hostShareCents !== undefined && (
                <>
                  <Row label={t("booking.platformFee")}>− {format.usd(b.price.platformFeeCents ?? 0)}</Row>
                  <Row label={t("booking.youGet")}>{format.usd(b.price.hostShareCents + b.price.extrasCents)}</Row>
                </>
              )}
              {b.refundCents !== null && b.refundCents > 0 && <Row label={t("booking.refunded")}>{format.usd(b.refundCents)}</Row>}
              {b.payout && (
                <Row label={t(`booking.payout.${b.payout.status}`)}>
                  {format.usd(b.payout.amountCents)}
                  {b.payout.status === "SCHEDULED" && <span className="block text-xs font-normal text-slate-500">{format.dateTime(b.payout.scheduledAt)}</span>}
                </Row>
              )}
            </dl>
          </Card>
        </div>
      </div>

      {fellThrough && <SimilarHosts booking={b} />}
    </Page>
  );
}

export default function BookingPage() {
  return <SignedIn>{(me) => <BookingView me={me} />}</SignedIn>;
}
