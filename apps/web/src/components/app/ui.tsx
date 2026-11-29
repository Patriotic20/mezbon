"use client";

import React, { useEffect, useState } from "react";
import { Minus, Plus, Star } from "lucide-react";
import type { RequestStatus } from "@/lib/api/types";
import { useAppT } from "@/lib/i18n-app";

/* ---------- form primitives ---------- */

export const inputCls =
  "w-full h-12 rounded-2xl bg-white border border-line px-4 text-ink placeholder:text-muted/80 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors";
export const selectCls = `${inputCls} appearance-none bg-[length:16px] bg-no-repeat bg-[right_14px_center] pr-10 [&>option]:text-navy`;

export function Field({
  label,
  hint,
  htmlFor,
  children,
  error,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
  error?: string | null;
}) {
  return (
    <div className="flex flex-col gap-2 min-w-0">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
        {hint && <span className="ml-1.5 font-normal text-muted">{hint}</span>}
      </label>
      {children}
      {error && <p className="text-sm text-brand">{error}</p>}
    </div>
  );
}

export function Stepper({
  id,
  value,
  min,
  max,
  onChange,
  label,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`${label} −`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="w-10 h-10 rounded-full bg-ink/5 hover:bg-ink/10 disabled:opacity-35 disabled:cursor-not-allowed grid place-items-center cursor-pointer"
      >
        <Minus className="w-4 h-4" aria-hidden />
      </button>
      <output id={id} className="w-6 text-center font-semibold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        aria-label={`${label} +`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="w-10 h-10 rounded-full bg-ink/5 hover:bg-ink/10 disabled:opacity-35 disabled:cursor-not-allowed grid place-items-center cursor-pointer"
      >
        <Plus className="w-4 h-4" aria-hidden />
      </button>
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  id: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 ${
        checked ? "bg-sun" : "bg-ink/20"
      }`}
    >
      {/* left-0 anchors the knob: without it a button centres it, and "on" pushes it out over the label. */}
      <span
        className={`absolute left-0 top-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-7" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function ChipButton({
  on,
  children,
  onClick,
}: {
  on: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
        on ? "bg-brand text-white" : "bg-ink/5 text-ink hover:bg-ink/10"
      }`}
    >
      {children}
    </button>
  );
}

/* ---------- status ---------- */

/** Status colours are independent of the brand palette; every pair passes WCAG AA. */
const NEUTRAL = "bg-[#ECEEF1] text-[#4F5663]";
const STATUS_TONE: Record<RequestStatus, string> = {
  pending: "bg-[#FFF0D2] text-[#7A4A00]",
  confirmed: "bg-[#E1F4E9] text-[#0F6B42]",
  completed: "bg-[#E3EDF9] text-[#1D4E89]",
  rejected: NEUTRAL,
  expired: NEUTRAL,
  cancelled_by_guest: NEUTRAL,
  cancelled_by_host: NEUTRAL,
  guest_no_show: NEUTRAL,
  host_no_show: NEUTRAL,
  disputed: "bg-[#FDE9DF] text-[#9A3412]",
};

export function StatusPill({ status }: { status: RequestStatus }) {
  const { t } = useAppT();
  return (
    <span className={`inline-flex items-center h-7 px-3 rounded-full text-xs font-bold ${STATUS_TONE[status]}`}>
      {t.status[status]}
    </span>
  );
}

/**
 * Current time as state, refreshed every `intervalMs`. The clock is read only
 * after mount (0 on the first render), so prerendering never sees Date.now().
 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, intervalMs);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}

/** Live countdown to an ISO instant, e.g. "12:04" or "2 h 05 min". */
export function Countdown({ to, className = "" }: { to: string; className?: string }) {
  const now = useNow(1000);
  if (!now) return <span className={className}>…</span>;
  const ms = Math.max(0, new Date(to).getTime() - now);
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const txt = h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  return (
    <time dateTime={to} className={`tabular-nums ${className}`}>
      {txt}
    </time>
  );
}

export function Stars({ value, size = "w-4 h-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= Math.round(value) ? "fill-sun text-sun" : "text-ink/25"}`}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function RatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i}`}
          onClick={() => onChange(i)}
          className="p-1 cursor-pointer"
        >
          <Star className={`w-8 h-8 ${i <= value ? "fill-sun text-sun" : "text-ink/25"}`} aria-hidden />
        </button>
      ))}
    </div>
  );
}

/* ---------- layout bits ---------- */

export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
      <div className="min-w-0">
        <h1 className="font-display font-bold text-[clamp(2.5rem,5vw,4.25rem)] leading-[0.98] tracking-[-0.035em] text-balance">
          {title}
        </h1>
        {lead && <p className="mt-4 text-lg text-ink max-w-[56ch] leading-relaxed">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card rounded-[24px] p-6 md:p-7 ${className}`}>{children}</section>;
}

export function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[24px] border border-dashed border-line p-8 md:p-10 text-center">
      <p className="text-ink text-lg">{text}</p>
      {children && <div className="mt-5 flex justify-center">{children}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`rounded-[20px] bg-ink/5 animate-pulse ${className}`} />;
}

export function Alert({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" }) {
  return (
    <div
      role={tone === "warn" ? "alert" : "status"}
      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        tone === "warn" ? "bg-sun text-navy font-medium" : "bg-ink/5 text-ink"
      }`}
    >
      {children}
    </div>
  );
}
