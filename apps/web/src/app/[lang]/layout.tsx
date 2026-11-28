import type { Metadata, Viewport } from "next";
import { Inter_Tight, Source_Serif_4 } from "next/font/google";
import { notFound } from "next/navigation";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Providers } from "@/components/providers";
import { isLocale, loadMessages, LOCALES } from "@/lib/i18n";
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

export const metadata: Metadata = {
  title: { default: "Meezbon.uz — see Uzbekistan with a local", template: "%s · Meezbon.uz" },
  description: "Private 2–6 hour walks with locals in Tashkent, Samarkand, Bukhara and Khiva.",
};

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
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
