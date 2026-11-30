"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { GENDERS, LANGUAGE_CODES, type Gender, type MeDto } from "@mezbon/shared";
import { api } from "@/lib/api";
import { useErrorText, useHref, useSessionChanged } from "@/lib/hooks";
import { Alert, AppLink, Button, Card, cx, Field, Input, Page, Select } from "./app-ui";

/** Only paths inside the app are accepted as a place to return to after signing in. */
function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : null;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const t = useTranslations();
  const errorText = useErrorText();
  const router = useRouter();
  const toHref = useHref();
  const params = useSearchParams();
  const sessionChanged = useSessionChanged();
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  // The site's languages are all in the list, so the one the page is read in is the likeliest answer.
  const [nativeLanguage, setNativeLanguage] = useState<string>(useLocale());
  const [otherLanguage, setOtherLanguage] = useState("");
  const [role, setRole] = useState<"GUEST" | "HOST">(params.get("role") === "HOST" ? "HOST" : "GUEST");

  const submit = useMutation({
    mutationFn: () =>
      mode === "login"
        ? api<MeDto>("/auth/login", { method: "POST", body: { email, password } })
        : api<MeDto>("/auth/register", { method: "POST", body: { email, password, firstName, gender, role, nativeLanguage, otherLanguage: otherLanguage || undefined } }),
    onSuccess: async (me) => {
      await sessionChanged();
      const fallback = mode === "register" && me.role === "HOST" ? "/become-host" : me.role === "HOST" ? "/host" : "/hosts";
      router.push(toHref(next ?? fallback));
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit.mutate();
  };
  const other = mode === "login" ? "register" : "login";
  const otherHref = `/${other}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <Page narrow title={t(`auth.${mode}Title`)}>
      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("auth.role")}>
                {(["GUEST", "HOST"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={role === r}
                    onClick={() => setRole(r)}
                    className={cx(
                      "min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold",
                      role === r ? "border-brand-600 bg-brand-50 text-brand-800" : "border-sand-300 bg-white text-slate-600",
                    )}
                  >
                    {t(`auth.role${r}`)}
                  </button>
                ))}
              </div>
              <Field label={t("profile.firstName")}>
                <Input required maxLength={80} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </Field>
              <Field label={t("common.gender")}>
                <Select required value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                  <option value="" disabled>
                    —
                  </option>
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {t(`gender.${g}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("auth.nativeLanguage")}>
                  <Select
                    required
                    value={nativeLanguage}
                    onChange={(e) => {
                      setNativeLanguage(e.target.value);
                      if (e.target.value === otherLanguage) setOtherLanguage("");
                    }}
                  >
                    {LANGUAGE_CODES.map((code) => (
                      <option key={code} value={code}>
                        {t(`languages.${code}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("auth.otherLanguage")}>
                  <Select value={otherLanguage} onChange={(e) => setOtherLanguage(e.target.value)}>
                    <option value="">—</option>
                    {LANGUAGE_CODES.filter((code) => code !== nativeLanguage).map((code) => (
                      <option key={code} value={code}>
                        {t(`languages.${code}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </>
          )}
          <Field label={t("auth.email")}>
            <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label={t("auth.password")} hint={mode === "register" ? t("auth.passwordHint") : undefined}>
            <Input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {submit.error && <Alert tone="danger">{errorText(submit.error)}</Alert>}
          <Button type="submit" className="w-full" loading={submit.isPending}>
            {t(`auth.${mode}Submit`)}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          {t(`auth.${mode}Switch`)}{" "}
          <AppLink href={otherHref} className="font-semibold text-brand-700 underline">
            {t(`auth.${other}Submit`)}
          </AppLink>
        </p>
      </Card>
    </Page>
  );
}
