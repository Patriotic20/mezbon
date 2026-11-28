"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { BookingDto } from "@mezbon/shared";
import { BookingRow } from "@/components/booking-bits";
import { SignedIn } from "@/components/guards";
import { Alert, ButtonLink, Empty, Page, PageLoading } from "@/components/app-ui";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/hooks";

/** The tours the signed-in person has asked for, as a guest. Hosts see incoming requests on their dashboard. */
function MyBookings() {
  const t = useTranslations();
  const errorText = useErrorText();
  const { data, error } = useQuery({
    queryKey: ["bookings", "guest"],
    queryFn: () => api<BookingDto[]>("/bookings", { query: { side: "guest" } }),
  });

  return (
    <Page title={t("bookings.title")}>
      {error ? (
        <Alert tone="danger">{errorText(error)}</Alert>
      ) : !data ? (
        <PageLoading />
      ) : data.length === 0 ? (
        <Empty title={t("bookings.empty")}>
          <ButtonLink href="/hosts">{t("home.find")}</ButtonLink>
        </Empty>
      ) : (
        <div className="space-y-3">
          {data.map((booking) => (
            <BookingRow key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </Page>
  );
}

export default function BookingsPage() {
  return <SignedIn>{() => <MyBookings />}</SignedIn>;
}
