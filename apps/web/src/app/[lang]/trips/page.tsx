"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/locale-link";
import { useRouter } from "@/lib/nav";
import AppShell from "@/components/app/AppShell";
import RequestSummary from "@/components/app/RequestSummary";
import RollButton from "@/components/RollButton";
import { Empty, PageHeader, Skeleton } from "@/components/app/ui";
import { api, type TourRequest } from "@/lib/api";
import { useSession } from "@/context/SessionContext";
import { useAppT } from "@/lib/i18n-app";

const ACTIVE = ["pending", "confirmed", "disputed"];

export default function TripsPage() {
  const { t } = useAppT();
  const router = useRouter();
  const { me, ready } = useSession();
  const [list, setList] = useState<TourRequest[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!me) {
      router.replace("/auth/login?next=/trips");
      return;
    }
    if (me.session.role === "host") {
      router.replace("/host");
      return;
    }
    const load = () => api.listMyRequests().then(setList).catch(() => setList([]));
    load();
    window.addEventListener("lokafy-mock-change", load);
    return () => window.removeEventListener("lokafy-mock-change", load);
  }, [me, ready, router]);

  const active = list?.filter((r) => ACTIVE.includes(r.status)) ?? [];
  const past = list?.filter((r) => !ACTIVE.includes(r.status)) ?? [];

  return (
    <AppShell>
      <PageHeader title={t.trips.title}>
        <RollButton href="/hosts">{t.trips.findHost}</RollButton>
      </PageHeader>

      {list === null ? (
        <div className="mt-10 flex flex-col gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : list.length === 0 ? (
        <div className="mt-10">
          <Empty text={t.trips.empty}>
            <Link href="/hosts" className="font-semibold text-brand hover:underline">{t.trips.findHost}</Link>
          </Empty>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display font-bold text-2xl">{t.trips.upcoming}</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {active.map((r) => (
                  <RequestSummary key={r.id} r={r} href={`/trips/${r.id}`} perspective="guest" />
                ))}
              </ul>
            </section>
          )}
          {past.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display font-bold text-2xl">{t.trips.past}</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {past.map((r) => (
                  <RequestSummary key={r.id} r={r} href={`/trips/${r.id}`} perspective="guest" />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </AppShell>
  );
}
