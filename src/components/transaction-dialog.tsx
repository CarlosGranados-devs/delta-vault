"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Banknote,
  CreditCard as CreditCardIcon,
  Loader2,
  Repeat,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/form-field";
import { useAction } from "@/hooks/use-action";
import { createTransaction, updateTransaction } from "@/lib/actions";
import type {
  Account,
  Category,
  CreditCard,
  Transaction,
  TransactionType,
} from "@/lib/types";
import { todayISO } from "@/lib/utils";
import { cn } from "@/lib/utils";

const TYPE_OPTIONS: Array<{
  value: TransactionType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}> = [
  { value: "expense", label: "Gasto", icon: TrendingDown, tone: "text-coral-500" },
  { value: "income", label: "Ingreso", icon: TrendingUp, tone: "text-emerald-500" },
  { value: "purchase", label: "Compra", icon: ShoppingBag, tone: "text-amber-400" },
  {
    value: "transfer",
    label: "Transferencia",
    icon: ArrowLeftRight,
    tone: "text-sky-400",
  },
];

export function TransactionDialog({
  accounts,
  categories,
  cards,
  transaction,
  trigger,
  open: controlledOpen,
  onOpenChange,
  defaultType = "expense",
  defaultDate,
}: {
  accounts: Account[];
  categories: Category[];
  cards: CreditCard[];
  transaction?: Transaction | null;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultType?: TransactionType;
  defaultDate?: string;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(defaultDate ?? todayISO());
  const [accountId, setAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [cardId, setCardId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [paymentSource, setPaymentSource] = useState<"account" | "card">("account");

  const { pending, run } = useAction();

  const categoryType = type === "income" ? "income" : "expense";
  const availableCategories = useMemo(
    () => categories.filter((category) => category.type === categoryType),
    [categories, categoryType]
  );

  const activeAccounts = useMemo(
    () => accounts.filter((account) => !account.is_archived),
    [accounts]
  );
  const activeCards = useMemo(
    () => cards.filter((card) => !card.is_archived),
    [cards]
  );

  useEffect(() => {
    if (!open) return;

    if (transaction) {
      setType(transaction.type);
      setAmount(String(transaction.amount));
      setDate(transaction.date);
      setAccountId(transaction.account_id ?? "");
      setToAccountId(transaction.to_account_id ?? "");
      setCardId(transaction.credit_card_id ?? "");
      setCategoryId(transaction.category_id ?? "");
      setNote(transaction.note ?? "");
      setRecurring(transaction.is_recurring);
      setPaymentSource(transaction.credit_card_id ? "card" : "account");
      return;
    }

    setType(defaultType);
    setAmount("");
    setDate(defaultDate ?? todayISO());
    setAccountId(activeAccounts[0]?.id ?? "");
    setToAccountId(activeAccounts[1]?.id ?? activeAccounts[0]?.id ?? "");
    setCardId(activeCards[0]?.id ?? "");
    setNote("");
    setRecurring(false);
    setPaymentSource(activeCards.length > 0 ? "card" : "account");

    const defaultCategoryType = defaultType === "income" ? "income" : "expense";
    const firstCategory = categories.find(
      (category) => category.type === defaultCategoryType
    );
    setCategoryId(firstCategory?.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, transaction?.id]);

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    const nextCategoryType = nextType === "income" ? "income" : "expense";
    const firstCategory = categories.find(
      (category) => category.type === nextCategoryType
    );
    setCategoryId(firstCategory?.id ?? "");
    if (nextType === "purchase" && activeCards.length === 0) {
      setPaymentSource("account");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const numericAmount = Number(amount);
    const base = {
      type,
      amount: numericAmount,
      date,
      note: note || null,
      is_recurring: recurring,
    };

    let input: Parameters<typeof createTransaction>[0];

    if (type === "transfer") {
      input = {
        ...base,
        account_id: accountId,
        to_account_id: toAccountId,
        credit_card_id: null,
        category_id: null,
      };
    } else if (type === "purchase") {
      input = {
        ...base,
        account_id: paymentSource === "card" ? null : accountId,
        to_account_id: null,
        credit_card_id: paymentSource === "card" ? cardId : null,
        category_id: categoryId,
      };
    } else {
      input = {
        ...base,
        account_id: accountId,
        to_account_id: null,
        credit_card_id: null,
        category_id: categoryId,
      };
    }

    run(
      () =>
        transaction
          ? updateTransaction(transaction.id, input)
          : createTransaction(input),
      { onSuccess: () => setOpen(false) }
    );
  }

  const content = (
    <DialogContent className="max-w-xl">
      <DialogHeader>
        <DialogTitle>
          {transaction ? "Editar movimiento" : "Nuevo movimiento"}
        </DialogTitle>
        <DialogDescription>
          {type === "transfer"
            ? "Las transferencias internas no cuentan como ingreso ni gasto."
            : "Registra el movimiento y manten tus saldos al día."}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border/70 bg-secondary/30 p-1.5 sm:grid-cols-4">
          {TYPE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleTypeChange(option.value)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-colors",
                  active
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className={cn("h-3.5 w-3.5", active ? option.tone : "")} />
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Monto">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <Input
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="h-11 pl-7 text-lg font-semibold accounting"
                required
              />
            </div>
          </FormField>
          <FormField label="Fecha">
            <Input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-11"
              required
            />
          </FormField>
        </div>

        {type === "transfer" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Desde">
              <Select
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                required
              >
                <option value="" disabled>
                  Selecciona una cuenta
                </option>
                {activeAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.kind === "cash" ? "Efectivo · " : "Digital · "}
                    {account.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Hacia">
              <Select
                value={toAccountId}
                onChange={(event) => setToAccountId(event.target.value)}
                required
              >
                <option value="" disabled>
                  Selecciona una cuenta
                </option>
                {activeAccounts
                  .filter((account) => account.id !== accountId)
                  .map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.kind === "cash" ? "Efectivo · " : "Digital · "}
                      {account.name}
                    </option>
                  ))}
              </Select>
            </FormField>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Categoría">
                <Select
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  required
                >
                  <option value="" disabled>
                    Selecciona una categoría
                  </option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              {type === "purchase" ? (
                <FormField label="Método de pago">
                  <div className="grid h-10 grid-cols-2 gap-1 rounded-xl border border-border bg-[#0A0E13]/80 p-1">
                    <button
                      type="button"
                      onClick={() => setPaymentSource("account")}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors",
                        paymentSource === "account"
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      <Banknote className="h-3.5 w-3.5" /> Cuenta
                    </button>
                    <button
                      type="button"
                      disabled={activeCards.length === 0}
                      onClick={() => setPaymentSource("card")}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40",
                        paymentSource === "card"
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      <CreditCardIcon className="h-3.5 w-3.5" /> Tarjeta
                    </button>
                  </div>
                </FormField>
              ) : null}
            </div>

            {type === "purchase" && paymentSource === "card" ? (
              <FormField
                label="Tarjeta de crédito"
                hint="La compra aumenta el saldo consumido de la tarjeta."
              >
                <Select
                  value={cardId}
                  onChange={(event) => setCardId(event.target.value)}
                  required
                >
                  <option value="" disabled>
                    Selecciona una tarjeta
                  </option>
                  {activeCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : (
              <FormField label={type === "income" ? "Cuenta de destino" : "Cuenta"}>
                <Select
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                  required
                >
                  <option value="" disabled>
                    Selecciona una cuenta
                  </option>
                  {activeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.kind === "cash" ? "Efectivo · " : "Digital · "}
                      {account.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </>
        )}

        <FormField label="Nota / descripción">
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ej. Almuerzo, pago de servicio, parlay NBA..."
            className="min-h-[70px]"
            maxLength={300}
          />
        </FormField>

        {type !== "transfer" ? (
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border/70 bg-secondary/20 px-3 py-2.5">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Repeat className="h-4 w-4" />
              Recurrente / suscripción
            </span>
            <input
              type="checkbox"
              checked={recurring}
              onChange={(event) => setRecurring(event.target.checked)}
              className="h-4 w-4 accent-[#00C087]"
            />
          </label>
        ) : null}

        {activeAccounts.length === 0 ? (
          <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Primero crea una cuenta en el módulo Cuentas para poder registrar
            movimientos.
          </p>
        ) : null}

        {availableCategories.length === 0 && type !== "transfer" ? (
          <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Crea una categoría de {categoryType === "income" ? "ingreso" : "gasto"} para
            continuar.
          </p>
        ) : null}

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={pending || activeAccounts.length === 0}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {transaction ? "Guardar cambios" : "Registrar movimiento"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      {content}
    </Dialog>
  );
}
