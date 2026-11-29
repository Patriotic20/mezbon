"use client";

import React, { Suspense, useState } from "react";
import Link from "@/components/locale-link";
import { useRouter, useSearchParams } from "@/lib/nav";
import AppShell from "@/components/app/AppShell";
import RollButton from "@/components/RollButton";
import { Alert, Field, Panel, inputCls } from "@/components/app/ui";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/context/SessionContext";
import { errorText, useAppT } from "@/lib/i18n-app";

function LoginForm() {
  const { t } = useAppT();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const s = await api.login(email, password);
      await refresh();
      router.push(next && next.startsWith("/") ? next : s.role === "host" ? "/host" : "/hosts");
    } catch (err) {
      setError(errorText(t, err instanceof ApiError ? err.code : ""));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h1 className="font-display font-bold text-5xl tracking-[-0.03em]">{t.auth.loginTitle}</h1>
      <Panel className="mt-8">
        <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
          <Field label={t.auth.email} htmlFor="login-email">
            <input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </Field>
          <Field label={t.auth.password} htmlFor="login-password">
            <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
          </Field>
          {error && <Alert tone="warn">{error}</Alert>}
          <RollButton type="submit" className="justify-between w-full">
            {busy ? t.common.loading : t.auth.login}
          </RollButton>
        </form>
        <p className="mt-6 text-sm text-muted">
          {t.auth.noAccount}{" "}
          <Link href="/auth/register" className="font-semibold text-brand hover:underline">
            {t.auth.register}
          </Link>
        </p>
      </Panel>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AppShell>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AppShell>
  );
}
