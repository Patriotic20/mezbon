"use client";

/**
 * The app's own layer over shadcn/ui, styled to the Meezbon.uz design system
 * (see the palette notes in app/globals.css).
 *
 * `components/ui/*` are the shadcn primitives, added with `npx shadcn add <name>`.
 * This file adapts them to how the app uses them: pill buttons with large touch
 * targets, the language-aware link, status tones, a labelled field. Pages import
 * from here; reach into `components/ui` directly only for something this file
 * does not cover.
 */
import { ArrowUpRight, Minus, Plus, Star } from "lucide-react";
import Link from "next/link";
import { createContext, use, useId, type ComponentProps, type ReactNode } from "react";
import { Alert as UiAlert } from "@/components/ui/alert";
import { Avatar as UiAvatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Button as UiButton } from "@/components/ui/button";
import { Card as UiCard } from "@/components/ui/card";
import { Input as UiInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner as UiSpinner } from "@/components/ui/spinner";
import { Textarea as UiTextarea } from "@/components/ui/textarea";
import { useHref } from "@/lib/hooks";
import { localDigits, maskPhone, PHONE_DIGITS, PHONE_EXAMPLE, PHONE_PATTERN, PHONE_PREFIX } from "@/lib/phone";
import { cn } from "@/lib/utils";

/** Joins class names; later classes win over earlier ones that set the same property. */
export const cx = cn;

/** A link inside the app; the current language is added to the path. */
export function AppLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const toHref = useHref();
  return <Link href={toHref(href)} {...props} />;
}

/** The wordmark. There is no symbol yet; one can be added here once it exists. */
export function Logo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex select-none items-baseline whitespace-nowrap font-display text-[1.65rem] font-extrabold leading-none tracking-[-0.03em]", inverted ? "text-white" : "text-ink", className)}>
      Meezbon
      <span className={cn("ml-0.5 text-[1.05rem] font-bold", inverted ? "text-sun" : "text-brand")}>.uz</span>
    </span>
  );
}

// ------------------------------------------------------------------ buttons

const BUTTON = {
  /** Turquoise: the main action on light surfaces. */
  primary: "default",
  /** Saffron: the one call to action that matters most on the screen. */
  accent: "accent",
  secondary: "outline",
  danger: "destructive",
  ghost: "ghost",
} as const;
type ButtonVariant = keyof typeof BUTTON;

export function Button({
  variant = "primary",
  loading = false,
  disabled,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof UiButton>, "variant" | "size" | "asChild"> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <UiButton
      type="button"
      variant={BUTTON[variant]}
      size="touch"
      disabled={disabled || loading}
      className={cn("cursor-pointer", variant === "secondary" && "bg-card", className)}
      {...props}
    >
      {loading && <UiSpinner />}
      {children}
    </UiButton>
  );
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof AppLink> & { variant?: ButtonVariant }) {
  return (
    <UiButton asChild variant={BUTTON[variant]} size="touch" className={cn(variant === "secondary" && "bg-card", className)}>
      <AppLink {...props} />
    </UiButton>
  );
}

/**
 * The signature pill: on hover the label rolls up and a copy rolls in from
 * below, while the arrow in the dark dot turns. Motion is CSS-only (.btn-roll).
 * Use it for the one headline action of a section, not for every button.
 */
export function RollButton({
  children,
  tone = "sun",
  className,
  href,
  type = "button",
  onClick,
}: {
  children: string;
  tone?: "sun" | "white";
  className?: string;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
}) {
  const classes = cn("btn-roll", tone === "sun" ? "btn-sun" : "btn-white", className);
  const inner = (
    <>
      <span className="btn-label">
        <span>{children}</span>
        <span aria-hidden>{children}</span>
      </span>
      <span className="btn-dot" aria-hidden>
        <ArrowUpRight className="size-4" strokeWidth={2.2} />
      </span>
    </>
  );
  if (href !== undefined) {
    return (
      <AppLink href={href} onClick={onClick} className={classes}>
        {inner}
      </AppLink>
    );
  }
  return (
    <button type={type} onClick={onClick} className={classes}>
      {inner}
    </button>
  );
}

/** A pill that is either on or off: city and filter choices. */
export function Chip({ on, className, ...props }: ComponentProps<"button"> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors",
        on ? "bg-brand text-white" : "border border-line bg-card text-ink hover:bg-ink/5",
        className,
      )}
      {...props}
    />
  );
}

/** Plus/minus control for small whole numbers. */
export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (value: number) => void; label: string }) {
  const step = "grid size-11 cursor-pointer place-items-center rounded-full bg-ink/5 text-ink hover:bg-ink/10 disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button type="button" className={step} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${label} −`}>
        <Minus className="size-4" aria-hidden />
      </button>
      <output className="w-6 text-center font-semibold tabular-nums">{value}</output>
      <button type="button" className={step} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${label} +`}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}

// ------------------------------------------------------------------- fields

const FieldId = createContext<string | undefined>(undefined);

/** The id of the enclosing `<Field>`, for a control that is not one of the wrappers below. */
export const useFieldId = () => use(FieldId);

/** A labelled form control: the label, the control passed as children, and an optional hint. */
export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("grid min-w-0 content-start gap-2", className)}>
      <Label htmlFor={id} className="font-semibold text-ink">
        {label}
      </Label>
      <FieldId value={id}>{children}</FieldId>
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

const CONTROL = "h-12 rounded-2xl bg-card px-4 text-base text-ink placeholder:text-muted-foreground/80 focus-visible:ring-2 focus-visible:ring-brand/20 md:text-base";

export function Input({ className, id, ...props }: ComponentProps<typeof UiInput>) {
  const fieldId = useFieldId();
  return <UiInput id={id ?? fieldId} className={cn(CONTROL, className)} {...props} />;
}

/**
 * A phone number typed into a fixed template: +998 (66) 147 25 36.
 * `value` and `onChange` carry the number as it is stored, "+998661472536";
 * an unfinished number is passed on unfinished, and the pattern stops the form.
 */
export function PhoneInput({ value, onChange, ...props }: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type" | "pattern"> & { value: string; onChange: (value: string) => void }) {
  const local = value.startsWith(PHONE_PREFIX) ? value.slice(PHONE_PREFIX.length).replace(/\D/g, "").slice(0, PHONE_DIGITS) : "";
  return (
    <Input
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      placeholder={PHONE_EXAMPLE}
      pattern={PHONE_PATTERN}
      title={PHONE_EXAMPLE}
      maxLength={PHONE_EXAMPLE.length}
      className="tabular-nums"
      {...props}
      value={maskPhone(local)}
      onChange={(e) => {
        const next = localDigits(e.target.value);
        if (next !== null) onChange(next ? PHONE_PREFIX + next : "");
      }}
    />
  );
}

export function Textarea({ className, id, ...props }: ComponentProps<typeof UiTextarea>) {
  const fieldId = useFieldId();
  return <UiTextarea id={id ?? fieldId} className={cn(CONTROL, "h-auto min-h-28 py-3", className)} {...props} />;
}

/**
 * A ruler: a slider over a few whole values with every value marked below it.
 * Tapping a mark picks that value.
 */
export function Ruler({ value, values, onChange, id }: { value: number; values: readonly number[]; onChange: (value: number) => void; id?: string }) {
  const fieldId = useFieldId();
  const min = values[0] ?? 0;
  const max = values[values.length - 1] ?? 0;
  return (
    <div>
      <input
        type="range"
        id={id ?? fieldId}
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 w-full cursor-pointer accent-brand"
      />
      {/* The thumb is about 16px wide, so the marks are inset by half of it to sit under its centre. */}
      <div className="flex justify-between px-2" aria-hidden>
        {values.map((v) => (
          <button
            key={v}
            type="button"
            tabIndex={-1}
            onClick={() => onChange(v)}
            className={cn(
              // No width, so the marks stay under the track; the ::before is the part a finger hits.
              "relative flex w-0 cursor-pointer flex-col items-center gap-1 text-sm tabular-nums before:absolute before:-inset-x-5 before:-bottom-2 before:top-0",
              v === value ? "font-bold text-brand" : "text-muted-foreground",
            )}
          >
            <span className={cn("h-2 w-px", v === value ? "bg-brand" : "bg-sand-300")} />
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The platform's own picker, which is what works best on a phone. */
export function Select({ className, id, ...props }: Omit<ComponentProps<typeof NativeSelect>, "size">) {
  const fieldId = useFieldId();
  return <NativeSelect id={id ?? fieldId} size="lg" className={cn("w-full", className)} {...props} />;
}

// ----------------------------------------------------------------- surfaces

/**
 * A raised white panel. shadcn's Card is a flex column built for
 * CardHeader/CardContent; the app mostly puts free-form content in cards, so
 * those layout defaults are reset here.
 */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <UiCard className={cn("surface-card block flex-row gap-0 rounded-3xl p-6 text-base ring-0 md:p-7", className)} {...props} />;
}

/** Status colours are independent of the brand palette; every pair passes WCAG AA. */
const TONE = {
  neutral: "bg-[#ECEEF1] text-[#4F5663]",
  info: "bg-[#E3EDF9] text-[#1D4E89]",
  success: "bg-[#E1F4E9] text-[#0F6B42]",
  warning: "bg-[#FFF0D2] text-[#7A4A00]",
  danger: "bg-[#FDE9DF] text-[#9A3412]",
} as const;
export type Tone = keyof typeof TONE;

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return <UiBadge variant="secondary" className={cn("h-7 px-3 font-bold", TONE[tone], className)} {...props} />;
}

export function Alert({ tone = "info", className, ...props }: ComponentProps<"div"> & { tone?: Tone }) {
  // Only errors interrupt a screen reader; everything else is announced politely.
  return (
    <UiAlert
      role={tone === "danger" ? "alert" : "status"}
      className={cn("rounded-2xl border-transparent px-4 py-3 leading-relaxed", tone === "info" ? "bg-ink/5 text-ink" : TONE[tone], className)}
      {...props}
    />
  );
}

export function Spinner({ className }: { className?: string }) {
  return <UiSpinner className={className} />;
}

export function PageLoading() {
  return (
    <div className="flex justify-center pb-24 pt-44 text-brand">
      <UiSpinner className="size-8" />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-3xl bg-ink/5", className)} />;
}

export function Avatar({ name, src, size = 48 }: { name: string; src: string | null; size?: number }) {
  return (
    <UiAvatar style={{ width: size, height: size }}>
      {src && <AvatarImage src={src} alt={name} className="object-top" />}
      <AvatarFallback aria-hidden className="bg-brand-light font-display font-bold text-brand-deep" style={{ fontSize: size * 0.4 }}>
        {name.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </UiAvatar>
  );
}

export function Stars({ value, label, className }: { value: number; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm font-semibold tabular-nums", className)} aria-label={label}>
      <Star className="size-4 fill-sun text-sun" aria-hidden />
      {value.toFixed(1)}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line p-8 text-center md:p-10">
      <p className="text-lg text-ink">{title}</p>
      {children && <div className="mt-5 flex justify-center">{children}</div>}
    </div>
  );
}

/**
 * The frame of every screen except the landing page: space for the floating
 * nav, a content column, and a large display heading.
 */
export function Page({
  title,
  lead,
  children,
  narrow = false,
  actions,
}: {
  title?: string;
  lead?: string;
  children: ReactNode;
  narrow?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full px-5 pb-24 pt-28 md:px-10 md:pt-32", narrow ? "max-w-2xl" : "max-w-[1320px]")}>
      {(title || actions) && (
        <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            {title && <h1 className={cn("display text-ink", narrow ? "text-[clamp(2.25rem,4vw,3.25rem)]" : "text-[clamp(2.5rem,5vw,4.25rem)]")}>{title}</h1>}
            {lead && <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-ink">{lead}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </div>
  );
}
