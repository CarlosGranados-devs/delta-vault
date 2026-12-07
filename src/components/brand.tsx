import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Isotipo de DeltaVault: una Δ (delta) geométrica que se lee como una bóveda.
 * Verde esmeralda #00C087 sobre fondo oscuro #0B0E11.
 */
export function DeltaVaultMark({
  className,
  withGlow = true,
}: {
  className?: string;
  withGlow?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        withGlow &&
          "after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:rounded-[30%] after:bg-emerald-500/25 after:blur-lg",
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        role="img"
        aria-label="DeltaVault"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="dv-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop stopColor="#10161C" />
            <stop offset="1" stopColor="#080B0F" />
          </linearGradient>
          <linearGradient id="dv-mark" x1="20" y1="16" x2="46" y2="50" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5EEAD4" />
            <stop offset="0.55" stopColor="#00C087" />
            <stop offset="1" stopColor="#00A876" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="62"
          height="62"
          rx="17"
          fill="url(#dv-bg)"
          stroke="#00C087"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <rect
          x="4.5"
          y="4.5"
          width="55"
          height="55"
          rx="14"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.04"
          strokeWidth="1"
        />
        <path
          d="M32 12.5 52.5 51h-41L32 12.5Z"
          fill="url(#dv-mark)"
        />
        <path
          d="M32 25.5 43.5 45h-23L32 25.5Z"
          fill="#0B0E11"
        />
      </svg>
    </span>
  );
}

export function Brand({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/dashboard"
      aria-label="DeltaVault — Liquidez, PnL y Portafolio"
      className={cn("inline-flex items-center gap-2.5", className)}
    >
      <DeltaVaultMark className="h-9 w-9" />
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            DeltaVault
          </span>
          <span className="mt-1 text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            Liquidez · PnL · Portafolio
          </span>
        </span>
      ) : null}
    </Link>
  );
}
