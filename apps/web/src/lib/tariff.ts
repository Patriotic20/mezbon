"use client";

import { useSession } from "@/context/SessionContext";
import type { Tariff } from "@/lib/api/types";
import { useAppT } from "@/lib/i18n-app";
import { tariffForLanguage } from "@/lib/pricing";

/**
 * Whose prices the visitor is shown. A signed-in guest is priced by the native
 * language they gave at sign-up, which is what the API charges by. Anyone else
 * is shown the price that goes with the language they read the site in; the
 * API settles it when they sign up and send a request.
 */
export function useTariff(): Tariff {
  const { me } = useSession();
  const { locale } = useAppT();
  return tariffForLanguage(me?.guest ? me.guest.nativeLanguage : locale);
}
