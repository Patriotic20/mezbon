"use client";

import React, { useRef } from "react";
import { useScrollProgress } from "./useScrollProgress";

/**
 * Intro scene. The hero pins for a short scroll; over it:
 *  - a soft frosted veil (backdrop blur) melts away,
 *  - the photo settles from a slight zoom to rest (far plane, slow),
 *  - the headline lifts and recedes faster (near plane),
 *  - the finder stays put and usable the whole time.
 * Planes are slots so the page keeps its own markup and copy.
 */
export default function ScrollHero({
  labelledBy,
  background,
  headline,
  finder,
}: {
  labelledBy: string;
  background: React.ReactNode;
  headline: React.ReactNode;
  finder: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref);
  return (
    <section ref={ref} aria-labelledby={labelledBy} className="scroll-hero relative text-white">
      <div className="scroll-hero__stage">
        <div className="scroll-hero__bg absolute inset-0">{background}</div>
        <div className="scroll-hero__veil absolute inset-0" aria-hidden />
        <div className="scroll-hero__head relative flex-1 flex flex-col items-center justify-center text-center px-5 pt-32 pb-10">
          {headline}
        </div>
        <div className="scroll-hero__finder relative">{finder}</div>
      </div>
    </section>
  );
}
