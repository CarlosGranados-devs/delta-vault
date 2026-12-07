import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/brand";

export const metadata: Metadata = {
  title: "Sin conexión",
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Brand />
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-card text-muted-foreground">
        <WifiOff className="h-7 w-7" />
      </div>
      <div>
        <h1 className="text-2xl font-semibold">Sin conexión</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          No pudimos cargar esta pantalla. Revisa tu conexión a internet e
          inténtalo de nuevo.
        </p>
      </div>
      <Button asChild>
        <Link href="/dashboard">Volver al resumen</Link>
      </Button>
    </div>
  );
}
