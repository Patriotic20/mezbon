"use client";

import { useTranslations } from "next-intl";
import { CITY_SLUGS } from "@mezbon/shared";
import { AppLink, Logo } from "./app-ui";
import { LanguagePills } from "./header";

/* The padding makes a line of text tall enough to hit with a thumb; the negative margin keeps the spacing. */
const footLink = "-my-1.5 inline-block py-1.5 text-white/80 transition-colors hover:text-white";

export function Footer() {
  const t = useTranslations();
  return (
    <footer className="mt-auto bg-brand-deep text-white">
      <div className="mx-auto max-w-[1320px] px-6 pb-10 pt-16 md:px-10">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-5 max-w-sm leading-relaxed text-white/80">{t("footer.tagline")}</p>
          </div>

          <div>
            <h3 className="text-xl font-semibold">{t("footer.cities")}</h3>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {CITY_SLUGS.map((slug) => (
                <li key={slug}>
                  <AppLink href={`/hosts?city=${slug}`} className={footLink}>
                    {t(`cities.${slug}`)}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xl font-semibold">{t("footer.company")}</h3>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              <li>
                <AppLink href="/register?role=HOST" className={footLink}>
                  {t("nav.becomeHost")}
                </AppLink>
              </li>
              <li>
                <AppLink href="/hosts" className={footLink}>
                  {t("nav.hosts")}
                </AppLink>
              </li>
              <li>
                <AppLink href="/#how-it-works" className={footLink}>
                  {t("home.howTitle")}
                </AppLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xl font-semibold">{t("footer.payments")}</h3>
            <p className="mt-4 text-[15px] text-white/80">Uzcard, Humo, Visa, Mastercard</p>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{t("footer.escrowNote")}</p>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-sm text-white/75 sm:flex-row sm:items-center">
          <p>
            © 2026 Meezbon.uz · {t("common.tashkentTime")}
          </p>
          <LanguagePills />
        </div>
      </div>

      {/* The name, edge to edge (sized for 7 letters). */}
      <div aria-hidden className="select-none overflow-hidden">
        <p className="translate-y-[0.08em] text-center font-display text-[19.5vw] font-extrabold uppercase leading-[0.76] tracking-[-0.05em] text-white">Meezbon</p>
      </div>
    </footer>
  );
}
