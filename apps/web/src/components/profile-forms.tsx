"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  CITY_SLUGS,
  EXPENSE_MODES,
  GENDERS,
  HOST_MODIFIER_LIMIT_PCT,
  LANGUAGE_CODES,
  LANGUAGE_LEVELS,
  type ExpenseMode,
  type Gender,
  type LanguageDto,
  type LanguageLevel,
  type MeDto,
} from "@mezbon/shared";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/hooks";
import { Alert, Avatar, Badge, Button, Field, Input, Range, Select, Textarea } from "./app-ui";

/** Saves through the API and puts the returned profile straight into the cache. */
function useSaveMe<Vars>(request: (vars: Vars) => Promise<MeDto>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: request, onSuccess: (me) => queryClient.setQueryData(["me"], me) });
}

function Saved({ mutation }: { mutation: { error: unknown; isSuccess: boolean } }) {
  const t = useTranslations("common");
  const errorText = useErrorText();
  if (mutation.error) return <Alert tone="danger">{errorText(mutation.error)}</Alert>;
  if (mutation.isSuccess) return <Alert tone="success">{t("saved")}</Alert>;
  return null;
}

function Form({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {children}
    </form>
  );
}

export function PersonalForm({ me, forHost = false }: { me: MeDto; forHost?: boolean }) {
  const t = useTranslations();
  const [firstName, setFirstName] = useState(me.firstName);
  const [lastName, setLastName] = useState(me.lastName ?? "");
  const [patronymic, setPatronymic] = useState(me.patronymic ?? "");
  const [birthYear, setBirthYear] = useState(me.birthYear ? String(me.birthYear) : "");
  const [gender, setGender] = useState<Gender>(me.gender);
  const [languages, setLanguages] = useState<LanguageDto[]>(me.languages);

  const save = useSaveMe(() =>
    api<MeDto>("/me", {
      method: "PATCH",
      body: { firstName, lastName, patronymic, birthYear: birthYear ? Number(birthYear) : null, gender, languages },
    }),
  );

  const unused = LANGUAGE_CODES.filter((code) => !languages.some((l) => l.code === code));
  const setLanguage = (i: number, patch: Partial<LanguageDto>) => setLanguages(languages.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <Form onSubmit={() => save.mutate(undefined)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("profile.firstName")}>
          <Input required maxLength={80} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </Field>
        <Field label={t("profile.lastName")}>
          <Input required={forHost} maxLength={80} value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </Field>
        <Field label={t("profile.patronymic")}>
          <Input maxLength={80} value={patronymic} onChange={(e) => setPatronymic(e.target.value)} />
        </Field>
        <Field label={t("profile.birthYear")} hint={forHost ? t("profile.birthYearHint") : undefined}>
          <Input type="number" inputMode="numeric" min={1920} max={2015} required={forHost} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
        </Field>
        <Field label={t("common.gender")}>
          <Select value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {t(`gender.${g}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">{t("profile.languages")}</legend>
        <div className="space-y-2">
          {languages.map((language, i) => (
            <div key={language.code} className="flex gap-2">
              <Select value={language.code} aria-label={t("common.language")} onChange={(e) => setLanguage(i, { code: e.target.value })}>
                {[language.code, ...unused].map((code) => (
                  <option key={code} value={code}>
                    {t.has(`languages.${code}`) ? t(`languages.${code}`) : code}
                  </option>
                ))}
              </Select>
              <Select value={language.level} aria-label={t("profile.level")} onChange={(e) => setLanguage(i, { level: e.target.value as LanguageLevel })}>
                {LANGUAGE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {t(`levels.${level}`)}
                  </option>
                ))}
              </Select>
              <Button variant="ghost" aria-label={t("profile.removeLanguage")} onClick={() => setLanguages(languages.filter((_, j) => j !== i))}>
                ✕
              </Button>
            </div>
          ))}
        </div>
        {unused[0] && languages.length < 10 && (
          <Button variant="ghost" className="mt-2" onClick={() => setLanguages([...languages, { code: unused[0]!, level: "CONVERSATIONAL" }])}>
            + {t("profile.addLanguage")}
          </Button>
        )}
      </fieldset>

      <Saved mutation={save} />
      <Button type="submit" loading={save.isPending}>
        {t("common.save")}
      </Button>
    </Form>
  );
}

export function PhotoForm({ me }: { me: MeDto }) {
  const t = useTranslations();
  const upload = useSaveMe((file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return api<MeDto>("/me/photo", { method: "POST", form });
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Avatar name={me.firstName} src={me.photoUrl} size={72} />
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-sand-300 bg-white px-4 text-sm font-semibold text-brand-900 hover:bg-sand-100">
          {upload.isPending ? t("common.loading") : t("profile.uploadPhoto")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={upload.isPending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload.mutate(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <p className="text-xs text-slate-500">{t("profile.photoHint")}</p>
      <Saved mutation={upload} />
    </div>
  );
}

export function PhoneForm({ me }: { me: MeDto }) {
  const t = useTranslations();
  const errorText = useErrorText();
  const [phone, setPhone] = useState(me.phone ?? "+998");
  const [code, setCode] = useState("");

  const sendCode = useMutation({ mutationFn: () => api("/auth/phone/send-code", { method: "POST", body: { phone } }) });
  const verify = useSaveMe(() => api<MeDto>("/auth/phone/verify", { method: "POST", body: { phone, code } }));

  if (me.phoneVerified && me.phone === phone) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{me.phone}</span> <Badge tone="success">✓ {t("profile.phoneVerified")}</Badge>
        <button type="button" className="text-brand-700 underline" onClick={() => setPhone("+998")}>
          {t("profile.changePhone")}
        </button>
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Form onSubmit={() => sendCode.mutate()}>
        <Field label={t("profile.phone")} hint={t("profile.phoneHint")}>
          <Input type="tel" required pattern="\+[1-9][0-9]{8,14}" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ""))} />
        </Field>
        {sendCode.error && <Alert tone="danger">{errorText(sendCode.error)}</Alert>}
        <Button type="submit" variant="secondary" loading={sendCode.isPending}>
          {t("profile.sendCode")}
        </Button>
      </Form>
      {sendCode.isSuccess && (
        <Form onSubmit={() => verify.mutate(undefined)}>
          <Alert tone="info">{t("profile.codeSent")}</Alert>
          <Field label={t("profile.code")}>
            <Input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
          {verify.error && <Alert tone="danger">{errorText(verify.error)}</Alert>}
          <Button type="submit" loading={verify.isPending}>
            {t("profile.verify")}
          </Button>
        </Form>
      )}
    </div>
  );
}

export function HostProfileForm({ me }: { me: MeDto }) {
  const t = useTranslations();
  const p = me.hostProfile;
  const [bio, setBio] = useState(p?.bio ?? "");
  const [interests, setInterests] = useState(p?.interests.join(", ") ?? "");
  const [city, setCity] = useState(p?.city ?? "");
  const [instagram, setInstagram] = useState(p?.instagram ?? "");
  const [telegram, setTelegram] = useState(p?.telegram ?? "");
  const [whatsapp, setWhatsapp] = useState(p?.whatsapp ?? "");
  const [modifier, setModifier] = useState(p?.priceModifierPct ?? 0);
  const [expenseMode, setExpenseMode] = useState<ExpenseMode>(p?.expenseMode ?? "WALK_ONLY");
  const [extras, setExtras] = useState(p ? String(p.extrasPerPersonCents / 100) : "0");

  const save = useSaveMe(() =>
    api<MeDto>("/me/host-profile", {
      method: "PUT",
      body: {
        bio,
        interests: interests.split(",").map((s) => s.trim()).filter(Boolean),
        city,
        instagram,
        telegram,
        whatsapp,
        priceModifierPct: modifier,
        expenseMode,
        extrasPerPersonCents: expenseMode === "ALL_INCLUSIVE" ? Math.round(Number(extras) * 100) || 0 : 0,
      },
    }),
  );

  return (
    <Form onSubmit={() => save.mutate(undefined)}>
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
      <Field label={t("host.bio")} hint={t("host.bioHint")}>
        <Textarea required minLength={30} maxLength={2000} rows={5} value={bio} onChange={(e) => setBio(e.target.value)} />
      </Field>
      <Field label={t("host.interests")} hint={t("host.interestsHint")}>
        <Input value={interests} onChange={(e) => setInterests(e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Instagram">
          <Input maxLength={60} value={instagram} onChange={(e) => setInstagram(e.target.value)} />
        </Field>
        <Field label="Telegram">
          <Input maxLength={60} value={telegram} onChange={(e) => setTelegram(e.target.value)} />
        </Field>
        <Field label="WhatsApp">
          <Input maxLength={20} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
        </Field>
      </div>
      <p className="-mt-2 text-xs text-slate-500">{t("host.contactsHint")}</p>

      <Field label={t("host.priceModifier", { value: `${modifier > 0 ? "+" : ""}${modifier}%` })} hint={t("host.priceModifierHint")}>
        <Range min={-HOST_MODIFIER_LIMIT_PCT} max={HOST_MODIFIER_LIMIT_PCT} step={5} value={modifier} onChange={(e) => setModifier(Number(e.target.value))} />
      </Field>

      <Field label={t("host.expenseMode")} hint={t(`hosts.${expenseMode}_hint`)}>
        <Select value={expenseMode} onChange={(e) => setExpenseMode(e.target.value as ExpenseMode)}>
          {EXPENSE_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {t(`hosts.${mode}`)}
            </option>
          ))}
        </Select>
      </Field>
      {expenseMode === "ALL_INCLUSIVE" && (
        <Field label={t("host.extras")} hint={t("host.extrasHint")}>
          <Input type="number" inputMode="decimal" min={0} max={500} step="0.5" value={extras} onChange={(e) => setExtras(e.target.value)} />
        </Field>
      )}

      <Saved mutation={save} />
      <Button type="submit" loading={save.isPending}>
        {t("common.save")}
      </Button>
    </Form>
  );
}

export function PayoutCardForm({ me }: { me: MeDto }) {
  const t = useTranslations();
  const [cardNumber, setCardNumber] = useState("");
  const save = useSaveMe(() => api<MeDto>("/me/host-profile/card", { method: "POST", body: { cardNumber } }));
  const last4 = me.hostProfile?.payoutCardLast4;

  return (
    <Form
      onSubmit={() =>
        save.mutate(undefined, {
          onSuccess: () => setCardNumber(""),
        })
      }
    >
      {last4 && (
        <p className="text-sm">
          <Badge tone="success">✓ {t("host.cardSaved", { last4 })}</Badge>
        </p>
      )}
      <Field label={t("host.cardNumber")} hint={t("host.cardHint")}>
        <Input
          required
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="8600 0000 0000 0000"
          value={cardNumber}
          onChange={(e) => setCardNumber(e.target.value.replace(/[^\d ]/g, "").slice(0, 19))}
        />
      </Field>
      <Saved mutation={save} />
      <Button type="submit" variant="secondary" loading={save.isPending} disabled={cardNumber.replace(/\s/g, "").length !== 16}>
        {t("common.save")}
      </Button>
    </Form>
  );
}
