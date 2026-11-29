"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, ChevronDown, Menu, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { MeDto, NotificationDto, NotificationListDto } from "@mezbon/shared";
import { api } from "@/lib/api";
import { useChangeLocale, useFormat, useHref, useMe, useSessionChanged } from "@/lib/hooks";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n";
import { AppLink, Avatar, cx, Logo } from "./app-ui";

const linkBase = "whitespace-nowrap text-[15px] font-medium text-white/90 transition-colors hover:text-white";
const menuPanel = "absolute right-0 top-full z-50 mt-4 rounded-2xl border border-white/10 bg-ink py-1.5 text-white shadow-[0_18px_40px_rgb(4_10_22/0.45)]";
const sunPill = "inline-flex h-12 items-center whitespace-nowrap rounded-full bg-sun px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-white";

type NavKey = "hosts" | "bookings" | "dashboard" | "admin" | "becomeHost";

/** The links a person sees, by role. */
function navLinks(me: MeDto | null | undefined): { href: string; key: NavKey }[] {
  const links: { href: string; key: NavKey }[] = [{ href: "/hosts", key: "hosts" }];
  if (me) links.push({ href: "/bookings", key: "bookings" });
  if (me?.role === "HOST") links.push({ href: "/host", key: "dashboard" });
  if (me?.role === "ADMIN") links.push({ href: "/admin", key: "admin" });
  if (me?.role === "GUEST") links.push({ href: "/become-host", key: "becomeHost" });
  return links;
}

const notificationTarget = (n: NotificationDto) =>
  n.payload.bookingId ? `/bookings/${n.payload.bookingId}` : n.type.startsWith("HOST_") ? "/become-host" : "/";

function useNotifications(enabled: boolean) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<NotificationListDto>("/notifications"),
    enabled,
    // The socket normally delivers these at once; polling covers a dropped connection.
    refetchInterval: 60_000,
  });
  const markRead = useMutation({
    mutationFn: () => api("/notifications/read", { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  return { items: data?.items ?? [], unread: data?.unread ?? 0, markRead: () => markRead.mutate() };
}

/**
 * The floating pill nav. On wide screens everything is in the bar; below `lg`
 * it collapses to a full-screen menu.
 */
export function Header() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const format = useFormat();
  const router = useRouter();
  const toHref = useHref();
  const changeLocale = useChangeLocale();
  const sessionChanged = useSessionChanged();
  const { data: me, isPending } = useMe();
  const notifications = useNotifications(Boolean(me));

  const [open, setOpen] = useState<"notifications" | "language" | "mobile" | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Dropdowns close on a click elsewhere or on Escape; the mobile menu only on Escape or a choice.
    const onDown = (e: MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen((cur) => (cur === "mobile" ? cur : null));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // The menu covers the screen, so the page under it must not scroll with the finger.
  const menuOpen = open === "mobile";
  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const logout = useMutation({
    mutationFn: () => api("/auth/logout", { method: "POST" }),
    onSuccess: async () => {
      setOpen(null);
      router.push(toHref("/"));
      await sessionChanged();
    },
  });

  const toggle = (which: "notifications" | "language" | "mobile") => {
    if (which === "notifications" && open !== "notifications" && notifications.unread) notifications.markRead();
    setOpen(open === which ? null : which);
  };
  const links = navLinks(me);
  const close = () => setOpen(null);

  return (
    <header>
      <nav className="fixed inset-x-3 top-3 z-50 md:inset-x-6 md:top-4" aria-label={t("nav.main")}>
        <div ref={barRef} className="nav-bar mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 rounded-full pl-5 pr-2 text-white md:pl-6">
          <AppLink href="/" className="shrink-0" aria-label="Meezbon.uz" onClick={close}>
            <Logo inverted />
          </AppLink>

          <div className="hidden min-w-0 flex-1 items-center justify-end gap-7 lg:flex">
            {links.map((link) => (
              <AppLink key={link.key} href={link.href} className={linkBase}>
                {t(`nav.${link.key}`)}
              </AppLink>
            ))}

            <span aria-hidden className="h-6 w-px bg-white/25" />

            {me && (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => toggle("notifications")}
                    className="relative cursor-pointer p-1.5 text-white/90 hover:text-white"
                    aria-label={t("nav.notifications")}
                    aria-expanded={open === "notifications"}
                  >
                    <Bell className="size-5" aria-hidden />
                    {notifications.unread > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sun px-1 text-[10px] font-bold tabular-nums text-ink">
                        {notifications.unread}
                      </span>
                    )}
                  </button>
                  {open === "notifications" && (
                    <div className={cx(menuPanel, "w-80 overflow-hidden py-0")}>
                      <p className="border-b border-white/10 px-4 py-3 text-sm font-semibold">{t("nav.notifications")}</p>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.items.length === 0 ? (
                          <p className="px-4 py-5 text-sm text-white/75">{t("nav.noNotifications")}</p>
                        ) : (
                          notifications.items.slice(0, 12).map((n) => (
                            <AppLink key={n.id} href={notificationTarget(n)} onClick={close} className={cx("block px-4 py-3 hover:bg-white/10", !n.readAt && "bg-white/5")}>
                              <span className="block text-sm font-medium">{t(`notifications.${n.type}`)}</span>
                              <span className="mt-0.5 block text-xs text-white/65">{format.dateTime(n.createdAt)}</span>
                            </AppLink>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <AppLink href="/profile" aria-label={t("nav.profile")} className="flex items-center gap-2 text-sm text-white/85 hover:text-white">
                  <Avatar name={me.firstName} src={me.photoUrl} size={36} />
                  <span className="max-w-[12ch] truncate">{me.firstName}</span>
                </AppLink>
                <button type="button" onClick={() => logout.mutate()} className="cursor-pointer text-sm text-white/75 hover:text-white">
                  {t("nav.logout")}
                </button>
              </>
            )}
            {!me && !isPending && (
              <AppLink href="/login" className={linkBase}>
                {t("nav.login")}
              </AppLink>
            )}

            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open === "language"}
                aria-label={t("nav.language")}
                onClick={() => toggle("language")}
                className={cx(linkBase, "inline-flex cursor-pointer items-center gap-1")}
              >
                {locale.toUpperCase()}
                <ChevronDown className="size-4" aria-hidden />
              </button>
              {open === "language" && (
                <div role="menu" className={cx(menuPanel, "w-48")}>
                  {LOCALES.map((code) => (
                    <button
                      key={code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        changeLocale(code);
                      }}
                      className={cx("flex w-full cursor-pointer items-center justify-between whitespace-nowrap px-4 py-2.5 text-left text-sm hover:bg-white/10", code === locale && "font-semibold")}
                    >
                      {LOCALE_NAMES[code]}
                      {code === locale && <Check className="size-4 text-sun" aria-hidden />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!me && !isPending && (
              <AppLink href="/register" className={sunPill}>
                {t("nav.register")}
              </AppLink>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggle("mobile")}
            className="relative mr-1 cursor-pointer rounded-full p-2 text-white lg:hidden"
            aria-label={t("nav.menu")}
            aria-expanded={open === "mobile"}
          >
            {open === "mobile" ? <X className="size-7" aria-hidden /> : <Menu className="size-7" aria-hidden />}
            {open !== "mobile" && notifications.unread > 0 && <span className="absolute right-1 top-1 size-2.5 rounded-full bg-sun" aria-hidden />}
          </button>
        </div>
      </nav>

      {open === "mobile" && (
        <div className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-brand-deep px-6 pb-10 pt-28 text-white lg:hidden">
          <div className="flex flex-col gap-1 font-display text-3xl font-bold">
            {links.map((link) => (
              <AppLink key={link.key} href={link.href} onClick={close} className="py-2">
                {t(`nav.${link.key}`)}
              </AppLink>
            ))}
            {me && (
              <AppLink href="/profile" onClick={close} className="py-2">
                {t("nav.profile")}
              </AppLink>
            )}
          </div>

          {me && notifications.items.length > 0 && (
            <div className="mt-8">
              <p className="mb-2 text-sm text-white/70">{t("nav.notifications")}</p>
              {notifications.items.slice(0, 4).map((n) => (
                <AppLink key={n.id} href={notificationTarget(n)} onClick={close} className="block py-2 text-base">
                  {t(`notifications.${n.type}`)}
                </AppLink>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-col gap-4 text-lg text-white/90">
            {me ? (
              <button type="button" onClick={() => logout.mutate()} className="cursor-pointer text-left">
                {t("nav.logout")}
              </button>
            ) : (
              <>
                <AppLink href="/login" onClick={close}>
                  {t("nav.login")}
                </AppLink>
                <AppLink href="/register" onClick={close} className="flex h-14 items-center justify-center rounded-full bg-sun font-semibold text-ink">
                  {t("nav.register")}
                </AppLink>
              </>
            )}
          </div>

          <LanguagePills className="mt-10" onChange={close} />
        </div>
      )}
    </header>
  );
}

/** UZ / RU / EN as pills, for dark surfaces: the mobile menu and the footer. */
export function LanguagePills({ className, onChange }: { className?: string; onChange?: () => void }) {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const changeLocale = useChangeLocale();
  return (
    <div className={cx("flex items-center gap-2", className)} role="group" aria-label={t("language")}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={locale === code}
          title={LOCALE_NAMES[code]}
          onClick={() => {
            onChange?.();
            changeLocale(code);
          }}
          className={cx("h-10 cursor-pointer rounded-full px-4 text-sm font-semibold", locale === code ? "bg-sun text-ink" : "bg-white/12 text-white hover:bg-white/22")}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
