"use client";

import React, { useEffect, useRef } from "react";
import { useScrollProgress } from "./useScrollProgress";

/**
 * "Qaysi shahar?" lane: the section pins and vertical scroll carries the cards
 * sideways, 1px down = 1px left, so the last card lands at the right edge just
 * as the section releases. With reduced motion it stays a normal swipeable row.
 */
export default function CityLane({ heading, children }: { heading: React.ReactNode; children: React.ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLUListElement>(null);
  useScrollProgress(sectionRef);

  // How far the rail must travel: its overflow past the viewport. Re-measured on resize.
  useEffect(() => {
    const section = sectionRef.current;
    const rail = railRef.current;
    if (!section || !rail) return;
    const measure = () => {
      const travel = Math.max(0, rail.scrollWidth - window.innerWidth);
      section.style.setProperty("--travel", `${travel}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(rail);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section ref={sectionRef} className="city-lane relative bg-brand-deep text-white">
      <div className="city-lane__stage">
        <div className="pt-24 md:pt-28">{heading}</div>
        <ul
          ref={railRef}
          className="city-lane__rail mt-10 md:mt-12 flex gap-5 w-max px-5 md:px-10 xl:px-[max(2.5rem,calc((100vw-1320px)/2+2.5rem))] pb-6"
        >
          {children}
        </ul>
      </div>
    </section>
  );
}
