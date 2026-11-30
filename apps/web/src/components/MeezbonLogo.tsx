import React from "react";

interface MeezbonLogoProps {
  className?: string;
  showUzDomain?: boolean;
  inverted?: boolean;
}

/**
 * Wordmark only. The circle-and-chevrons mark came from another product and
 * was removed; a real Meezbon mark can be added here once it exists.
 */
export default function MeezbonLogo({
  className = "h-10",
  showUzDomain = true,
  inverted = false,
}: MeezbonLogoProps) {
  const wordColor = inverted ? "#ffffff" : "#0d1b2a";
  const uzColor = inverted ? "#f2a93b" : "#0c5468";

  return (
    <span className={`inline-flex items-center select-none whitespace-nowrap ${className}`}>
      <span
        className="font-display font-extrabold tracking-[-0.03em] leading-none"
        style={{ fontSize: "1.65rem", color: wordColor }}
      >
        Meezbon
        {showUzDomain && (
          <span className="text-[1.05rem] font-bold ml-0.5" style={{ color: uzColor }}>
            .uz
          </span>
        )}
      </span>
    </span>
  );
}
