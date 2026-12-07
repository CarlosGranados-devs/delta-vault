"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Download,
  FilterX,
  Lock,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { TransactionDialog } from "@/components/transaction-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { DynamicIcon } from "@/components/dynamic-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { deleteTransaction } from "@/lib/actions";
import type {
  Account,
  Category,
  CreditCard,
  Transaction,
  TransactionType,
} from "@/lib/types";
import {
  cn,
  formatMoney,
  formatSignedMoney,
  monthKey,
} from "@/lib/utils";

const TYPE_LABELS: Record<TransactionType, string> = {
  income: "Ingreso",
  expense: "Gasto",
  purchase: "Compra",
  transfer: "Transferencia",
};

const TYPE_BADGES: Record<TransactionType, "success" | "danger" | "warning" | "secondary"> = {
  income: "success",
  expense: "danger",
  purchase: "warning",
  transfer: "secondary",
};

export function MovementsClient({
  accounts,
  categories,
  cards,
  transactions,
}: {
  accounts: Account[];
  categories: Category[];
  cards: CreditCard[];
  transactions: Transaction[];
}) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [accountId, setAccountId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<Transaction | null>(null);

  const accountMap = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts]
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );
  const cardMap = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (type !== "all" && tx.type !== type) return false;
        if (categoryId !== "all" && tx.category_id !== categoryId) return false;
        if (
          accountId !== "all" &&
          tx.account_id !== accountId &&
          tx.to_account_id !== accountId
        ) {
          return false;
        }
        if (from && tx.date < from) return false;
        if (to && tx.date > to) return false;
        if (query) {
          const category = tx.category_id ? categoryMap.get(tx.category_id) : null;
          const account = tx.account_id ? accountMap.get(tx.account_id) : null;
          const toAccount = tx.to_account_id ? accountMap.get(tx.to_account_id) : null;
          const card = tx.credit_card_id ? cardMap.get(tx.credit_card_id) : null;
          const haystack = [
            tx.note ?? "",
            category?.name ?? "",
            account?.name ?? "",
            toAccount?.name ?? "",
            card?.name ?? "",
            TYPE_LABELS[tx.type],
            String(tx.amount),
            tx.date,
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date === b.date) {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        return a.date < b.date ? 1 : -1;
      });
  }, [transactions, type, categoryId, accountId, from, to, search, accountMap, categoryMap, cardMap]);

  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const tx of filtered) {
      if (tx.type === "income") income += tx.amount;
      else if (tx.type === "expense" || tx.type === "purchase") expenses += tx.amount;
    }
    return { income, expenses, net: income - expenses };
  }, [filtered]);

  const activeFilters =
    (search ? 1 : 0) +
    (type !== "all" ? 1 : 0) +
    (categoryId !== "all" ? 1 : 0) +
    (accountId !== "all" ? 1 : 0) +
    (from ? 1 : 0) +
    (to ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setType("all");
    setCategoryId("all");
    setAccountId("all");
    setFrom("");
    setTo("");
  }

  function exportCsv() {
    const header = [
      "Fecha",
      "Tipo",
      "Monto",
      "Categoría",
      "Cuenta origen",
      "Cuenta destino",
      "Tarjeta",
      "Nota",
      "Recurrente",
    ];
    const rows = filtered.map((tx) => [
      tx.date,
      TYPE_LABELS[tx.type],
      tx.amount.toFixed(2),
      tx.category_id ? categoryMap.get(tx.category_id)?.name ?? "" : "",
      tx.account_id ? accountMap.get(tx.account_id)?.name ?? "" : "",
      tx.to_account_id ? accountMap.get(tx.to_account_id)?.name ?? "" : "",
      tx.credit_card_id ? cardMap.get(tx.credit_card_id)?.name ?? "" : "",
      tx.note ?? "",
      tx.is_recurring ? "Sí" : "No",
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `movimientos-${monthKey()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Movimientos"
        description="Ingresos, gastos, compras y transferencias internas de tus cuentas."
        icon="ArrowLeftRight"
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>
            <TransactionDialog
              accounts={accounts}
              categories={categories}
              cards={cards}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  Nuevo movimiento
                </Button>
              }
            />
          </>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Ingresos filtrados
          </p>
          <p className="mt-1.5 text-lg font-semibold text-emerald-500 accounting">
            +{formatMoney(totals.income)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Gastos filtrados
          </p>
          <p className="mt-1.5 text-lg font-semibold text-coral-500 accounting">
            −{formatMoney(totals.expenses)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Neto
          </p>
          <p
            className={cn(
              "mt-1.5 text-lg font-semibold accounting",
              totals.net >= 0 ? "text-emerald-500" : "text-coral-500"
            )}
          >
            {formatSignedMoney(totals.net)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Registros
          </p>
          <p className="mt-1.5 text-lg font-semibold accounting">{filtered.length}</p>
        </Card>
      </div>

      <Card className="mt-4">
        <CardContent className="p-4">
          <div className="grid gap-2.5 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por nota, categoría, cuenta, monto..."
                className="pl-9"
              />
            </div>
            <Select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="lg:col-span-2"
              aria-label="Tipo"
            >
              <option value="all">Todos los tipos</option>
              <option value="income">Ingresos</option>
              <option value="expense">Gastos</option>
              <option value="purchase">Compras</option>
              <option value="transfer">Transferencias</option>
            </Select>
            <Select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className="lg:col-span-2"
              aria-label="Categoría"
            >
              <option value="all">Todas las categorías</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.type === "income" ? "↑ " : "↓ "}
                  {category.name}
                </option>
              ))}
            </Select>
            <Select
              value={accountId}
              onChange={(event) => setAccountId(event.target.value)}
              className="lg:col-span-2"
              aria-label="Cuenta"
            >
              <option value="all">Todas las cuentas</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-2 lg:col-span-2">
              <Input
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                aria-label="Desde"
                title="Desde"
              />
              <Input
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                aria-label="Hasta"
                title="Hasta"
              />
            </div>
          </div>

          {activeFilters > 0 ? (
            <div className="mt-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {activeFilters} filtro{activeFilters === 1 ? "" : "s"} activo
                {activeFilters === 1 ? "" : "s"}
              </p>
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <FilterX className="h-3.5 w-3.5" />
                Limpiar
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="mt-4 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon="Receipt"
            title="No hay movimientos"
            description={
              activeFilters > 0
                ? "Prueba cambiando los filtros o registra un nuevo movimiento."
                : "Registra tu primer ingreso, gasto o compra para verlo aquí."
            }
            action={
              <TransactionDialog
                accounts={accounts}
                categories={categories}
                cards={cards}
                trigger={
                  <Button>
                    <Plus className="h-4 w-4" />
                    Nuevo movimiento
                  </Button>
                }
              />
            }
            className="border-0 bg-transparent"
          />
        ) : (
          <div>
            <div className="hidden grid-cols-[92px_1fr_130px_150px_110px_92px] gap-3 border-b border-border/60 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:grid">
              <span>Fecha</span>
              <span>Detalle</span>
              <span>Categoría</span>
              <span>Cuenta / Tarjeta</span>
              <span className="text-right">Monto</span>
              <span className="text-right">Acciones</span>
            </div>

            <div className="divide-y divide-border/50">
              {filtered.map((tx) => {
                const category = tx.category_id
                  ? categoryMap.get(tx.category_id)
                  : null;
                const account = tx.account_id ? accountMap.get(tx.account_id) : null;
                const toAccount = tx.to_account_id
                  ? accountMap.get(tx.to_account_id)
                  : null;
                const card = tx.credit_card_id
                  ? cardMap.get(tx.credit_card_id)
                  : null;
                const isIncome = tx.type === "income";
                const isTransfer = tx.type === "transfer";
                const color = isTransfer
                  ? "#38BDF8"
                  : category?.color ?? (isIncome ? "#00C087" : "#F6465D");
                const locked = tx.origin === "trading";
                const canEdit = tx.origin === "manual";

                let detail = tx.note ?? category?.name ?? TYPE_LABELS[tx.type];
                if (isTransfer && !tx.note) {
                  if (account && toAccount) detail = `${account.name} → ${toAccount.name}`;
                  else if (card) detail = `Pago de tarjeta ${card.name}`;
                  else if (toAccount) detail = `Entrada a ${toAccount.name}`;
                  else if (account) detail = `Salida de ${account.name}`;
                }

                return (
                  <div
                    key={tx.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/25 sm:grid-cols-[92px_1fr_130px_150px_110px_92px]"
                  >
                    <div className="hidden text-xs text-muted-foreground sm:block">
                      {tx.date.split("-").reverse().join("/")}
                    </div>

                    <div className="flex min-w-0 items-center gap-2.5 sm:block">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:hidden"
                        style={{ backgroundColor: `${color}18`, color }}
                      >
                        {isTransfer ? (
                          <ArrowLeftRight className="h-4 w-4" />
                        ) : (
                          <DynamicIcon
                            name={category?.icon ?? (isIncome ? "TrendingUp" : "ShoppingBag")}
                            className="h-4 w-4"
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-medium">{detail}</p>
                          {tx.is_recurring ? (
                            <Repeat
                              className="h-3 w-3 shrink-0 text-muted-foreground"
                              aria-label="Recurrente"
                            />
                          ) : null}
                          {locked ? (
                            <Badge variant="purple" className="gap-1">
                              <Lock className="h-2.5 w-2.5" /> Trading
                            </Badge>
                          ) : tx.origin === "card_payment" ? (
                            <Badge variant="secondary">Pago tarjeta</Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground sm:hidden">
                          {tx.date.split("-").reverse().join("/")} ·{" "}
                          {TYPE_LABELS[tx.type]}
                          {card ? ` · ${card.name}` : account ? ` · ${account.name}` : ""}
                        </p>
                        <p className="hidden truncate text-[11px] text-muted-foreground sm:mt-0.5 sm:block">
                          {card
                            ? card.name
                            : account
                              ? account.name
                              : toAccount
                                ? toAccount.name
                                : "Sin cuenta"}
                          {tx.note && category ? ` · ${category.name}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="hidden sm:block">
                      <Badge variant={TYPE_BADGES[tx.type]}>{TYPE_LABELS[tx.type]}</Badge>
                    </div>

                    <div className="hidden min-w-0 sm:block">
                      {category ? (
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          <span className="truncate">{category.name}</span>
                        </span>
                      ) : isTransfer ? (
                        <span className="text-xs text-muted-foreground">Interna</span>
                      ) : (
                        <span className="text-xs text-muted-foreground/60">—</span>
                      )}
                    </div>

                    <div
                      className={cn(
                        "text-right text-sm font-semibold accounting",
                        isIncome
                          ? "text-emerald-500"
                          : isTransfer
                            ? "text-sky-400"
                            : "text-coral-500"
                      )}
                    >
                      {isTransfer
                        ? formatMoney(tx.amount)
                        : `${isIncome ? "+" : "−"}${formatMoney(tx.amount)}`}
                    </div>

                    <div className="flex items-center justify-end gap-0.5">
                      {canEdit ? (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setEditing(tx)}
                          aria-label="Editar movimiento"
                          title="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                      {!locked ? (
                        <ConfirmDialog
                          title="Eliminar movimiento"
                          description="El saldo de tus cuentas o tarjetas se recalculará automáticamente. Esta acción no se puede deshacer."
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-muted-foreground hover:text-coral-500"
                              aria-label="Eliminar movimiento"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          }
                          action={() => deleteTransaction(tx.id)}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3 text-xs text-muted-foreground">
              <span>
                {filtered.length} movimiento{filtered.length === 1 ? "" : "s"}
              </span>
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <ArrowDownLeft className="h-3 w-3 text-emerald-500" />
                  {formatMoney(totals.income)}
                </span>
                <span className="flex items-center gap-1.5">
                  <ArrowUpRight className="h-3 w-3 text-coral-500" />
                  {formatMoney(totals.expenses)}
                </span>
              </span>
            </div>
          </div>
        )}
      </Card>

      <TransactionDialog
        accounts={accounts}
        categories={categories}
        cards={cards}
        transaction={editing}
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      />
    </div>
  );
}
