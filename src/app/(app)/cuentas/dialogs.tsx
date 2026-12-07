"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, Loader2, Plus } from "lucide-react";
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
import { FormField } from "@/components/form-field";
import { DynamicIcon, ICON_OPTIONS } from "@/components/dynamic-icon";
import { useAction } from "@/hooks/use-action";
import {
  addLoanPayment,
  createAccount,
  createCard,
  createLoan,
  payCard,
  transferBetweenAccounts,
  updateAccount,
  updateCard,
  updateLoan,
} from "@/lib/actions";
import type {
  Account,
  CardWithBalance,
  LoanWithProgress,
} from "@/lib/types";
import { cn, formatMoney, todayISO } from "@/lib/utils";

const COLORS = [
  "#00C087",
  "#38BDF8",
  "#8B5CF6",
  "#F59E0B",
  "#F6465D",
  "#EC4899",
  "#14B8A6",
  "#64748B",
];

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className={cn(
            "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
            value === color ? "border-white" : "border-transparent"
          )}
          style={{ backgroundColor: color }}
          aria-label={`Color ${color}`}
        />
      ))}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-7 w-9 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
        aria-label="Color personalizado"
      />
    </div>
  );
}

function IconSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (icon: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50 text-primary">
        <DynamicIcon name={value} className="h-4 w-4" />
      </span>
      <Select value={value} onChange={(event) => onChange(event.target.value)}>
        {ICON_OPTIONS.map((icon) => (
          <option key={icon} value={icon}>
            {icon}
          </option>
        ))}
      </Select>
    </div>
  );
}

/* ------------------------------- Cuenta ------------------------------- */

export function AccountDialog({
  open,
  onOpenChange,
  account,
  defaultKind = "bank",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: Account | null;
  defaultKind?: "cash" | "bank";
}) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"cash" | "bank">(defaultKind);
  const [initialBalance, setInitialBalance] = useState("0");
  const [icon, setIcon] = useState("Landmark");
  const [color, setColor] = useState("#38BDF8");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!open) return;
    if (account) {
      setName(account.name);
      setKind(account.kind);
      setInitialBalance(String(account.initial_balance));
      setIcon(account.icon);
      setColor(account.color);
    } else {
      setName("");
      setKind(defaultKind);
      setInitialBalance("0");
      setIcon(defaultKind === "cash" ? "Banknote" : "Landmark");
      setColor(defaultKind === "cash" ? "#F59E0B" : "#38BDF8");
    }
  }, [open, account?.id, defaultKind]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      name,
      kind,
      initial_balance: Number(initialBalance) || 0,
      icon,
      color,
    };
    run(
      () =>
        account
          ? updateAccount({ id: account.id, ...payload })
          : createAccount(payload),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{account ? "Editar cuenta" : "Nueva cuenta"}</DialogTitle>
          <DialogDescription>
            Clasifica tu dinero como físico (efectivo) o digital (banco/billetera).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Nombre de la cuenta">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Cartera, BAC, Banco Agrícola"
              required
              maxLength={60}
            />
          </FormField>

          <FormField label="Tipo de dinero">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
              <button
                type="button"
                onClick={() => {
                  setKind("cash");
                  setIcon("Banknote");
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors",
                  kind === "cash"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                <DynamicIcon name="Banknote" className="h-4 w-4 text-amber-400" />
                Dinero físico
              </button>
              <button
                type="button"
                onClick={() => {
                  setKind("bank");
                  setIcon("Landmark");
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors",
                  kind === "bank"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                <DynamicIcon name="Landmark" className="h-4 w-4 text-sky-400" />
                Dinero digital
              </button>
            </div>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Saldo inicial"
              hint="El saldo que tienes hoy en esta cuenta."
            >
              <Input
                type="number"
                step="0.01"
                value={initialBalance}
                onChange={(event) => setInitialBalance(event.target.value)}
                className="accounting"
              />
            </FormField>
            <FormField label="Icono">
              <IconSelect value={icon} onChange={setIcon} />
            </FormField>
          </div>

          <FormField label="Color">
            <ColorPicker value={color} onChange={setColor} />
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
              {account ? "Guardar cambios" : "Crear cuenta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------- Transferencia ---------------------------- */

export function TransferDialog({
  open,
  onOpenChange,
  accounts,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const { pending, run } = useAction();
  const active = accounts.filter((account) => !account.is_archived);

  useEffect(() => {
    if (!open) return;
    setFrom(active[0]?.id ?? "");
    setTo(active[1]?.id ?? active[0]?.id ?? "");
    setAmount("");
    setDate(todayISO());
    setNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () =>
        transferBetweenAccounts({
          from_account_id: from,
          to_account_id: to,
          amount: Number(amount) || 0,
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
          <DialogTitle>Transferencia entre cuentas</DialogTitle>
          <DialogDescription>
            Mueve dinero entre tus propias cuentas. No cuenta como ingreso ni gasto.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Desde">
              <Select
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                required
              >
                <option value="" disabled>
                  Cuenta origen
                </option>
                {active.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} · {account.kind === "cash" ? "Físico" : "Digital"}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Hacia">
              <Select
                value={to}
                onChange={(event) => setTo(event.target.value)}
                required
              >
                <option value="" disabled>
                  Cuenta destino
                </option>
                {active
                  .filter((account) => account.id !== from)
                  .map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} · {account.kind === "cash" ? "Físico" : "Digital"}
                    </option>
                  ))}
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Monto">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
                className="accounting"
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

          <FormField label="Nota (opcional)">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ej. Retiro de efectivo del banco"
              className="min-h-[60px]"
            />
          </FormField>

          <div className="flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/10 p-3 text-xs text-sky-200">
            <ArrowLeftRight className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Esta operación es una transferencia interna: mueve saldo entre cuentas
              pero no altera tus ingresos, gastos ni ahorro del mes.
            </span>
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
            <Button type="submit" disabled={pending || active.length < 2}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Transferir
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- Tarjeta ------------------------------- */

export function CardDialog({
  open,
  onOpenChange,
  card,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card?: CardWithBalance | null;
}) {
  const [name, setName] = useState("");
  const [limit, setLimit] = useState("");
  const [initial, setInitial] = useState("0");
  const [cutoff, setCutoff] = useState("15");
  const [payment, setPayment] = useState("25");
  const [color, setColor] = useState("#8B5CF6");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!open) return;
    if (card) {
      setName(card.name);
      setLimit(String(card.credit_limit));
      setInitial(String(card.initial_balance));
      setCutoff(String(card.cutoff_day));
      setPayment(String(card.payment_day));
      setColor(card.color);
    } else {
      setName("");
      setLimit("");
      setInitial("0");
      setCutoff("15");
      setPayment("25");
      setColor("#8B5CF6");
    }
  }, [open, card?.id]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      name,
      credit_limit: Number(limit) || 0,
      initial_balance: Number(initial) || 0,
      cutoff_day: Number(cutoff) || 1,
      payment_day: Number(payment) || 15,
      color,
    };
    run(
      () => (card ? updateCard({ id: card.id, ...payload }) : createCard(payload)),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{card ? "Editar tarjeta" : "Nueva tarjeta de crédito"}</DialogTitle>
          <DialogDescription>
            El crédito disponible y el saldo consumido se calculan automáticamente
            con tus movimientos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Nombre de la tarjeta">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. BAC Visa Platinum"
              required
              maxLength={60}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Límite de crédito">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={limit}
                onChange={(event) => setLimit(event.target.value)}
                placeholder="2000.00"
                required
                className="accounting"
              />
            </FormField>
            <FormField
              label="Saldo consumido inicial"
              hint="Deuda actual antes de empezar a usar la app."
            >
              <Input
                type="number"
                min="0"
                step="0.01"
                value={initial}
                onChange={(event) => setInitial(event.target.value)}
                className="accounting"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Día de corte" hint="Del 1 al 31.">
              <Input
                type="number"
                min="1"
                max="31"
                value={cutoff}
                onChange={(event) => setCutoff(event.target.value)}
                required
              />
            </FormField>
            <FormField label="Día límite de pago" hint="Del 1 al 31.">
              <Input
                type="number"
                min="1"
                max="31"
                value={payment}
                onChange={(event) => setPayment(event.target.value)}
                required
              />
            </FormField>
          </div>

          <FormField label="Color">
            <ColorPicker value={color} onChange={setColor} />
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
              {card ? "Guardar cambios" : "Crear tarjeta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ----------------------------- Pagar tarjeta ----------------------------- */

export function PayCardDialog({
  card,
  accounts,
  onClose,
}: {
  card: CardWithBalance | null;
  accounts: Account[];
  onClose: () => void;
}) {
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const { pending, run } = useAction();
  const active = accounts.filter((account) => !account.is_archived);
  const debt = card ? Math.max(card.used_amount, 0) : 0;

  useEffect(() => {
    if (!card) return;
    setAccountId(active[0]?.id ?? "");
    setAmount(debt.toFixed(2));
    setDate(todayISO());
    setNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!card) return;
    run(
      () =>
        payCard({
          card_id: card.id,
          account_id: accountId,
          amount: Number(amount) || 0,
          date,
          note,
        }),
      { onSuccess: onClose }
    );
  }

  return (
    <Dialog open={Boolean(card)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pagar tarjeta</DialogTitle>
          <DialogDescription>
            {card ? (
              <>
                Deuda actual de <span className="text-foreground">{card.name}</span>:{" "}
                <span className="font-semibold text-coral-500">
                  {formatMoney(debt)}
                </span>
                . El pago sale de una cuenta y reduce la deuda.
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Monto a pagar">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                max={debt > 0 ? debt : undefined}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
                className="accounting"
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

          <FormField label="Pagar desde">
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
              placeholder="Ej. Pago mínimo de marzo"
              className="min-h-[60px]"
            />
          </FormField>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAmount(debt.toFixed(2))}
            >
              Deuda total ({formatMoney(debt)})
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAmount((debt / 2).toFixed(2))}
            >
              50%
            </Button>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending || debt <= 0 || active.length === 0}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Registrar pago
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- Préstamo ------------------------------- */

export function LoanDialog({
  open,
  onOpenChange,
  loan,
  defaultDirection = "lent",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan?: LoanWithProgress | null;
  defaultDirection?: "lent" | "borrowed";
}) {
  const [name, setName] = useState("");
  const [direction, setDirection] = useState<"lent" | "borrowed">(defaultDirection);
  const [principal, setPrincipal] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!open) return;
    if (loan) {
      setName(loan.name);
      setDirection(loan.direction);
      setPrincipal(String(loan.principal));
      setDueDate(loan.due_date ?? "");
      setNote(loan.note ?? "");
    } else {
      setName("");
      setDirection(defaultDirection);
      setPrincipal("");
      setDueDate("");
      setNote("");
    }
  }, [open, loan?.id, defaultDirection]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      name,
      direction,
      principal: Number(principal) || 0,
      due_date: dueDate || null,
      note,
    };
    run(
      () => (loan ? updateLoan({ id: loan.id, ...payload }) : createLoan(payload)),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{loan ? "Editar préstamo" : "Nuevo préstamo"}</DialogTitle>
          <DialogDescription>
            Controla lo que te deben o lo que debes, con abonos y fecha límite.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Nombre / persona">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Préstamo a Carlos, deuda con Ana"
              required
              maxLength={80}
            />
          </FormField>

          <FormField label="Dirección">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
              <button
                type="button"
                onClick={() => setDirection("lent")}
                className={cn(
                  "rounded-lg py-2 text-sm font-medium transition-colors",
                  direction === "lent"
                    ? "bg-card text-emerald-500 shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                Me deben
              </button>
              <button
                type="button"
                onClick={() => setDirection("borrowed")}
                className={cn(
                  "rounded-lg py-2 text-sm font-medium transition-colors",
                  direction === "borrowed"
                    ? "bg-card text-coral-500 shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                Yo debo
              </button>
            </div>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Monto total">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={principal}
                onChange={(event) => setPrincipal(event.target.value)}
                required
                className="accounting"
              />
            </FormField>
            <FormField label="Fecha límite (opcional)">
              <Input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Nota (opcional)">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Detalles del acuerdo"
              className="min-h-[60px]"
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
              {loan ? "Guardar cambios" : "Crear préstamo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- Abono ------------------------------- */

export function LoanPaymentDialog({
  loan,
  onClose,
}: {
  loan: LoanWithProgress | null;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!loan) return;
    setAmount(Math.max(loan.pending, 0).toFixed(2));
    setDate(todayISO());
    setNote("");
  }, [loan?.id, loan?.pending]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loan) return;
    run(
      () =>
        addLoanPayment({
          loan_id: loan.id,
          amount: Number(amount) || 0,
          date,
          note,
        }),
      { onSuccess: onClose }
    );
  }

  return (
    <Dialog open={Boolean(loan)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar abono</DialogTitle>
          <DialogDescription>
            {loan
              ? `${loan.name} · pendiente ${formatMoney(loan.pending)}`
              : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Monto del abono">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                max={loan ? loan.pending : undefined}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
                className="accounting"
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

          <FormField label="Nota (opcional)">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="min-h-[60px]"
            />
          </FormField>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loan && setAmount(loan.pending.toFixed(2))}
            >
              <Plus className="h-3.5 w-3.5" />
              Saldo pendiente
            </Button>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Registrar abono
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
