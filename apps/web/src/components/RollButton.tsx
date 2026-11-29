import React from "react";
import Link from "@/components/locale-link";
import { ArrowUpRight } from "lucide-react";

type Tone = "sun" | "white";

interface Common {
  children: string;
  tone?: Tone;
  className?: string;
}

type Props =
  | (Common & { href: string; onClick?: () => void; type?: never })
  | (Common & { href?: undefined; type?: "button" | "submit"; onClick?: () => void });

/**
 * Pill button: the label rolls up and a copy rolls in from below on hover,
 * while the arrow in the navy dot turns. Motion is CSS-only (.btn-roll).
 */
export default function RollButton(props: Props) {
  const { children, tone = "sun", className = "" } = props;
  const cls = `btn-roll ${tone === "sun" ? "btn-sun" : "btn-white"} ${className}`;
  const inner = (
    <>
      <span className="btn-label">
        <span>{children}</span>
        <span aria-hidden>{children}</span>
      </span>
      <span className="btn-dot" aria-hidden>
        <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
      </span>
    </>
  );

  if (props.href !== undefined) {
    return (
      <Link href={props.href} onClick={props.onClick} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={props.type ?? "button"} onClick={props.onClick} className={cls}>
      {inner}
    </button>
  );
}
