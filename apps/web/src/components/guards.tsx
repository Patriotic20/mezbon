"use client";

import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { MeDto, Role } from "@mezbon/shared";
import { useMe } from "@/lib/hooks";
import { Alert, ButtonLink, Page, PageLoading } from "./app-ui";

/**
 * Renders its children only for a signed-in user (optionally of one role).
 * This is a courtesy for the visitor; the API enforces access on every request.
 */
export function SignedIn({ role, children }: { role?: Role; children: (me: MeDto) => ReactNode }) {
  const t = useTranslations();
  const { data: me, isPending } = useMe();
  const pathname = usePathname();
  const locale = useLocale();

  if (isPending) return <PageLoading />;
  if (!me) {
    const here = pathname.replace(new RegExp(`^/${locale}`), "") || "/";
    return (
      <Page narrow>
        <Alert tone="info" className="mb-4">
          {t("auth.required")}
        </Alert>
        <ButtonLink href={`/auth/login?next=${encodeURIComponent(here)}`}>{t("nav.login")}</ButtonLink>
      </Page>
    );
  }
  if (role && me.role !== role) {
    return (
      <Page narrow>
        <Alert tone="warning">{t("errors.FORBIDDEN")}</Alert>
      </Page>
    );
  }
  return <>{children(me)}</>;
}
