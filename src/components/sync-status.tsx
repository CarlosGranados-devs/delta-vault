"use client";

import { cn } from "@/lib/utils";
import { useRealtimeSync } from "@/components/realtime-sync-provider";

const LABELS = {
  connected: "En vivo",
  reconnecting: "Reconectando...",
  offline: "Sin conexión",
} as const;

const TITLES = {
  connected: "Sincronización en tiempo real activa entre tus dispositivos",
  reconnecting: "Recuperando la conexión en tiempo real con Supabase",
  offline: "Sin conexión en tiempo real. Configura Supabase o revisa tu red.",
} as const;

export function SyncStatus({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { status } = useRealtimeSync();
  const connected = status === "connected";
  const reconnecting = status === "reconnecting";

  return (
    <div
      title={TITLES[status]}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border/60 bg-secondary/30 px-2.5 py-1",
        compact && "gap-0 border-transparent bg-transparent px-0",
        className
      )}
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {connected ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        ) : null}
        <span
          className={cn(
            "relative inline-flex h-2 w-2 rounded-full",
            connected && "bg-emerald-400",
            reconnecting && "animate-pulse bg-amber-400",
            status === "offline" && "bg-zinc-500"
          )}
        />
      </span>
      {!compact ? (
        <span
          className={cn(
            "text-[10px] font-medium tracking-wide",
            connected && "text-emerald-400",
            reconnecting && "text-amber-400",
            status === "offline" && "text-muted-foreground"
          )}
        >
          {LABELS[status]}
        </span>
      ) : null}
    </div>
  );
}
