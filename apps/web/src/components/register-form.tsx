"use client";

import { useMutation } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CITY_SLUGS, GENDERS, LANGUAGE_CODES, type Gender, type LanguageDto, type MeDto } from "@mezbon/shared";
import { api } from "@/lib/api";
import { useErrorText, useHref, useSessionChanged } from "@/lib/hooks";
import { safeNext } from "./auth-form";
import { Alert, AppLink, Card, cx, Field, Input, Page, PhoneInput, RollButton, Select, Textarea } from "./app-ui";
import { LanguagesField, MAX_BIRTH_YEAR } from "./profile-forms";

type Role = "GUEST" | "HOST";

/** A year has four digits; a number field alone would take any amount of them. */
const yearDigits = (typed: string) => typed.replace(/\D/g, "").slice(0, 4);

export function RegisterForm() {
  const t = useTranslations();
  const locale = useLocale();
  const errorText = useErrorText();
  const router = useRouter();
  const toHref = useHref();
  const params = useSearchParams();
  const sessionChanged = useSessionChanged();
  const next = safeNext(params.get("next"));

  const [role, setRole] = useState<Role>(params.get("role") === "HOST" ? "HOST" : "GUEST");
  const [firstName, setFirstName] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // A guest names two languages at most. The site's languages are all in the
  // list, so the one the page is read in is the likeliest native language.
  const [nativeLanguage, setNativeLanguage] = useState<string>(locale);
  const [otherLanguage, setOtherLanguage] = useState("");

  // A host fills in the whole profile guests will see.
  const [lastName, setLastName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [city, setCity] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [languages, setLanguages] = useState<LanguageDto[]>([{ code: locale, level: "NATIVE" }]);
  const [bio, setBio] = useState("");
  const [instagram, setInstagram] = useState("");
  const [telegram, setTelegram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [problem, setProblem] = useState<"photoRequired" | "languageRequired" | null>(null);

  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const host = role === "HOST";

  const submit = useMutation({
    mutationFn: async () => {
      // The account is created first; everything else is saved into it. If one
      // of the later steps fails, the account still exists, and the host's
      // checklist on the next page shows what is left to fill in.
      const native = host ? (languages.find((l) => l.level === "NATIVE") ?? languages[0]!).code : nativeLanguage;
      const me = await api<MeDto>("/auth/register", {
        method: "POST",
        body: { email, password, role, firstName, gender, nativeLanguage: native, otherLanguage: host ? undefined : otherLanguage || undefined },
      });
      try {
        if (host) {
          await api("/me", { method: "PATCH", body: { lastName, patronymic, birthYear: Number(birthYear), phone, languages } });
          if (photo) {
            const form = new FormData();
            form.append("photo", photo);
            await api("/me/photo", { method: "POST", form });
          }
          await api("/me/host-profile", { method: "PUT", body: { bio, interests: [], city, instagram, telegram, whatsapp } });
        } else if (phone) {
          await api("/me", { method: "PATCH", body: { phone } });
        }
      } catch {
        // Reported by the checklist, not here: the person is signed in already.
      }
      return me;
    },
    onSuccess: async (me) => {
      await sessionChanged();
      router.push(toHref(me.role === "HOST" ? "/become-host" : (next ?? "/hosts")));
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    const missing = host && !photo ? "photoRequired" : host && languages.length === 0 ? "languageRequired" : null;
    setProblem(missing);
    if (!missing) submit.mutate();
  };

  const genderField = (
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
  );
  const firstNameField = (
    <Field label={t("profile.firstName")}>
      <Input required maxLength={80} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
    </Field>
  );
  const emailField = (
    <Field label={t("auth.email")}>
      <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
    </Field>
  );
  const passwordField = (
    <Field label={t("auth.password")} hint={t("auth.passwordHint")}>
      <Input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
    </Field>
  );

  return (
    <Page>
      <div className="mx-auto max-w-3xl">
        <h1 className="display mb-8 text-[clamp(2.25rem,4vw,3.25rem)] text-ink">{t("auth.registerTitle")}</h1>

        <div className="mb-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("auth.registerTitle")}>
          {(["GUEST", "HOST"] as const).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => {
                setRole(r);
                setProblem(null);
              }}
              className={cx(
                "cursor-pointer rounded-3xl px-6 py-5 text-left transition-colors",
                role === r ? "bg-brand text-white" : "bg-ink/[0.06] text-ink hover:bg-ink/10",
              )}
            >
              <span className="block font-display text-2xl font-bold tracking-[-0.01em]">{t(r === "GUEST" ? "auth.guestTitle" : "auth.hostTitle")}</span>
              <span className={cx("mt-1 block text-sm", role === r ? "text-white/85" : "text-muted-foreground")}>
                {t(r === "GUEST" ? "auth.guestLead" : "auth.hostLead")}
              </span>
            </button>
          ))}
        </div>

        <Card>
          <form onSubmit={onSubmit} className="space-y-5">
            {host ? (
              <>
                <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                  <Field label={t("profile.lastName")}>
                    <Input required maxLength={80} autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                  </Field>
                  {firstNameField}
                  <Field label={t("profile.patronymic")}>
                    <Input maxLength={80} autoComplete="additional-name" value={patronymic} onChange={(e) => setPatronymic(e.target.value)} />
                  </Field>
                  <Field label={t("profile.phone")}>
                    <PhoneInput required value={phone} onChange={setPhone} />
                  </Field>
                  <Field label={t("profile.birthYear")} hint={t("profile.birthYearHint")}>
                    <Input
                      type="number"
                      inputMode="numeric"
                      required
                      min={1920}
                      max={MAX_BIRTH_YEAR}
                      autoComplete="bday-year"
                      value={birthYear}
                      onChange={(e) => setBirthYear(yearDigits(e.target.value))}
                    />
                  </Field>
                  {genderField}
                  <Field label={t("common.city")}>
                    <Select required value={city} onChange={(e) => setCity(e.target.value)}>
                      <option value="" disabled>
                        —
                      </option>
                      {CITY_SLUGS.map((slug) => (
                        <option key={slug} value={slug}>
                          {t(`cities.${slug}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div>
                    <p className="mb-2 text-sm font-semibold text-ink">{t("auth.photo")}</p>
                    <div className="flex items-center gap-4">
                      <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink/[0.06] text-ink">
                        {/* A local preview of a file that is not uploaded yet, so next/image has nothing to optimise. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {preview ? <img src={preview} alt="" className="size-full object-cover object-top" /> : <Upload className="size-6" aria-hidden />}
                      </span>
                      <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-deep focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2">
                        {t("auth.choosePhoto")}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            setPhoto(e.target.files?.[0] ?? null);
                            setProblem(null);
                          }}
                        />
                      </label>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{t("auth.photoHint")}</p>
                  </div>
                </div>

                <LanguagesField value={languages} onChange={setLanguages} />

                <Field label={t("auth.aboutYou")} hint={t("host.bioHint")}>
                  <Textarea required minLength={30} maxLength={2000} rows={5} value={bio} onChange={(e) => setBio(e.target.value)} />
                </Field>

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-ink">{t("auth.socials")}</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input maxLength={60} placeholder="Instagram" aria-label="Instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
                    <Input maxLength={60} placeholder="Telegram" aria-label="Telegram" value={telegram} onChange={(e) => setTelegram(e.target.value)} />
                    <PhoneInput placeholder="WhatsApp" aria-label="WhatsApp" autoComplete="off" value={whatsapp} onChange={setWhatsapp} />
                  </div>
                </fieldset>

                <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                  {emailField}
                  {passwordField}
                </div>
                <p className="text-sm text-muted-foreground">{t("auth.hostNext")}</p>
              </>
            ) : (
              <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                {firstNameField}
                {genderField}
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
                <Field label={t("auth.phoneOptional")}>
                  <PhoneInput value={phone} onChange={setPhone} />
                </Field>
                {emailField}
                {passwordField}
              </div>
            )}

            {problem && <Alert tone="danger">{t(`auth.${problem}`)}</Alert>}
            {submit.error && <Alert tone="danger">{errorText(submit.error)}</Alert>}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-sm text-muted-foreground">
                {t("auth.registerSwitch")}{" "}
                <AppLink href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand underline">
                  {t("auth.loginSubmit")}
                </AppLink>
              </p>
              <RollButton type="submit">{t("auth.create")}</RollButton>
            </div>
          </form>
        </Card>
      </div>
    </Page>
  );
}
