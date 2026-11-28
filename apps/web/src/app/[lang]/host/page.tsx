"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { BookingDto, MeDto } from "@mezbon/shared";
import { BookingRow } from "@/components/booking-bits";
import { SignedIn } from "@/components/guards";
import { Alert, ButtonLink, Card, Empty, Page, PageLoading } from "@/components/app-ui";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useErrorText, useFormat, useNow } from "@/lib/hooks";

function ActiveNowToggle({ me }: { me: MeDto }) {
  const t = useTranslations("dashboard");
  const format = useFormat();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const until = me.hostProfile?.activeNowUntil ?? null;
  // The server clears nothing when the time runs out; a past timestamp simply means "off".
  const now = useNow();
  const active = until !== null && new Date(until).getTime() > now;

  const toggle = useMutation({
    mutationFn: () => api("/me/host-profile/active-now", { method: "PATCH", body: { active: !active } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
  });

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="max-w-xl">
        <h2 className="font-semibold text-brand-900">{t("activeNow")}</h2>
        <p className="mt-1 text-sm text-slate-600">{active && until ? t("activeUntil", { time: format.time(until) }) : t("activeNowHint")}</p>
        {toggle.error && <p className="mt-1 text-sm text-red-700">{errorText(toggle.error)}</p>}
      </div>
      <Switch size="lg" checked={active} onCheckedChange={() => toggle.mutate()} disabled={toggle.isPending} aria-label={t("activeNow")} />
    </Card>
  );
}

function Section({ title, bookings, empty }: { title: string; bookings: BookingDto[]; empty: string }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-brand-900">
        {title} {bookings.length > 0 && <span className="font-normal text-slate-500">· {bookings.length}</span>}
      </h2>
      {bookings.length ? (
        <div className="space-y-3">
          {bookings.map((b) => (
            <BookingRow key={b.id} booking={b} />
          ))}
        </div>
      ) : (
        <Empty title={empty} />
      )}
    </section>
  );
}

function Dashboard({ me }: { me: MeDto }) {
  const t = useTranslations();
  const format = useFormat();
  const errorText = useErrorText();
  const status = me.hostProfile?.verificationStatus ?? "DRAFT";

  const { data, error } = useQuery({
    queryKey: ["bookings", "host"],
    queryFn: () => api<BookingDto[]>("/bookings", { query: { side: "host" } }),
    refetchInterval: 30_000,
  });

  if (status !== "APPROVED") {
    return (
      <Page narrow title={t("dashboard.title")}>
        <Alert tone={status === "REJECTED" ? "danger" : "warning"} className="mb-4">
          {t(`host.status.${status}`)}
        </Alert>
        <ButtonLink href="/become-host">{t("host.editProfile")}</ButtonLink>
      </Page>
    );
  }
  if (error) {
    return (
      <Page narrow>
        <Alert tone="danger">{errorText(error)}</Alert>
      </Page>
    );
  }
  if (!data) return <PageLoading />;

  const requests = data.filter((b) => b.status === "PENDING").reverse();
  const upcoming = data.filter((b) => b.status === "CONFIRMED").reverse();
  const past = data.filter((b) => b.status !== "PENDING" && b.status !== "CONFIRMED");
  const paid = data.filter((b) => b.payout?.status === "SENT").reduce((sum, b) => sum + (b.payout?.amountCents ?? 0), 0);
  const waiting = data.filter((b) => b.payout?.status === "SCHEDULED").reduce((sum, b) => sum + (b.payout?.amountCents ?? 0), 0);

  return (
    <Page title={t("dashboard.title")} actions={<ButtonLink href="/become-host" variant="secondary">{t("host.editProfile")}</ButtonLink>}>
      <div className="space-y-8">
        <ActiveNowToggle me={me} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-sm text-slate-500">{t("dashboard.paidOut")}</p>
            <p className="mt-1 text-2xl font-bold text-brand-900">{format.usd(paid)}</p>
          </Card>
          <Card>
            <p className="text-sm text-slate-500">{t("dashboard.waiting")}</p>
            <p className="mt-1 text-2xl font-bold text-brand-900">{format.usd(waiting)}</p>
          </Card>
          <Card>
            <p className="text-sm text-slate-500">{t("dashboard.rating")}</p>
            <p className="mt-1 text-2xl font-bold text-brand-900">
              {me.hostProfile?.ratingCount ? me.hostProfile.ratingAvg.toFixed(1) : "—"}
              <span className="ml-2 text-sm font-normal text-slate-500">{t("hosts.reviews", { count: me.hostProfile?.ratingCount ?? 0 })}</span>
            </p>
          </Card>
        </div>
        <Section title={t("dashboard.requests")} bookings={requests} empty={t("dashboard.noRequests")} />
        <Section title={t("dashboard.upcoming")} bookings={upcoming} empty={t("dashboard.noUpcoming")} />
        {past.length > 0 && <Section title={t("dashboard.past")} bookings={past} empty="" />}
      </div>
    </Page>
  );
}

export default function HostDashboardPage() {
  return <SignedIn role="HOST">{(me) => <Dashboard me={me} />}</SignedIn>;
}
