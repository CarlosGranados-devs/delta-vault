"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addMonthsToKey, monthKey } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function MonthSelector({
  month,
  basePath,
}: {
  month: string;
  basePath: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(next: string) {
    startTransition(() => {
      router.push(`${basePath}?month=${next}`);
    });
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card/60 p-1 transition-opacity",
        pending && "opacity-60"
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => go(addMonthsToKey(month, -1))}
        aria-label="Mes anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <input
        type="month"
        value={month}
        onChange={(event) => {
          if (event.target.value) go(event.target.value);
        }}
        className="h-8 w-[124px] cursor-pointer rounded-lg bg-transparent px-1 text-center text-xs font-medium capitalize text-foreground outline-none focus:ring-2 focus:ring-ring/40 [color-scheme:dark]"
        aria-label="Seleccionar mes"
      />
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => go(addMonthsToKey(month, 1))}
        aria-label="Mes siguiente"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
      {month !== monthKey() ? (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-[10px] uppercase"
          onClick={() => go(monthKey())}
        >
          Hoy
        </Button>
      ) : null}
    </div>
  );
}
