"use client";

import { useTranslations } from "next-intl";
import { SignedIn } from "@/components/guards";
import { PersonalForm, PhoneForm, PhotoForm } from "@/components/profile-forms";
import { ButtonLink, Card, Page } from "@/components/app-ui";

export default function ProfilePage() {
  const t = useTranslations();
  return (
    <SignedIn>
      {(me) => (
        <Page narrow title={t("profile.title")}>
          <div className="space-y-6">
            <Card>
              <p className="mb-4 text-sm text-slate-500">{me.email}</p>
              <PhotoForm me={me} />
            </Card>
            <Card>
              <PersonalForm me={me} forHost={me.role === "HOST"} />
            </Card>
            <Card>
              <h2 className="mb-3 font-semibold text-brand-900">{t("profile.phone")}</h2>
              <PhoneForm me={me} />
            </Card>
            {me.role !== "ADMIN" && (
              <ButtonLink href="/become-host" variant="secondary">
                {me.role === "HOST" ? t("host.editProfile") : t("nav.becomeHost")}
              </ButtonLink>
            )}
          </div>
        </Page>
      )}
    </SignedIn>
  );
}
