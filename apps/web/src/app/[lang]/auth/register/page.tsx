"use client";

import React, { Suspense, useState } from "react";
import Link from "@/components/locale-link";
import Image from "next/image";
import { useRouter, useSearchParams } from "@/lib/nav";
import { Plus, Trash2, Upload } from "lucide-react";
import AppShell from "@/components/app/AppShell";
import RollButton from "@/components/RollButton";
import { Alert, Field, Panel, inputCls, selectCls } from "@/components/app/ui";
import { api, ApiError, type Gender, type LangLevel, type LanguageSkill } from "@/lib/api";
import { useSession } from "@/context/SessionContext";
import { errorText, useAppT } from "@/lib/i18n-app";
import { CITIES, LANGUAGES } from "@/lib/geo";

const LEVELS: LangLevel[] = ["native", "fluent", "intermediate", "basic"];
const THIS_YEAR = new Date().getFullYear();

/** Read an image file and shrink it to at most 640 px, returned as a JPEG data URL. */
async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = document.createElement("img");
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 640 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function RegisterForm() {
  const { t, locale } = useAppT();
  const router = useRouter();
  const params = useSearchParams();
  const { refresh } = useSession();
  const [role, setRole] = useState<"guest" | "host">(
    params.get("role")?.toLowerCase() === "host" ? "host" : "guest"
  );

  // shared
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [phone, setPhone] = useState("");
  // guest
  const [name, setName] = useState("");
  const [nativeLanguage, setNativeLanguage] = useState<string>(locale);
  const [extraLanguage, setExtraLanguage] = useState("");
  // host
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [languages, setLanguages] = useState<LanguageSkill[]>([{ code: "uz", level: "native" }]);
  const [instagram, setInstagram] = useState("");
  const [telegram, setTelegram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const req = (v: string) => (touched && !v.trim() ? t.auth.required : null);

  const hostValid =
    lastName && firstName && patronymic && photoUrl && birthYear && gender && phone && bio && city && languages.length > 0;
  const guestValid = name && gender;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!email || password.length < 8) return;
    if (role === "host" ? !hostValid : !guestValid) return;
    setBusy(true);
    setError(null);
    try {
      if (role === "guest") {
        await api.register({
          role,
          name,
          gender: gender as Gender,
          email,
          password,
          phone: phone || undefined,
          nativeLanguage,
          extraLanguage: extraLanguage || undefined,
        });
      } else {
        const c = CITIES.find((x) => x.id === city)!;
        await api.register({
          role,
          firstName,
          lastName,
          patronymic,
          email,
          password,
          phone,
          photoUrl,
          birthYear: Number(birthYear),
          gender: gender as Gender,
          languages,
          socials: {
            instagram: instagram || undefined,
            telegram: telegram || undefined,
            whatsapp: whatsapp || undefined,
          },
          bio,
          region: c.region.uz,
          city,
        });
      }
      await refresh();
      router.push(role === "host" ? "/host" : "/hosts");
    } catch (err) {
      setError(errorText(t, err instanceof ApiError ? err.code : ""));
    } finally {
      setBusy(false);
    }
  };

  const roleCard = (r: "guest" | "host", title: string, note: string) => (
    <button
      type="button"
      aria-pressed={role === r}
      onClick={() => setRole(r)}
      className={`text-left rounded-[20px] p-5 border transition-colors cursor-pointer ${
        role === r ? "bg-brand text-white border-brand" : "bg-ink/5 border-line hover:bg-ink/10"
      }`}
    >
      <span className="block font-display font-bold text-2xl">{title}</span>
      <span className={`block mt-1 text-sm ${role === r ? "text-white/85" : "text-muted"}`}>{note}</span>
    </button>
  );

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-display font-bold text-5xl tracking-[-0.03em]">{t.auth.registerTitle}</h1>

      <div className="mt-8 grid grid-cols-2 gap-3">
        {roleCard("guest", t.auth.asGuest, t.auth.asGuestNote)}
        {roleCard("host", t.auth.asHost, t.auth.asHostNote)}
      </div>

      <Panel className="mt-6">
        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-5" noValidate>
          {role === "guest" ? (
            <>
              <Field label={t.auth.name} htmlFor="r-name" error={req(name)}>
                <input id="r-name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t.auth.gender} htmlFor="r-gender" error={req(gender)}>
                <select id="r-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={selectCls}>
                  <option value="">—</option>
                  <option value="male">{t.common.male}</option>
                  <option value="female">{t.common.female}</option>
                </select>
              </Field>
              <Field label={t.auth.nativeLanguage} htmlFor="r-native">
                <select id="r-native" value={nativeLanguage} onChange={(e) => setNativeLanguage(e.target.value)} className={selectCls}>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.native}</option>
                  ))}
                </select>
              </Field>
              <Field label={t.auth.extraLanguage} htmlFor="r-extra">
                <select id="r-extra" value={extraLanguage} onChange={(e) => setExtraLanguage(e.target.value)} className={selectCls}>
                  <option value="">—</option>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.native}</option>
                  ))}
                </select>
              </Field>
              <Field label={t.auth.phoneOptional} htmlFor="r-phone">
                <input id="r-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </Field>
            </>
          ) : (
            <>
              <Field label={t.auth.lastName} htmlFor="r-last" error={req(lastName)}>
                <input id="r-last" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t.auth.firstName} htmlFor="r-first" error={req(firstName)}>
                <input id="r-first" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t.auth.patronymic} htmlFor="r-patr" error={req(patronymic)}>
                <input id="r-patr" value={patronymic} onChange={(e) => setPatronymic(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t.auth.phone} htmlFor="r-phone" error={req(phone)}>
                <input id="r-phone" type="tel" autoComplete="tel" placeholder="+998" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t.auth.birthYear} htmlFor="r-year" error={req(birthYear)}>
                <input id="r-year" type="number" inputMode="numeric" min={THIS_YEAR - 80} max={THIS_YEAR - 16} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t.auth.gender} htmlFor="r-gender" error={req(gender)}>
                <select id="r-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={selectCls}>
                  <option value="">—</option>
                  <option value="male">{t.common.male}</option>
                  <option value="female">{t.common.female}</option>
                </select>
              </Field>
              <Field label={t.auth.city} htmlFor="r-city" error={req(city)}>
                <select id="r-city" value={city} onChange={(e) => setCity(e.target.value)} className={selectCls}>
                  <option value="">—</option>
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.name[locale]}, {c.region[locale]}</option>
                  ))}
                </select>
              </Field>
              <Field label={t.auth.photo} hint={t.auth.photoNote} error={req(photoUrl)}>
                <label className="flex items-center gap-4 cursor-pointer">
                  <span className="relative w-16 h-16 rounded-full overflow-hidden bg-ink/5 grid place-items-center shrink-0">
                    {photoUrl ? (
                      <Image src={photoUrl} alt="" fill sizes="64px" className="object-cover" unoptimized />
                    ) : (
                      <Upload className="w-6 h-6 text-muted" aria-hidden />
                    )}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only peer"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setPhotoUrl(await readPhoto(f));
                    }}
                  />
                  <span className="inline-flex items-center h-10 px-5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-brand-deep transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2">
                    {photoUrl ? t.auth.changePhoto : t.auth.choosePhoto}
                  </span>
                </label>
              </Field>

              <fieldset className="sm:col-span-2 flex flex-col gap-3">
                <legend className="text-sm font-semibold text-ink mb-2">{t.auth.languages}</legend>
                {languages.map((l, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-3">
                    <select
                      aria-label={t.auth.languages}
                      value={l.code}
                      onChange={(e) => setLanguages((ls) => ls.map((x, j) => (j === i ? { ...x, code: e.target.value } : x)))}
                      className={selectCls}
                    >
                      {LANGUAGES.map((o) => (
                        <option key={o.code} value={o.code}>{o.native}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Level"
                      value={l.level}
                      onChange={(e) => setLanguages((ls) => ls.map((x, j) => (j === i ? { ...x, level: e.target.value as LangLevel } : x)))}
                      className={selectCls}
                    >
                      {LEVELS.map((lv) => (
                        <option key={lv} value={lv}>{t.levels[lv]}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Remove"
                      disabled={languages.length === 1}
                      onClick={() => setLanguages((ls) => ls.filter((_, j) => j !== i))}
                      className="w-12 h-12 rounded-full bg-ink/5 hover:bg-ink/10 disabled:opacity-30 grid place-items-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setLanguages((ls) => [...ls, { code: "en", level: "intermediate" }])}
                  className="self-start inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden /> {t.auth.addLanguage}
                </button>
              </fieldset>

              <div className="sm:col-span-2">
                <Field label={t.auth.bio} htmlFor="r-bio" error={req(bio)}>
                  <textarea id="r-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className={`${inputCls} h-auto py-3 resize-y`} />
                </Field>
              </div>

              <fieldset className="sm:col-span-2 grid sm:grid-cols-3 gap-3">
                <legend className="text-sm font-semibold text-ink mb-2">{t.auth.socials}</legend>
                <input aria-label="Instagram" placeholder="Instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} className={inputCls} />
                <input aria-label="Telegram" placeholder="Telegram" value={telegram} onChange={(e) => setTelegram(e.target.value)} className={inputCls} />
                <input aria-label="WhatsApp" placeholder="WhatsApp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputCls} />
              </fieldset>
            </>
          )}

          <Field label={t.auth.email} htmlFor="r-email" error={req(email)}>
            <input id="r-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </Field>
          <Field label={t.auth.password} hint="(8+)" htmlFor="r-pass" error={touched && password.length < 8 ? t.auth.required : null}>
            <input id="r-pass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
          </Field>

          {error && (
            <div className="sm:col-span-2">
              <Alert tone="warn">{error}</Alert>
            </div>
          )}
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted">
              {t.auth.haveAccount}{" "}
              <Link href="/auth/login" className="font-semibold text-brand hover:underline">
                {t.auth.login}
              </Link>
            </p>
            <RollButton type="submit">{busy ? t.common.loading : t.auth.submitRegister}</RollButton>
          </div>
        </form>
      </Panel>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <AppShell>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AppShell>
  );
}
