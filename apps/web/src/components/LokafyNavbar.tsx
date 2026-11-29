"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "@/components/locale-link";
import { usePathname, useRouter } from "@/lib/nav";
import { Bell, Check, ChevronDown, Menu, X } from "lucide-react";
import LokafyLogo from "./LokafyLogo";
import { useSession } from "@/context/SessionContext";
import { useLanguage } from "@/context/LanguageContext";
import { LOCALE_OPTIONS } from "@/lib/i18n";
import { useAppT } from "@/lib/i18n-app";

interface LokafyNavbarProps {
  /** Kept for compatibility with older pages; the bar is always the same now. */
  transparentOnTop?: boolean;
}

const linkBase =
  "text-[15px] font-medium text-white/90 hover:text-white transition-colors whitespace-nowrap";
const menuPanel =
  "absolute right-0 top-full mt-4 bg-navy text-white rounded-2xl border border-white/10 py-1.5 z-50 shadow-[0_18px_40px_rgb(4_10_22/0.45)]";
const menuItem =
  "block w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 whitespace-nowrap cursor-pointer";

function timeAgo(iso: string, locale: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 60_000;
  const rtf = new Intl.RelativeTimeFormat(locale === "uz" ? "uz" : locale, { numeric: "auto" });
  if (diff < 60) return rtf.format(-Math.round(diff), "minute");
  if (diff < 60 * 24) return rtf.format(-Math.round(diff / 60), "hour");
  return rtf.format(-Math.round(diff / 1440), "day");
}

export default function LokafyNavbar({}: LokafyNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { me, notifications, unread, markRead, logout } = useSession();
  const { locale, setLocale } = useLanguage();
  const { t } = useAppT();

  const [notifOpen, setNotifOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  // The mobile menu remembers the path it was opened on, so navigating closes it.
  const [mobileOpenAt, setMobileOpenAt] = useState<string | null>(null);
  const mobileOpen = mobileOpenAt === pathname;
  const setMobileOpen = (v: boolean | ((p: boolean) => boolean)) =>
    setMobileOpenAt((cur) => {
      const open = typeof v === "function" ? v(cur === pathname) : v;
      return open ? pathname : null;
    });
  const notifRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setLangOpen(false);
        setMobileOpenAt(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const role = me?.session.role;
  const homeLink = role === "host" ? "/host" : "/trips";
  const homeLabel = role === "host" ? t.nav.cabinet : t.nav.trips;
  const current = LOCALE_OPTIONS.find((o) => o.code === locale) ?? LOCALE_OPTIONS[0];

  const doLogout = async () => {
    await logout();
    router.push("/");
  };

  const notifLink = (requestId?: string) =>
    requestId ? (role === "host" ? `/host#req-${requestId}` : `/trips/${requestId}`) : homeLink;

  return (
    <header>
      <nav className="fixed top-3 md:top-4 inset-x-3 md:inset-x-6 z-50" aria-label="Main">
        <div className="nav-bar max-w-[1320px] mx-auto h-16 rounded-full text-white pl-5 pr-2 md:pl-6 flex items-center justify-between gap-6">
          <Link href="/" className="shrink-0" aria-label="Meezbon.uz">
            <LokafyLogo className="h-9" inverted />
          </Link>

          <div className="hidden lg:flex items-center gap-7 flex-1 justify-end min-w-0">
            <Link href="/hosts" className={linkBase}>
              {t.nav.hosts}
            </Link>
            <Link href="/pricing" className={linkBase}>
              {t.nav.pricing}
            </Link>
            {me && (
              <Link href={homeLink} className={linkBase}>
                {homeLabel}
              </Link>
            )}
            {me?.session.isAdmin && (
              <Link href="/admin" className={linkBase}>
                {t.nav.admin}
              </Link>
            )}

            <span aria-hidden className="h-6 w-px bg-white/25" />

            {me ? (
              <>
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((v) => !v);
                      setLangOpen(false);
                      if (unread) markRead();
                    }}
                    className="relative p-1.5 text-white/90 hover:text-white cursor-pointer"
                    aria-label={t.notif.title}
                    aria-expanded={notifOpen}
                  >
                    <Bell className="w-5 h-5" aria-hidden />
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 bg-sun text-navy text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center tabular-nums">
                        {unread}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className={`${menuPanel} w-80 py-0 overflow-hidden`}>
                      <p className="px-4 py-3 text-sm font-semibold border-b border-white/10">{t.notif.title}</p>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-5 text-sm text-white/75">{t.notif.empty}</p>
                        ) : (
                          notifications.slice(0, 10).map((n) => (
                            <Link
                              key={n.id}
                              href={notifLink(n.requestId)}
                              onClick={() => setNotifOpen(false)}
                              className="block px-4 py-3 hover:bg-white/10"
                            >
                              <span className="block text-sm font-medium">{t.notif[n.kind]}</span>
                              <span className="block text-xs text-white/65 mt-0.5">{timeAgo(n.at, locale)}</span>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-sm text-white/85 max-w-[12ch] truncate">{me.session.displayName}</span>
                <button type="button" onClick={doLogout} className="text-sm text-white/75 hover:text-white cursor-pointer">
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <Link href="/auth/login" className={linkBase}>
                {t.nav.login}
              </Link>
            )}

            <div className="relative" ref={langRef}>
              <button
                type="button"
                data-testid="lang-switcher"
                aria-haspopup="menu"
                aria-expanded={langOpen}
                onClick={() => {
                  setLangOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className={`${linkBase} inline-flex items-center gap-1 cursor-pointer`}
              >
                {current.shortLabel}
                <ChevronDown className="w-4 h-4" aria-hidden />
              </button>
              {langOpen && (
                <div role="menu" className={`${menuPanel} w-48`}>
                  {LOCALE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLocale(opt.code);
                        setLangOpen(false);
                      }}
                      className={`${menuItem} flex items-center justify-between ${opt.code === locale ? "font-semibold" : ""}`}
                    >
                      <span>{opt.nativeLabel}</span>
                      {opt.code === locale && <Check className="w-4 h-4 text-sun" aria-hidden />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!me && (
              <Link
                href="/auth/register"
                className="inline-flex items-center h-12 px-6 rounded-full bg-sun text-navy font-semibold text-[15px] hover:bg-white transition-colors whitespace-nowrap"
              >
                {t.nav.register}
              </Link>
            )}
            {role === "guest" && pathname !== "/request/new" && (
              <Link
                href="/request/new"
                className="inline-flex items-center h-12 px-6 rounded-full bg-sun text-navy font-semibold text-[15px] hover:bg-white transition-colors whitespace-nowrap"
              >
                {t.flow.newTitle}
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 mr-1 rounded-full text-white cursor-pointer"
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-7 h-7" aria-hidden /> : <Menu className="w-7 h-7" aria-hidden />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 overflow-y-auto bg-brand-deep text-white z-40 lg:hidden px-6 pt-28 pb-10">
          <div className="flex flex-col gap-1 font-display font-bold text-3xl">
            <Link href="/hosts" className="py-2">{t.nav.hosts}</Link>
            <Link href="/pricing" className="py-2">{t.nav.pricing}</Link>
            {me && <Link href={homeLink} className="py-2">{homeLabel}</Link>}
          </div>

          {me && notifications.length > 0 && (
            <div className="mt-8">
              <p className="text-sm text-white/70 mb-2">{t.notif.title}</p>
              {notifications.slice(0, 4).map((n) => (
                <Link key={n.id} href={notifLink(n.requestId)} className="block py-2 text-base">
                  {t.notif[n.kind]}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-col gap-4 text-lg text-white/90">
            {me ? (
              <button type="button" onClick={doLogout} className="text-left cursor-pointer">
                {t.nav.logout}
              </button>
            ) : (
              <>
                <Link href="/auth/login">{t.nav.login}</Link>
                <Link
                  href="/auth/register"
                  className="flex items-center justify-center h-14 rounded-full bg-sun text-navy font-semibold"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>

          <div className="mt-10 flex items-center gap-2">
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                aria-pressed={locale === opt.code}
                onClick={() => setLocale(opt.code)}
                className={`h-10 px-4 rounded-full text-sm font-semibold cursor-pointer ${
                  locale === opt.code ? "bg-sun text-navy" : "bg-white/12 text-white"
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
