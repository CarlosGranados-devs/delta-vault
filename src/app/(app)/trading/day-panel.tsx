"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FormField } from "@/components/form-field";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useAction } from "@/hooks/use-action";
import { createTradingOperation, deleteTradingOperation } from "@/lib/actions";
import type { TradingOperation } from "@/lib/types";
import { cn, formatMoney, formatSignedMoney } from "@/lib/utils";

function longDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("es-SV", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function TradingDayPanel({
  date,
  operations,
  onClose,
  onEdit,
}: {
  date: string;
  operations: TradingOperation[];
  onClose: () => void;
  onEdit: (operation: TradingOperation) => void;
}) {
  const [mode, setMode] = useState<"quick" | "detail">("quick");
  const [quickPnl, setQuickPnl] = useState("");
  const [kind, setKind] = useState<"trading" | "parlay">("trading");
  const [description, setDescription] = useState("");
  const [stake, setStake] = useState("");
  const [pnl, setPnl] = useState("");
  const { pending, run } = useAction();

  const dayTotal = operations.reduce((sum, operation) => sum + operation.pnl, 0);

  function submitQuick(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () =>
        createTradingOperation({
          date,
          kind: "trading",
          description: "Resultado neto del día",
          stake: 0,
          pnl: Number(quickPnl) || 0,
        }),
      { onSuccess: () => setQuickPnl("") }
    );
  }

  function submitDetail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () =>
        createTradingOperation({
          date,
          kind,
          description,
          stake: Number(stake) || 0,
          pnl: Number(pnl) || 0,
        }),
      {
        onSuccess: () => {
          setDescription("");
          setStake("");
          setPnl("");
        },
      }
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="capitalize">{longDate(date)}</DialogTitle>
          <DialogDescription>
            {operations.length === 0
              ? "Sin operaciones registradas. Agrega un resultado rápido o una operación detallada."
              : `${operations.length} operación${operations.length === 1 ? "" : "es"} · Neto del día:`}
            {operations.length > 0 ? (
              <span
                className={cn(
                  "ml-1 font-semibold",
                  dayTotal >= 0 ? "text-emerald-500" : "text-coral-500"
                )}
              >
                {formatSignedMoney(dayTotal)}
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
          <button
            type="button"
            onClick={() => setMode("quick")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors",
              mode === "quick"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            Resultado rápido
          </button>
          <button
            type="button"
            onClick={() => setMode("detail")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors",
              mode === "detail"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            <Plus className="h-3.5 w-3.5 text-emerald-500" />
            Operación detallada
          </button>
        </div>

        {mode === "quick" ? (
          <form onSubmit={submitQuick} className="space-y-3">
            <FormField
              label="Resultado neto del día"
              hint="Positivo para ganancias, negativo para pérdidas. Ej. +26.52 / -18.89"
            >
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  value={quickPnl}
                  onChange={(event) => setQuickPnl(event.target.value)}
                  placeholder="0.00"
                  className="h-11 text-lg font-semibold accounting"
                  required
                  autoFocus
                />
                <Button type="submit" size="lg" disabled={pending}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Guardar
                </Button>
              </div>
            </FormField>
          </form>
        ) : (
          <form onSubmit={submitDetail} className="space-y-3">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
              <button
                type="button"
                onClick={() => setKind("trading")}
                className={cn(
                  "rounded-lg py-1.5 text-xs font-medium",
                  kind === "trading"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                Trading
              </button>
              <button
                type="button"
                onClick={() => setKind("parlay")}
                className={cn(
                  "rounded-lg py-1.5 text-xs font-medium",
                  kind === "parlay"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                Parlay
              </button>
            </div>

            <FormField label="Descripción / par">
              <Input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ej. BTC long 15m, Parlay NBA"
                maxLength={200}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Stake">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={stake}
                  onChange={(event) => setStake(event.target.value)}
                  placeholder="0.00"
                  className="accounting"
                />
              </FormField>
              <FormField label="PnL neto">
                <Input
                  type="number"
                  step="0.01"
                  value={pnl}
                  onChange={(event) => setPnl(event.target.value)}
                  placeholder="0.00"
                  className="accounting"
                  required
                />
              </FormField>
            </div>

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Agregar operación
            </Button>
          </form>
        )}

        <div className="border-t border-border/70 pt-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Operaciones del día
          </p>

          {operations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/70 bg-card/20 px-4 py-6 text-center text-xs text-muted-foreground">
              Todavía no hay operaciones para este día.
            </p>
          ) : (
            <div className="max-h-[32vh] space-y-2 overflow-y-auto pr-1">
              {operations.map((operation) => (
                <div
                  key={operation.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/20 p-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={operation.kind === "parlay" ? "purple" : "secondary"}>
                        {operation.kind === "parlay" ? "Parlay" : "Trading"}
                      </Badge>
                      <p className="truncate text-xs font-medium">
                        {operation.description || "Sin descripción"}
                      </p>
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Stake {formatMoney(operation.stake)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      className={cn(
                        "text-sm font-semibold accounting",
                        operation.pnl > 0
                          ? "text-emerald-500"
                          : operation.pnl < 0
                            ? "text-coral-500"
                            : "text-muted-foreground"
                      )}
                    >
                      {formatSignedMoney(operation.pnl)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(operation)}
                      aria-label="Editar operación"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <ConfirmDialog
                      title="Eliminar operación"
                      description="La banca y el calendario PnL se recalcularán automáticamente."
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-coral-500"
                          aria-label="Eliminar operación"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      }
                      action={() => deleteTradingOperation(operation.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
