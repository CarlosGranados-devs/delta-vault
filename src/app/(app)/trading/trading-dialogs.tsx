"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FormField } from "@/components/form-field";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useAction } from "@/hooks/use-action";
import {
  createTradingOperation,
  deleteTradingTransfer,
  saveTradingSettings,
  transferTradingFunds,
  updateTradingOperation,
} from "@/lib/actions";
import type { Account, TradingOperation, TradingTransfer } from "@/lib/types";
import { cn, formatMoney, todayISO } from "@/lib/utils";

export function TradingOperationDialog({
  open,
  onOpenChange,
  operation,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  operation?: TradingOperation | null;
  defaultDate?: string;
}) {
  const [kind, setKind] = useState<"trading" | "parlay">("trading");
  const [date, setDate] = useState(defaultDate ?? todayISO());
  const [description, setDescription] = useState("");
  const [stake, setStake] = useState("");
  const [pnl, setPnl] = useState("");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!open) return;
    if (operation) {
      setKind(operation.kind);
      setDate(operation.date);
      setDescription(operation.description ?? "");
      setStake(String(operation.stake));
      setPnl(String(operation.pnl));
    } else {
      setKind("trading");
      setDate(defaultDate ?? todayISO());
      setDescription("");
      setStake("");
      setPnl("");
    }
  }, [open, operation?.id, defaultDate]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      date,
      kind,
      description,
      stake: Number(stake) || 0,
      pnl: Number(pnl) || 0,
    };
    run(
      () =>
        operation
          ? updateTradingOperation({ id: operation.id, ...payload })
          : createTradingOperation(payload),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{operation ? "Editar operación" : "Nueva operación"}</DialogTitle>
          <DialogDescription>
            Registra el stake y el resultado neto. Usa un número negativo para las
            pérdidas. Esta banca está aislada de tus finanzas diarias.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
            <button
              type="button"
              onClick={() => setKind("trading")}
              className={cn(
                "rounded-lg py-2 text-sm font-medium transition-colors",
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
                "rounded-lg py-2 text-sm font-medium transition-colors",
                kind === "parlay"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground"
              )}
            >
              Parlay
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Fecha">
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </FormField>
            <FormField label="Descripción / par">
              <Input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ej. BTC long, Lakers ML"
                maxLength={200}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Stake arriesgado" hint="Monto que pusiste en riesgo.">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={stake}
                onChange={(event) => setStake(event.target.value)}
                className="accounting"
                placeholder="0.00"
              />
            </FormField>
            <FormField
              label="Ganancia / pérdida neta"
              hint="Negativo si perdiste. Ej. -18.89"
            >
              <Input
                type="number"
                step="0.01"
                value={pnl}
                onChange={(event) => setPnl(event.target.value)}
                className="accounting"
                placeholder="0.00"
                required
              />
            </FormField>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {operation ? "Guardar cambios" : "Registrar operación"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BankrollDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: number;
}) {
  const [value, setValue] = useState(String(initial));
  const { pending, run } = useAction();

  useEffect(() => {
    if (open) setValue(String(initial));
  }, [open, initial]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(() => saveTradingSettings(Number(value) || 0), {
      onSuccess: () => onOpenChange(false),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar banca inicial</DialogTitle>
          <DialogDescription>
            Define el capital con el que empezaste a operar. La banca actual se
            calcula sumando los resultados de tus operaciones y transferencias.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Banca inicial">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className="h-11 text-lg font-semibold accounting"
              required
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Guardar banca
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TradingTransferDialog({
  open,
  onOpenChange,
  accounts,
  bankroll,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  bankroll: number;
}) {
  const [direction, setDirection] = useState<"to_main" | "from_main">("to_main");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const { pending, run } = useAction();
  const active = accounts.filter((account) => !account.is_archived);

  useEffect(() => {
    if (!open) return;
    setDirection("to_main");
    setAmount("");
    setAccountId(active[0]?.id ?? "");
    setDate(todayISO());
    setNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () =>
        transferTradingFunds({
          direction,
          amount: Number(amount) || 0,
          account_id: accountId,
          date,
          note,
        }),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transferir banca</DialogTitle>
          <DialogDescription>
            Mueve dinero entre la banca de trading y tu cuenta principal. Es una
            transferencia interna: no se registra como ingreso ni gasto.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
            <button
              type="button"
              onClick={() => setDirection("to_main")}
              className={cn(
                "rounded-lg py-2 text-xs font-medium transition-colors",
                direction === "to_main"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground"
              )}
            >
              Retirar a cuenta
            </button>
            <button
              type="button"
              onClick={() => setDirection("from_main")}
              className={cn(
                "rounded-lg py-2 text-xs font-medium transition-colors",
                direction === "from_main"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground"
              )}
            >
              Aportar a banca
            </button>
          </div>

          <div className="rounded-xl border border-border/70 bg-secondary/20 p-3 text-xs">
            <p className="text-muted-foreground">
              Banca actual disponible:{" "}
              <span className="font-semibold text-emerald-500">
                {formatMoney(bankroll)}
              </span>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Monto">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                max={direction === "to_main" ? bankroll : undefined}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="accounting"
                required
              />
            </FormField>
            <FormField label="Fecha">
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </FormField>
          </div>

          <FormField
            label={direction === "to_main" ? "Cuenta de destino" : "Cuenta de origen"}
          >
            <Select
              value={accountId}
              onChange={(event) => setAccountId(event.target.value)}
              required
            >
              <option value="" disabled>
                Selecciona una cuenta
              </option>
              {active.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} · {account.kind === "cash" ? "Físico" : "Digital"}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Nota (opcional)">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="min-h-[60px]"
              placeholder="Ej. Retiro de ganancias del mes"
            />
          </FormField>

          {direction === "to_main" && Number(amount) > bankroll ? (
            <p className="rounded-xl border border-coral-500/25 bg-coral-500/10 px-3 py-2 text-xs text-coral-500">
              El monto excede la banca disponible.
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                pending ||
                active.length === 0 ||
                (direction === "to_main" && Number(amount) > bankroll)
              }
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Transferir
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TransfersHistoryDialog({
  open,
  onOpenChange,
  transfers,
  accounts,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transfers: TradingTransfer[];
  accounts: Account[];
}) {
  const accountMap = new Map(accounts.map((account) => [account.id, account]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transferencias de banca</DialogTitle>
          <DialogDescription>
            Cada transferencia también creó un movimiento espejo en tus cuentas.
            Al eliminarla, se revierte ese movimiento.
          </DialogDescription>
        </DialogHeader>

        {transfers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/70 bg-card/20 px-4 py-8 text-center text-sm text-muted-foreground">
            Aún no hay transferencias entre la banca y tus cuentas.
          </p>
        ) : (
          <div className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
            {transfers.map((transfer) => (
              <div
                key={transfer.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/20 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={transfer.direction === "to_main" ? "warning" : "success"}>
                      {transfer.direction === "to_main" ? "Retiro" : "Aporte"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {transfer.date.split("-").reverse().join("/")}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {transfer.account_id
                      ? accountMap.get(transfer.account_id)?.name ?? "Cuenta eliminada"
                      : "Cuenta eliminada"}
                    {transfer.note ? ` · ${transfer.note}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-sm font-semibold accounting",
                      transfer.direction === "to_main"
                        ? "text-amber-400"
                        : "text-emerald-500"
                    )}
                  >
                    {formatMoney(transfer.amount)}
                  </span>
                  <ConfirmDialog
                    title="Eliminar transferencia"
                    description="Se eliminará el registro de banca y su movimiento espejo en tus cuentas. La banca se recalculará."
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-coral-500"
                        aria-label="Eliminar transferencia"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    }
                    action={() => deleteTradingTransfer(transfer.id)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
