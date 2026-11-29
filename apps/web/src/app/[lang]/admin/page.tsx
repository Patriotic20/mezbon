"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { AdminBookingDto, AdminComplaintDto, AdminHostDto, AdminPartyDto, AdminPayoutDto } from "@mezbon/shared";
import LokafyFooter from "@/components/LokafyFooter";
import LokafyNavbar from "@/components/LokafyNavbar";
import { SignedIn } from "@/components/guards";
import { StatusBadge } from "@/components/host-bits";
import { Alert, Avatar, Badge, Button, Card, Empty, Input, Page, PageLoading, Textarea } from "@/components/app-ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/fetcher";
import { useErrorText, useFormat } from "@/lib/hooks";
import { formatPhone } from "@/lib/phone";

const TABS = ["hosts", "complaints", "bookings", "payouts"] as const;

const party = (p: AdminPartyDto) => `${p.firstName} ${p.lastName ?? ""}`.trim();

function HostsTab() {
  const t = useTranslations();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const { data } = useQuery({ queryKey: ["admin", "hosts"], queryFn: () => api<AdminHostDto[]>("/admin/hosts", { query: { status: "PENDING" } }) });

  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      api(`/admin/hosts/${id}/decision`, { method: "POST", body: { approve, reason: reasons[id] ?? "" } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "hosts"] }),
  });

  if (!data) return <PageLoading />;
  if (data.length === 0) return <Empty title={t("admin.noHosts")} />;
  return (
    <div className="space-y-4">
      {decide.error && <Alert tone="danger">{errorText(decide.error)}</Alert>}
      {data.map((host) => (
        <Card key={host.id}>
          <div className="flex flex-wrap items-start gap-4">
            <Avatar name={host.firstName} src={host.photoUrl} size={72} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-lg font-semibold text-brand-900">
                {host.lastName} {host.firstName} {host.patronymic}
              </p>
              <p className="text-slate-600">
                {host.email} · {formatPhone(host.phone)} · {host.birthYear} · {t(`gender.${host.gender}`)}
              </p>
              <p className="mt-1 text-slate-600">
                {host.hostProfile?.city} · {host.languages.map((l) => `${l.code} (${t(`levels.${l.level}`)})`).join(", ")}
              </p>
              <p className="mt-2 whitespace-pre-line text-slate-800">{host.hostProfile?.bio}</p>
              <p className="mt-2 text-slate-600">
                {t("host.cardSaved", { last4: host.hostProfile?.payoutCardLast4 ?? "—" })}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sand-200 pt-4">
            <Button variant="accent" loading={decide.isPending} onClick={() => decide.mutate({ id: host.id, approve: true })}>
              {t("admin.approve")}
            </Button>
            <Input
              className="max-w-xs"
              placeholder={t("admin.rejectReason")}
              aria-label={t("admin.rejectReason")}
              value={reasons[host.id] ?? ""}
              onChange={(e) => setReasons({ ...reasons, [host.id]: e.target.value })}
            />
            <Button variant="danger" disabled={decide.isPending || !reasons[host.id]?.trim()} onClick={() => decide.mutate({ id: host.id, approve: false })}>
              {t("admin.reject")}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function ComplaintsTab() {
  const t = useTranslations();
  const format = useFormat();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data } = useQuery({ queryKey: ["admin", "complaints"], queryFn: () => api<AdminComplaintDto[]>("/admin/complaints", { query: { status: "OPEN" } }) });

  const decide = useMutation({
    mutationFn: ({ id, inFavourOf }: { id: string; inFavourOf: "GUEST" | "HOST" }) =>
      api(`/admin/complaints/${id}/decision`, { method: "POST", body: { inFavourOf, resolution: notes[id] ?? "" } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });

  if (!data) return <PageLoading />;
  if (data.length === 0) return <Empty title={t("admin.noComplaints")} />;
  return (
    <div className="space-y-4">
      {decide.error && <Alert tone="danger">{errorText(decide.error)}</Alert>}
      {data.map((c) => {
        const ready = (notes[c.id]?.trim().length ?? 0) >= 3;
        return (
          <Card key={c.id}>
            <p className="text-sm text-slate-500">
              {format.dateTime(c.createdAt)} · {t("admin.from")} {party(c.author)} ({c.author.id === c.booking.guest.id ? t("admin.guest") : t("admin.host")})
            </p>
            <p className="mt-2 whitespace-pre-line text-slate-900">{c.text}</p>
            <dl className="mt-3 grid gap-x-6 gap-y-1 rounded-xl bg-sand-100 p-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">{t("admin.guest")}</dt>
                <dd>
                  {party(c.booking.guest)} · {formatPhone(c.booking.guest.phone) || c.booking.guest.email}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{t("admin.host")}</dt>
                <dd>
                  {c.booking.host ? `${party(c.booking.host)} · ${formatPhone(c.booking.host.phone) || c.booking.host.email}` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{t("booking.when")}</dt>
                <dd>{format.dateTime(c.booking.startAt)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t("common.total")}</dt>
                <dd>{format.usd(c.booking.totalCents)}</dd>
              </div>
            </dl>
            <Textarea
              className="mt-3"
              placeholder={t("admin.resolution")}
              aria-label={t("admin.resolution")}
              value={notes[c.id] ?? ""}
              onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" disabled={!ready || decide.isPending} onClick={() => decide.mutate({ id: c.id, inFavourOf: "GUEST" })}>
                {t("admin.refundGuest")}
              </Button>
              <Button variant="secondary" disabled={!ready || decide.isPending} onClick={() => decide.mutate({ id: c.id, inFavourOf: "HOST" })}>
                {t("admin.payHost")}
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="bg-sand-100 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-sand-100 [&_td]:px-4 [&_td]:py-3">{children}</tbody>
      </table>
    </div>
  );
}

function BookingsTab() {
  const t = useTranslations();
  const format = useFormat();
  const { data } = useQuery({ queryKey: ["admin", "bookings"], queryFn: () => api<AdminBookingDto[]>("/admin/bookings") });
  if (!data) return <PageLoading />;
  if (data.length === 0) return <Empty title={t("admin.noBookings")} />;
  return (
    <Table head={[t("booking.when"), t("admin.guest"), t("admin.host"), t("admin.status"), t("common.total"), t("admin.platform")]}>
      {data.map((b) => (
        <tr key={b.id}>
          <td>{format.dateTime(b.startAt)}</td>
          <td>{party(b.guest)}</td>
          <td>{b.host ? party(b.host) : "—"}</td>
          <td>
            <StatusBadge status={b.status} />
          </td>
          <td className="tabular-nums">{format.usd(b.totalCents)}</td>
          <td className="tabular-nums">{b.platformEarnedCents === null ? "—" : format.usd(b.platformEarnedCents)}</td>
        </tr>
      ))}
    </Table>
  );
}

function PayoutsTab() {
  const t = useTranslations();
  const format = useFormat();
  const { data } = useQuery({ queryKey: ["admin", "payouts"], queryFn: () => api<AdminPayoutDto[]>("/admin/payouts") });
  if (!data) return <PageLoading />;
  if (data.length === 0) return <Empty title={t("admin.noPayouts")} />;
  return (
    <Table head={[t("admin.host"), t("admin.amount"), t("admin.status"), t("admin.scheduled"), t("admin.sent")]}>
      {data.map((p) => (
        <tr key={p.id}>
          <td>{party(p.host)}</td>
          <td className="tabular-nums">{format.usd(p.amountCents)}</td>
          <td>
            <Badge tone={p.status === "SENT" ? "success" : p.status === "CANCELLED" ? "danger" : "warning"}>{t(`booking.payout.${p.status}`)}</Badge>
          </td>
          <td>{format.dateTime(p.scheduledAt)}</td>
          <td>{p.sentAt ? format.dateTime(p.sentAt) : "—"}</td>
        </tr>
      ))}
    </Table>
  );
}

function AdminPanel() {
  const t = useTranslations("admin");
  return (
    <Page title={t("title")}>
      {/* Only the open tab is mounted, so each list is fetched when it is first looked at. */}
      <Tabs defaultValue="hosts">
        {/* The strip scrolls sideways on a phone. The 5px of padding is where the active tab's underline sits. */}
        <div className="mb-6 overflow-x-auto border-b border-border pb-[5px] [scrollbar-width:none]">
          <TabsList variant="line" className="justify-start gap-1 group-data-horizontal/tabs:h-11">
            {TABS.map((name) => (
              <TabsTrigger key={name} value={name} className="flex-none px-4 font-semibold">
                {t(`tabs.${name}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="hosts">
          <HostsTab />
        </TabsContent>
        <TabsContent value="complaints">
          <ComplaintsTab />
        </TabsContent>
        <TabsContent value="bookings">
          <BookingsTab />
        </TabsContent>
        <TabsContent value="payouts">
          <PayoutsTab />
        </TabsContent>
      </Tabs>
    </Page>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <LokafyNavbar />
      <main className="grow">
        <SignedIn role="ADMIN">{() => <AdminPanel />}</SignedIn>
      </main>
      <LokafyFooter />
    </div>
  );
}
