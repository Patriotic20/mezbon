"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { MeDto } from "@mezbon/shared";
import { SignedIn } from "@/components/guards";
import { HostProfileForm, PayoutCardForm, PersonalForm, PhoneForm, PhotoForm } from "@/components/profile-forms";
import { Alert, Badge, Button, ButtonLink, Card, Page } from "@/components/app-ui";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/hooks";

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <Card>
      <h2 className="mb-4 flex items-center gap-3 font-semibold text-brand-900">
        <span className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-emerald-100 text-emerald-700" : "bg-brand-100 text-brand-700"}`}>
          {done ? "✓" : n}
        </span>
        {title}
      </h2>
      {children}
    </Card>
  );
}

/** Everything a host has to provide before moderation, as a checklist of forms. */
function HostOnboarding({ me }: { me: MeDto }) {
  const t = useTranslations();
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const profile = me.hostProfile;
  const status = profile?.verificationStatus ?? "DRAFT";

  const submit = useMutation({
    mutationFn: () => api<MeDto>("/me/host-profile/submit", { method: "POST" }),
    onSuccess: (fresh) => queryClient.setQueryData(["me"], fresh),
  });
  const missing =
    submit.error instanceof ApiError && submit.error.code === "HOST_PROFILE_INCOMPLETE"
      ? ((submit.error.details as { missing?: string[] } | undefined)?.missing ?? [])
      : [];

  const personalDone = Boolean(me.lastName && me.birthYear && me.languages.length);
  const ready = personalDone && Boolean(me.photoUrl) && Boolean(me.phone) && Boolean(profile) && Boolean(profile?.payoutCardLast4);

  return (
    <Page narrow title={t("host.onboardingTitle")}>
      <div className="space-y-6">
        {status === "DRAFT" && <p className="text-slate-600">{t("host.onboardingIntro")}</p>}
        {status === "PENDING" && <Alert tone="warning">{t("host.status.PENDING")}</Alert>}
        {status === "APPROVED" && (
          <Alert tone="success" className="flex flex-wrap items-center justify-between gap-3">
            {t("host.status.APPROVED")}
            <ButtonLink href="/host">{t("nav.dashboard")}</ButtonLink>
          </Alert>
        )}
        {status === "REJECTED" && (
          <Alert tone="danger">
            {t("host.status.REJECTED")}
            {profile?.rejectionReason && <span className="mt-1 block font-medium">{profile.rejectionReason}</span>}
          </Alert>
        )}

        <Step n={1} title={t("host.steps.personal")} done={personalDone}>
          <PersonalForm me={me} forHost />
        </Step>
        <Step n={2} title={t("host.steps.photo")} done={Boolean(me.photoUrl)}>
          <PhotoForm me={me} />
        </Step>
        <Step n={3} title={t("host.steps.phone")} done={Boolean(me.phone)}>
          <PhoneForm me={me} />
        </Step>
        <Step n={4} title={t("host.steps.profile")} done={Boolean(profile)}>
          <HostProfileForm me={me} />
        </Step>
        <Step n={5} title={t("host.steps.payout")} done={Boolean(profile?.payoutCardLast4)}>
          {profile ? <PayoutCardForm me={me} /> : <p className="text-sm text-slate-500">{t("host.saveProfileFirst")}</p>}
        </Step>

        {(status === "DRAFT" || status === "REJECTED") && (
          <Card>
            <p className="mb-3 text-sm text-slate-600">{t("host.submitHint")}</p>
            {missing.length > 0 ? (
              <Alert tone="danger" className="mb-3">
                {t("errors.HOST_PROFILE_INCOMPLETE")}{" "}
                {missing.map((field) => (
                  <Badge key={field} tone="danger" className="mr-1">
                    {t(`host.missing.${field}`)}
                  </Badge>
                ))}
              </Alert>
            ) : (
              submit.error && (
                <Alert tone="danger" className="mb-3">
                  {errorText(submit.error)}
                </Alert>
              )
            )}
            <Button variant="accent" loading={submit.isPending} disabled={!ready} onClick={() => submit.mutate()}>
              {t("host.submit")}
            </Button>
          </Card>
        )}
      </div>
    </Page>
  );
}

export default function BecomeHostPage() {
  return <SignedIn>{(me) => <HostOnboarding me={me} />}</SignedIn>;
}
