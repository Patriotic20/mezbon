"use client";

import { Suspense } from "react";
import { useSearchParams } from "@/lib/nav";
import AppShell from "@/components/app/AppShell";
import RequestForm from "@/components/app/RequestForm";
import { PageHeader } from "@/components/app/ui";
import { CITIES } from "@/lib/geo";
import { useAppT } from "@/lib/i18n-app";

function NewRequestInner() {
  const { t } = useAppT();
  const city = useSearchParams().get("city") ?? "";
  return (
    <AppShell>
      <PageHeader title={t.flow.newTitle} lead={t.flow.newLead} />
      <div className="mt-10">
        <RequestForm initialCity={CITIES.some((c) => c.id === city) ? city : ""} />
      </div>
    </AppShell>
  );
}

/** useSearchParams() must sit under Suspense with Next 16 cache components. */
export default function NewRequestPage() {
  return (
    <Suspense>
      <NewRequestInner />
    </Suspense>
  );
}
