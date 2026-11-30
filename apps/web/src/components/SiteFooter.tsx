"use client";

import React from "react";
import Link from "@/components/locale-link";
import MeezbonLogo from "./MeezbonLogo";
import { CITY_CATALOG } from "@/types/catalog";
import { useLanguage } from "@/context/LanguageContext";
import { LOCALE_OPTIONS, localizeCityName } from "@/lib/i18n";

const footLink = "text-lime/80 hover:text-lime transition-colors";

export default function SiteFooter() {
  const { locale, setLocale, t } = useLanguage();

  return (
    <footer className="bg-brand-deep text-white mt-auto">
      <div className="max-w-[1280px] mx-auto px-6 md:px-10 pt-16 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] gap-12">
          <div>
            <MeezbonLogo className="h-9" inverted />
            <p className="mt-5 text-white/80 max-w-sm leading-relaxed">
              {t.footer.tagline}
            </p>
          </div>

          <div>
            <h3 className="font-gate font-semibold text-xl text-lime">
              {t.footer.citiesHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {CITY_CATALOG.map((c) => (
                <li key={c.slug}>
                  <Link href={`/cities/${c.slug}`} className={footLink}>
                    {localizeCityName(c.name, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-gate font-semibold text-xl text-lime">
              {t.footer.companyHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              <li>
                <Link href="/auth/register?role=HOST" className={footLink}>
                  {t.footer.becomeMezbon}
                </Link>
              </li>
              <li>
                <Link href="/pricing" className={footLink}>
                  {t.footer.pricing}
                </Link>
              </li>
              <li>
                <Link href="/reviews" className={footLink}>
                  {t.footer.reviews}
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className={footLink}>
                  {t.footer.howItWorks}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-gate font-semibold text-xl text-lime">
              {t.footer.weAcceptHeading}
            </h3>
            <p className="mt-4 text-[15px] text-lime/80">
              Visa, Mastercard, Payme, Click
            </p>
            <p className="mt-2 text-sm text-white/75 leading-relaxed">
              {t.footer.escrowNote}
            </p>
          </div>
        </div>

        <div className="mt-16 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-white/75">
          <p>© 2026 Meezbon.uz</p>
          <div
            className="flex items-center gap-2"
            role="group"
            aria-label={t.nav.languageLabel}
          >
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                aria-pressed={locale === opt.code}
                onClick={() => setLocale(opt.code)}
                className={`h-9 px-3.5 rounded-full text-xs font-semibold cursor-pointer ${
                  locale === opt.code ? "bg-sun text-navy" : "bg-white/12 text-white hover:bg-white/22"
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* The name, edge to edge (sized for 7 letters) */}
      <div aria-hidden className="overflow-hidden select-none">
        <p className="font-display font-extrabold uppercase text-white text-center leading-[0.76] tracking-[-0.05em] text-[19.5vw] translate-y-[0.08em]">
          Meezbon
        </p>
      </div>
    </footer>
  );
}
