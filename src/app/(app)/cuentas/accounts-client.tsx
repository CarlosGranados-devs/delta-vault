"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CalendarClock,
  CreditCard as CreditCardIcon,
  Landmark,
  Pencil,
  Plus,
  Scale,
  Trash2,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { DynamicIcon } from "@/components/dynamic-icon";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  computeAccountBalances,
  computeCardBalances,
  computeLoans,
  liquidityTotals,
  loanTotals,
} from "@/lib/finance";
import { deleteAccount, deleteCard, deleteLoan } from "@/lib/actions";
import type {
  Account,
  CardWithBalance,
  CreditCard,
  Loan,
  LoanPayment,
  LoanWithProgress,
  Transaction,
} from "@/lib/types";
import {
  cn,
  formatMoney,
  formatPercent,
  nextOccurrence,
} from "@/lib/utils";
import {
  AccountDialog,
  CardDialog,
  LoanDialog,
  LoanPaymentDialog,
  PayCardDialog,
  TransferDialog,
} from "./dialogs";

function dueLabel(date: string | null) {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  const days = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (days < 0) return { text: `Vencido hace ${Math.abs(days)} d`, tone: "danger" as const };
  if (days === 0) return { text: "Vence hoy", tone: "danger" as const };
  if (days <= 7) return { text: `Vence en ${days} d`, tone: "warning" as const };
  return { text: `Vence en ${days} d`, tone: "secondary" as const };
}

function countdownBadge(days: number) {
  return (
    <Badge variant={days === 0 ? "danger" : days <= 2 ? "warning" : "secondary"}>
      {days === 0 ? "Hoy" : `${days} d`}
    </Badge>
  );
}

export function AccountsClient({
  accounts,
  cards,
  transactions,
  loans,
  payments,
}: {
  accounts: Account[];
  cards: CreditCard[];
  transactions: Transaction[];
  loans: Loan[];
  payments: LoanPayment[];
}) {
  const [tab, setTab] = useState("accounts");

  const [accountOpen, setAccountOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [accountKind, setAccountKind] = useState<"cash" | "bank">("bank");

  const [transferOpen, setTransferOpen] = useState(false);

  const [cardOpen, setCardOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CardWithBalance | null>(null);
  const [payCardTarget, setPayCardTarget] = useState<CardWithBalance | null>(null);

  const [loanOpen, setLoanOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanWithProgress | null>(null);
  const [loanDirection, setLoanDirection] = useState<"lent" | "borrowed">("lent");
  const [paymentLoan, setPaymentLoan] = useState<LoanWithProgress | null>(null);

  const balances = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions]
  );
  const totals = useMemo(() => liquidityTotals(balances), [balances]);
  const cardBalances = useMemo(
    () => computeCardBalances(cards, transactions),
    [cards, transactions]
  );
  const cardDebt = cardBalances.reduce((sum, card) => sum + Math.max(card.used_amount, 0), 0);
  const availableCredit = cardBalances.reduce(
    (sum, card) => sum + Math.max(card.available_credit, 0),
    0
  );
  const loansWithProgress = useMemo(
    () => computeLoans(loans, payments),
    [loans, payments]
  );
  const totalsLoans = useMemo(
    () => loanTotals(loansWithProgress),
    [loansWithProgress]
  );

  const cashAccounts = balances.filter((account) => account.kind === "cash");
  const bankAccounts = balances.filter((account) => account.kind === "bank");

  function openNewAccount(kind: "cash" | "bank") {
    setEditingAccount(null);
    setAccountKind(kind);
    setAccountOpen(true);
  }

  function openEditAccount(account: Account) {
    setEditingAccount(account);
    setAccountKind(account.kind);
    setAccountOpen(true);
  }

  function openNewCard() {
    setEditingCard(null);
    setCardOpen(true);
  }

  function openEditCard(card: CardWithBalance) {
    setEditingCard(card);
    setCardOpen(true);
  }

  function openNewLoan(direction: "lent" | "borrowed") {
    setEditingLoan(null);
    setLoanDirection(direction);
    setLoanOpen(true);
  }

  function openEditLoan(loan: LoanWithProgress) {
    setEditingLoan(loan);
    setLoanDirection(loan.direction);
    setLoanOpen(true);
  }

  const addAction = (
    <div className="flex flex-wrap items-center gap-2">
      {tab === "accounts" ? (
        <Button variant="outline" onClick={() => setTransferOpen(true)}>
          <ArrowLeftRight className="h-4 w-4" />
          Transferir
        </Button>
      ) : null}
      {tab === "accounts" ? (
        <Button onClick={() => openNewAccount("bank")}>
          <Plus className="h-4 w-4" />
          Nueva cuenta
        </Button>
      ) : tab === "cards" ? (
        <Button onClick={openNewCard}>
          <Plus className="h-4 w-4" />
          Nueva tarjeta
        </Button>
      ) : (
        <Button
          onClick={() => openNewLoan("lent")}
        >
          <Plus className="h-4 w-4" />
          Nuevo préstamo
        </Button>
      )}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Cuentas, tarjetas y préstamos"
        description="Tu liquidez diaria, el crédito y las deudas, separados de trading e inversiones."
        icon="CreditCard"
        actions={addAction}
      />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Liquidez total
            </p>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">{formatMoney(totals.total)}</p>
          <p className="text-[11px] text-muted-foreground">Efectivo + digital</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Dinero físico
            </p>
            <Wallet className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">{formatMoney(totals.cash)}</p>
          <p className="text-[11px] text-muted-foreground">
            {cashAccounts.length} cuenta{cashAccounts.length === 1 ? "" : "s"}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Dinero digital
            </p>
            <Landmark className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">{formatMoney(totals.digital)}</p>
          <p className="text-[11px] text-muted-foreground">
            {bankAccounts.length} cuenta{bankAccounts.length === 1 ? "" : "s"}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Deuda tarjetas
            </p>
            <CreditCardIcon className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 text-xl font-semibold text-coral-500 accounting">
            {formatMoney(cardDebt)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {formatMoney(availableCredit)} disponible
          </p>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="accounts">
            <Wallet className="h-4 w-4" /> Cuentas
            <span className="rounded-md bg-background/60 px-1.5 text-[10px] text-muted-foreground">
              {accounts.filter((account) => !account.is_archived).length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="cards">
            <CreditCardIcon className="h-4 w-4" /> Tarjetas
            <span className="rounded-md bg-background/60 px-1.5 text-[10px] text-muted-foreground">
              {cardBalances.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="loans">
            <Scale className="h-4 w-4" /> Préstamos
            <span className="rounded-md bg-background/60 px-1.5 text-[10px] text-muted-foreground">
              {loansWithProgress.length}
            </span>
          </TabsTrigger>
        </TabsList>

        {/* -------------------------------- Cuentas -------------------------------- */}
        <TabsContent value="accounts" className="space-y-6">
          {[
            {
              kind: "cash" as const,
              title: "Dinero físico",
              description: "Efectivo en cartera o en casa.",
              icon: Wallet,
              color: "#F59E0B",
              items: cashAccounts,
              total: cashAccounts.reduce((sum, account) => sum + account.balance, 0),
            },
            {
              kind: "bank" as const,
              title: "Dinero digital",
              description: "Bancos, billeteras y cuentas de ahorro.",
              icon: Landmark,
              color: "#38BDF8",
              items: bankAccounts,
              total: bankAccounts.reduce((sum, account) => sum + account.balance, 0),
            },
          ].map((group) => (
            <section key={group.kind}>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${group.color}18`, color: group.color }}
                  >
                    <group.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">{group.title}</h2>
                    <p className="text-[11px] text-muted-foreground">
                      {group.description}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Subtotal</p>
                  <p className="text-sm font-semibold accounting">
                    {formatMoney(group.total)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {group.items.map((account) => (
                  <Card key={account.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${account.color}18`,
                            color: account.color,
                          }}
                        >
                          <DynamicIcon name={account.icon} className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{account.name}</p>
                          <Badge
                            variant={account.kind === "cash" ? "warning" : "secondary"}
                            className="mt-1"
                          >
                            {account.kind === "cash" ? "Físico" : "Digital"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEditAccount(account)}
                          aria-label="Editar cuenta"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <ConfirmDialog
                          title="Eliminar cuenta"
                          description="Los movimientos históricos se conservarán, pero quedarán sin cuenta asociada y el saldo de esta cuenta desaparecerá."
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-muted-foreground hover:text-coral-500"
                              aria-label="Eliminar cuenta"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          }
                          action={() => deleteAccount(account.id)}
                        />
                      </div>
                    </div>

                    <p
                      className={cn(
                        "mt-4 text-2xl font-semibold accounting",
                        account.balance < 0 && "text-coral-500"
                      )}
                    >
                      {formatMoney(account.balance)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Saldo inicial {formatMoney(account.initial_balance)}
                    </p>
                  </Card>
                ))}

                <button
                  type="button"
                  onClick={() => openNewAccount(group.kind)}
                  className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/20 p-4 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-secondary">
                    <Plus className="h-4 w-4" />
                  </span>
                  Agregar {group.kind === "cash" ? "cuenta física" : "cuenta digital"}
                </button>
              </div>
            </section>
          ))}
        </TabsContent>

        {/* -------------------------------- Tarjetas -------------------------------- */}
        <TabsContent value="cards">
          {cardBalances.length === 0 ? (
            <EmptyState
              icon="CreditCard"
              title="Aún no tienes tarjetas"
              description="Registra tu tarjeta para controlar límite, saldo consumido, corte y pago."
              action={
                <Button onClick={openNewCard}>
                  <Plus className="h-4 w-4" /> Nueva tarjeta
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {cardBalances.map((card) => {
                const cutoff = nextOccurrence(card.cutoff_day);
                const payment = nextOccurrence(card.payment_day);
                const utilization =
                  card.credit_limit > 0 ? (card.used_amount / card.credit_limit) * 100 : 0;
                const overLimit = card.used_amount > card.credit_limit;

                return (
                  <Card
                    key={card.id}
                    className="relative overflow-hidden border-border/80"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${card.color}20, rgba(10,14,19,0.4) 55%)`,
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: `${card.color}22`,
                              color: card.color,
                            }}
                          >
                            <CreditCardIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{card.name}</p>
                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                              Tarjeta de crédito
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditCard(card)}
                            aria-label="Editar tarjeta"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <ConfirmDialog
                            title="Eliminar tarjeta"
                            description="Las compras históricas se conservarán sin tarjeta asociada. Si tienes deuda, el saldo consumido dejará de mostrarse."
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground hover:text-coral-500"
                                aria-label="Eliminar tarjeta"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            }
                            action={() => deleteCard(card.id)}
                          />
                        </div>
                      </div>

                      <div className="mt-5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          Saldo consumido
                        </p>
                        <div className="flex items-end justify-between gap-2">
                          <p
                            className={cn(
                              "text-2xl font-semibold accounting",
                              overLimit && "text-coral-500"
                            )}
                          >
                            {formatMoney(card.used_amount)}
                          </p>
                          <p className="pb-1 text-[11px] text-muted-foreground">
                            de {formatMoney(card.credit_limit)}
                          </p>
                        </div>
                        <Progress
                          value={Math.min(Math.max(utilization, 0), 100)}
                          color={
                            utilization >= 90
                              ? "#F6465D"
                              : utilization >= 70
                                ? "#F59E0B"
                                : card.color
                          }
                          className="mt-2 h-1.5"
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-border/60 bg-background/30 p-2">
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                            Disponible
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 text-xs font-semibold accounting",
                              card.available_credit < 0
                                ? "text-coral-500"
                                : "text-emerald-500"
                            )}
                          >
                            {formatMoney(card.available_credit)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border/60 bg-background/30 p-2">
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                            Utilización
                          </p>
                          <p className="mt-0.5 text-xs font-semibold accounting">
                            {formatPercent(utilization)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <CalendarClock className="h-3 w-3" />
                            Corte día {card.cutoff_day}
                          </span>
                          {countdownBadge(cutoff.days)}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <CalendarClock className="h-3 w-3" />
                            Pago día {card.payment_day}
                          </span>
                          {countdownBadge(payment.days)}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4 w-full"
                        onClick={() => setPayCardTarget(card)}
                        disabled={card.used_amount <= 0}
                      >
                        Pagar tarjeta
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* -------------------------------- Préstamos -------------------------------- */}
        <TabsContent value="loans" className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Me deben
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-emerald-500 accounting">
                {formatMoney(totalsLoans.lent)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Saldo pendiente de préstamos que diste.
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Yo debo
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-coral-500 accounting">
                {formatMoney(totalsLoans.borrowed)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Saldo pendiente de préstamos que recibiste.
              </p>
            </Card>
          </div>

          {loansWithProgress.length === 0 ? (
            <EmptyState
              icon="Scale"
              title="Sin préstamos registrados"
              description="Controla lo que te deben y lo que debes, con abonos y fecha límite."
              action={
                <Button onClick={() => openNewLoan("lent")}>
                  <Plus className="h-4 w-4" /> Nuevo préstamo
                </Button>
              }
            />
          ) : (
            [
              {
                direction: "lent" as const,
                title: "Me deben",
                color: "#00C087",
                items: loansWithProgress.filter((loan) => loan.direction === "lent"),
              },
              {
                direction: "borrowed" as const,
                title: "Yo debo",
                color: "#F6465D",
                items: loansWithProgress.filter((loan) => loan.direction === "borrowed"),
              },
            ].map((group) => (
              <section key={group.direction}>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">{group.title}</h2>
                    <p className="text-[11px] text-muted-foreground">
                      {group.items.length} préstamo{group.items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openNewLoan(group.direction)}
                  >
                    <Plus className="h-3.5 w-3.5" /> Agregar
                  </Button>
                </div>

                {group.items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border/70 bg-card/20 px-4 py-6 text-center text-xs text-muted-foreground">
                    Sin registros en esta categoría.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {group.items.map((loan) => {
                      const due = dueLabel(loan.due_date);
                      return (
                        <Card key={loan.id} className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{loan.name}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge
                                  variant={loan.direction === "lent" ? "success" : "danger"}
                                >
                                  {loan.direction === "lent" ? "Me deben" : "Yo debo"}
                                </Badge>
                                {due ? (
                                  <Badge variant={due.tone}>{due.text}</Badge>
                                ) : null}
                              </div>
                              {loan.note ? (
                                <p className="mt-1.5 line-clamp-1 text-[11px] text-muted-foreground">
                                  {loan.note}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-0.5">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => openEditLoan(loan)}
                                aria-label="Editar préstamo"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <ConfirmDialog
                                title="Eliminar préstamo"
                                description="Se eliminarán también todos los abonos registrados de este préstamo. Esta acción no se puede deshacer."
                                trigger={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="text-muted-foreground hover:text-coral-500"
                                    aria-label="Eliminar préstamo"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                }
                                action={() => deleteLoan(loan.id)}
                              />
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                            <div>
                              <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                                Total
                              </p>
                              <p className="mt-0.5 text-xs font-semibold accounting">
                                {formatMoney(loan.principal)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                                Abonado
                              </p>
                              <p className="mt-0.5 text-xs font-semibold text-emerald-500 accounting">
                                {formatMoney(loan.paid)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                                Pendiente
                              </p>
                              <p className="mt-0.5 text-xs font-semibold text-coral-500 accounting">
                                {formatMoney(loan.pending)}
                              </p>
                            </div>
                          </div>

                          <Progress
                            value={loan.progress}
                            color={group.color}
                            className="mt-3 h-1.5"
                          />
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[10px] text-muted-foreground">
                              {formatPercent(loan.progress)} abonado
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setPaymentLoan(loan)}
                              disabled={loan.pending <= 0}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Abonar
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            ))
          )}
        </TabsContent>
      </Tabs>

      <AccountDialog
        open={accountOpen}
        onOpenChange={setAccountOpen}
        account={editingAccount}
        defaultKind={accountKind}
      />
      <TransferDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        accounts={accounts}
      />
      <CardDialog
        open={cardOpen}
        onOpenChange={setCardOpen}
        card={editingCard}
      />
      <PayCardDialog
        card={payCardTarget}
        accounts={accounts}
        onClose={() => setPayCardTarget(null)}
      />
      <LoanDialog
        open={loanOpen}
        onOpenChange={setLoanOpen}
        loan={editingLoan}
        defaultDirection={loanDirection}
      />
      <LoanPaymentDialog
        loan={paymentLoan}
        onClose={() => setPaymentLoan(null)}
      />
    </div>
  );
}
