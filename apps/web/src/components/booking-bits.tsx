"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { BookingAction, BookingDto, MessageDto } from "@mezbon/shared";
import { api } from "@/lib/api";
import { useCountdown, useErrorText, useFormat, useNow } from "@/lib/hooks";
import { StatusBadge } from "./host-bits";
import { Alert, AppLink, Avatar, Button, cx, Input } from "./app-ui";

/** "1:04:09" or "14:09" until the deadline. */
export function Countdown({ deadline }: { deadline: string }) {
  const left = useCountdown(deadline);
  const s = Math.floor(left / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const text = s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  return <span className={cx("font-mono font-semibold tabular-nums", s < 300 ? "text-red-600" : "text-amber-700")}>{text}</span>;
}

export function groupText(t: ReturnType<typeof useTranslations>, b: Pick<BookingDto, "adults" | "children" | "infants">): string {
  return [
    t("booking.nAdults", { count: b.adults }),
    b.children > 0 && t("booking.nChildren", { count: b.children }),
    b.infants > 0 && t("booking.nInfants", { count: b.infants }),
  ]
    .filter(Boolean)
    .join(", ");
}

/** One line of a bookings list. */
export function BookingRow({ booking }: { booking: BookingDto }) {
  const t = useTranslations();
  const format = useFormat();
  const other = booking.side === "guest" ? booking.host : booking.guest;
  const money = booking.side === "host" && booking.price.hostShareCents !== undefined ? booking.price.hostShareCents + booking.price.extrasCents : booking.price.totalCents;

  return (
    <AppLink href={`/bookings/${booking.id}`} className="flex items-center gap-4 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm hover:shadow-md">
      <Avatar name={other.firstName} src={other.photoUrl} size={48} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-brand-900">
          {other.firstName} <StatusBadge status={booking.status} />
        </p>
        <p className="text-sm text-slate-600">
          {format.dateTime(booking.startAt)} · {t("common.hours", { count: booking.durationHours })} · {groupText(t, booking)}
        </p>
        {booking.status === "PENDING" && (
          <p className="text-sm text-slate-600">
            {t(booking.side === "host" ? "booking.answerIn" : "booking.hostAnswersIn")} <Countdown deadline={booking.respondBy} />
          </p>
        )}
      </div>
      <span className="text-lg font-bold text-brand-800">{format.usd(money)}</span>
    </AppLink>
  );
}

const ACTION_STYLE: Partial<Record<BookingAction, "primary" | "accent" | "secondary" | "danger">> = {
  accept: "accent",
  complete: "accent",
  decline: "secondary",
  cancel: "danger",
  "no-show": "danger",
};

/**
 * Accept, decline, cancel, confirm the tour, report a no-show: whichever the
 * API says this person may do now. Each asks once more before it happens.
 */
export function BookingActions({ booking }: { booking: BookingDto }) {
  const t = useTranslations();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<BookingAction | null>(null);
  const now = useNow();

  const act = useMutation({
    mutationFn: (action: BookingAction) => api<BookingDto>(`/bookings/${booking.id}/${action}`, { method: "POST", body: {} }),
    onSuccess: (fresh) => {
      queryClient.setQueryData(["booking", booking.id], fresh);
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setAsking(null);
    },
    // Someone else changed the booking in the meantime: show it as it is now.
    onError: () => void queryClient.invalidateQueries({ queryKey: ["booking", booking.id] }),
  });

  const buttons = booking.actions.filter((a): a is keyof typeof ACTION_STYLE & BookingAction => a in ACTION_STYLE);
  if (buttons.length === 0) return null;

  // A confirmed tour cancelled by the guest under 24 hours ahead costs them half.
  const lateCancel = booking.side === "guest" && booking.status === "CONFIRMED" && new Date(booking.startAt).getTime() - now < 24 * 3600 * 1000;
  const question = (action: BookingAction) =>
    action === "cancel" && booking.status === "CONFIRMED"
      ? t(booking.side === "host" ? "booking.ask.cancelHost" : lateCancel ? "booking.ask.cancelLate" : "booking.ask.cancelEarly")
      : t(`booking.ask.${action}`);

  return (
    <div className="space-y-3">
      {asking ? (
        <div className="rounded-xl bg-sand-100 p-4">
          <p className="text-sm text-slate-800">{question(asking)}</p>
          <div className="mt-3 flex gap-2">
            <Button variant={ACTION_STYLE[asking]} loading={act.isPending} onClick={() => act.mutate(asking)}>
              {t(`booking.actions.${asking}`)}
            </Button>
            <Button variant="ghost" disabled={act.isPending} onClick={() => setAsking(null)}>
              {t("common.back")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {buttons.map((action) => (
            <Button key={action} variant={ACTION_STYLE[action]} onClick={() => setAsking(action)}>
              {t(`booking.actions.${action}`)}
            </Button>
          ))}
        </div>
      )}
      {act.error && <Alert tone="danger">{errorText(act.error)}</Alert>}
    </div>
  );
}

/** The conversation between guest and host. New messages arrive over the socket. */
export function Chat({ booking, myId }: { booking: BookingDto; myId: string }) {
  const t = useTranslations("chat");
  const format = useFormat();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const key = ["messages", booking.id];

  const { data: messages } = useQuery({ queryKey: key, queryFn: () => api<MessageDto[]>(`/bookings/${booking.id}/messages`), refetchInterval: 30_000 });
  const send = useMutation({
    mutationFn: (body: string) => api<MessageDto>(`/bookings/${booking.id}/messages`, { method: "POST", body: { text: body } }),
    onSuccess: (message) => {
      setText("");
      queryClient.setQueryData<MessageDto[]>(key, (old = []) => (old.some((m) => m.id === message.id) ? old : [...old, message]));
    },
  });

  const count = messages?.length ?? 0;
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [count]);

  const canSend = booking.actions.includes("chat");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) send.mutate(text.trim());
  };

  return (
    <div>
      <div className="max-h-96 min-h-32 space-y-2 overflow-y-auto rounded-xl bg-sand-100 p-3" aria-live="polite">
        {count === 0 && <p className="py-8 text-center text-sm text-slate-500">{t("empty")}</p>}
        {messages?.map((m) => {
          const mine = m.senderId === myId;
          return (
            <div key={m.id} className={cx("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cx("max-w-[80%] rounded-2xl px-3 py-2 text-sm", mine ? "bg-brand-600 text-white" : "bg-white text-slate-800")}>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={cx("mt-0.5 text-right text-[11px]", mine ? "text-brand-100" : "text-slate-400")}>{format.time(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      {canSend ? (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder={t("placeholder")} aria-label={t("placeholder")} />
          <Button type="submit" loading={send.isPending} disabled={!text.trim()}>
            {t("send")}
          </Button>
        </form>
      ) : (
        <p className="mt-2 text-xs text-slate-500">{t("closed")}</p>
      )}
      {canSend && !booking.confirmedAt && <p className="mt-2 text-xs text-slate-500">{t("maskedHint")}</p>}
      {send.error && (
        <Alert tone="danger" className="mt-2">
          {errorText(send.error)}
        </Alert>
      )}
    </div>
  );
}
