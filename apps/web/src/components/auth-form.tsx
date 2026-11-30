"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";
import { useState } from "react";
import type { MeDto } from "@mezbon/shared";
import { api } from "@/lib/api";
import { useErrorText, useHref, useSessionChanged } from "@/lib/hooks";
import { Alert, AppLink, Button, Card, Field, Input, Page } from "./app-ui";

/** Only paths inside the app are accepted as a place to return to after signing in. */
export function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : null;
}

export function LoginForm() {
  const t = useTranslations();
  const errorText = useErrorText();
  const router = useRouter();
  const toHref = useHref();
  const sessionChanged = useSessionChanged();
  const next = safeNext(useSearchParams().get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = useMutation({
    mutationFn: () => api<MeDto>("/auth/login", { method: "POST", body: { email, password } }),
    onSuccess: async (me) => {
      await sessionChanged();
      router.push(toHref(next ?? (me.role === "HOST" ? "/host" : "/hosts")));
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit.mutate();
  };

  return (
    <Page narrow title={t("auth.loginTitle")}>
      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label={t("auth.email")}>
            <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label={t("auth.password")}>
            <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {submit.error && <Alert tone="danger">{errorText(submit.error)}</Alert>}
          <Button type="submit" className="w-full" loading={submit.isPending}>
            {t("auth.loginSubmit")}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t("auth.loginSwitch")}{" "}
          <AppLink href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand underline">
            {t("auth.registerSubmit")}
          </AppLink>
        </p>
      </Card>
    </Page>
  );
}
