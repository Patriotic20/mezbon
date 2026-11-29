"use client";

import React, { Suspense } from "react";
import LokafyNavbar from "@/components/LokafyNavbar";
import LokafyFooter from "@/components/LokafyFooter";

/** Page frame for app screens: floating nav, content column, footer. */
export default function AppShell({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <LokafyNavbar />
      <main
        className={`grow w-full mx-auto px-5 md:px-10 pt-28 md:pt-32 pb-24 ${
          wide ? "max-w-[1320px]" : "max-w-[1100px]"
        }`}
      >
        {/* Pages read the URL and the clock on the client; Suspense lets them stream. */}
        <Suspense>{children}</Suspense>
      </main>
      <LokafyFooter />
    </div>
  );
}
