import type { Metadata, Viewport } from "next";
import { Inter_Tight, Source_Serif_4 } from "next/font/google";
import { notFound } from "next/navigation";
import { Providers } from "@/components/providers";
import { LanguageProvider } from "@/context/LanguageContext";
import { SessionProvider } from "@/context/SessionContext";
import { isLocale, loadMessages, LOCALES } from "@/lib/locales";
import "../globals.css";

// Bold grotesque for display and UI.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
});

// Editorial serif, used in italic for single emphasised phrases.
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

const META = {
  uz: {
    title: "Meezbon.uz — O'zbekiston shaharlarida mahalliy aholi bilan shaxsiy sayrlar",
    description: "Jadvalingiz va qiziqishlaringizga moslashtirilgan, mahalliy aholi bilan shaxsiy piyoda sayrlar.",
  },
  en: {
    title: "Meezbon.uz — private walks with locals in Uzbekistan",
    description: "Private 2–6 hour walks with locals, shaped around your time and interests.",
  },
  ru: {
    title: "Meezbon.uz — частные прогулки с местными жителями Узбекистана",
    description: "Частные пешие прогулки на 2–6 часов с местными жителями, под ваше время и интересы.",
  },
} as const;

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const meta = isLocale(lang) ? META[lang] : META.uz;
  return { title: { default: meta.title, template: "%s · Meezbon.uz" }, description: meta.description };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c5468" };

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const messages = await loadMessages(lang);

  return (
    <html lang={lang} className={`${interTight.variable} ${sourceSerif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface font-sans text-ink">
        <Providers locale={lang} messages={messages}>
          <LanguageProvider locale={lang}>
            <SessionProvider>{children}</SessionProvider>
          </LanguageProvider>
        </Providers>
      </body>
    </html>
  );
}
