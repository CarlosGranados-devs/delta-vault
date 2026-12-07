import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CreditCard as CreditCardIcon,
  Landmark,
  Plus,
  Repeat,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  computeAccountBalances,
  computeCardBalances,
  expensesByCategory,
  liquidityTotals,
  monthFlow,
  monthlyFlowSeries,
  monthlyRecurringTotal,
  recentTransactions,
  upcomingCardEvents,
} from "@/lib/finance";
import type {
  Account,
  Category,
  CreditCard,
  Profile,
  Transaction,
} from "@/lib/types";
import {
  addMonthsToKey,
  formatMoney,
  formatPercent,
  formatSignedMoney,
  monthKey,
  monthLabel,
  cn,
} from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/empty-state";
import { DynamicIcon } from "@/components/dynamic-icon";
import { MonthSelector } from "@/components/month-selector";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { DonutChart } from "@/components/charts/donut-chart";

export const metadata: Metadata = { title: "Resumen" };
export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const rawMonth = typeof params.month === "string" ? params.month : "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : monthKey();

  const supabase = await createClient();
  const [accountsResult, categoriesResult, cardsResult, transactionsResult, profileResult] =
    await Promise.all([
      supabase.from("accounts").select("*").eq("user_id", user.id),
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase
        .from("credit_cards")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_archived", false),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    ]);

  const accounts = ((accountsResult.data ?? []) as Account[]).filter(
    (account) => !account.is_archived
  );
  const categories = (categoriesResult.data ?? []) as Category[];
  const cards = (cardsResult.data ?? []) as CreditCard[];
  const transactions = (transactionsResult.data ?? []) as Transaction[];
  const profile = profileResult.data as Profile | null;

  const firstName = (profile?.full_name ?? user.email ?? "Usuario")
    .split(" ")[0]
    .split("@")[0];

  if (accounts.length === 0) {
    return (
      <div>
        <PageHeader
          title={`Hola, ${firstName}`}
          description="Tu centro de finanzas personales, trading e inversiones."
          icon="Sparkles"
        />
        <Card className="mt-6 overflow-hidden">
          <div className="relative p-6 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative max-w-2xl">
              <Badge className="mb-4" variant="success">
                <Sparkles className="h-3 w-3" /> Primeros pasos
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight">
                Crea tu primera cuenta para empezar
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Separa tu dinero en <span className="text-foreground">físico</span>{" "}
                (cartera, efectivo en casa) y <span className="text-foreground">digital</span>{" "}
                (bancos, billeteras). Desde ahí podrás registrar gastos, ingresos,
                compras con tarjeta y transferencias internas.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    icon: Wallet,
                    title: "1. Crea cuentas",
                    text: "Efectivo y bancos, cada uno con su saldo.",
                  },
                  {
                    icon: ArrowLeftRight,
                    title: "2. Registra movimientos",
                    text: "Ingresos, gastos y compras con tarjeta.",
                  },
                  {
                    icon: ShoppingBag,
                    title: "3. Revisa tu mes",
                    text: "Gráficas, presupuestos y ahorro neto.",
                  },
                ].map((step) => (
                  <div
                    key={step.title}
                    className="rounded-xl border border-border/70 bg-secondary/20 p-4"
                  >
                    <step.icon className="h-5 w-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold">{step.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{step.text}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link href="/cuentas">
                    <Plus className="h-4 w-4" />
                    Crear mi primera cuenta
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/presupuestos">Configurar presupuestos</Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const balances = computeAccountBalances(accounts, transactions);
  const totals = liquidityTotals(balances);
  const cardBalances = computeCardBalances(cards, transactions);
  const cardDebt = cardBalances.reduce(
    (sum, card) => sum + Math.max(card.used_amount, 0),
    0
  );
  const availableCredit = cardBalances.reduce(
    (sum, card) => sum + Math.max(card.available_credit, 0),
    0
  );

  const flow = monthFlow(transactions, month);
  const previousFlow = monthFlow(transactions, addMonthsToKey(month, -1));
  const previousSavingsDiff = flow.savings - previousFlow.savings;
  const series = monthlyFlowSeries(transactions, 6);
  const categoryData = expensesByCategory(transactions, month, categories).map(
    (item) => ({ ...item, value: item.total })
  );
  const events = upcomingCardEvents(cardBalances, 7);
  const recent = recentTransactions(transactions, 6);
  const recurring = monthlyRecurringTotal(transactions, month);

  const accountMap = new Map(accounts.map((account) => [account.id, account]));
  const categoryMap = new Map(categories.map((category) => [category.id, category]));

  const cashPercent = totals.total !== 0 ? (totals.cash / totals.total) * 100 : 0;
  const digitalPercent = totals.total !== 0 ? (totals.digital / totals.total) * 100 : 0;

  return (
    <div>
      <PageHeader
        title={`Hola, ${firstName}`}
        description=" Una vista rápida de tus finanzas diarias. Trading e inversiones se mantienen aparte."
        icon="Sparkles"
        actions={
          <Button asChild variant="outline">
            <Link href="/movimientos">
              <ArrowLeftRight className="h-4 w-4" />
              Ver movimientos
            </Link>
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        {/* Balance total */}
        <Card className="relative overflow-hidden border-emerald-500/15 lg:col-span-7">
          <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />
          <CardContent className="relative p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Balance total disponible
                </p>
                <p className="mt-2 text-3xl font-semibold tracking-tight accounting sm:text-4xl">
                  {formatMoney(totals.total)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Efectivo + cuentas digitales · finanzas diarias
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
                <Wallet className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Wallet className="h-3.5 w-3.5 text-amber-400" />
                    Dinero físico
                  </span>
                  <span className="text-[10px] text-muted-foreground/70">
                    {formatPercent(Number.isFinite(cashPercent) ? cashPercent : 0, 0)}
                  </span>
                </div>
                <p className="mt-2 text-lg font-semibold accounting">
                  {formatMoney(totals.cash)}
                </p>
                <Progress
                  value={Number.isFinite(cashPercent) ? cashPercent : 0}
                  color="#F59E0B"
                  className="mt-2 h-1.5"
                />
              </div>

              <div className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Landmark className="h-3.5 w-3.5 text-sky-400" />
                    Dinero digital
                  </span>
                  <span className="text-[10px] text-muted-foreground/70">
                    {formatPercent(Number.isFinite(digitalPercent) ? digitalPercent : 0, 0)}
                  </span>
                </div>
                <p className="mt-2 text-lg font-semibold accounting">
                  {formatMoney(totals.digital)}
                </p>
                <Progress
                  value={Number.isFinite(digitalPercent) ? digitalPercent : 0}
                  color="#38BDF8"
                  className="mt-2 h-1.5"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CreditCardIcon className="h-3.5 w-3.5 text-violet-400" />
                Deuda de tarjetas
              </span>
              <span className="flex items-center gap-3">
                <span className="font-semibold text-coral-500 accounting">
                  {formatMoney(cardDebt)}
                </span>
                <span className="text-muted-foreground/60">·</span>
                <span className="text-muted-foreground">
                  {formatMoney(availableCredit)} disponible
                </span>
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Balance del mes */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Balance del mes</CardTitle>
              <CardDescription className="capitalize">
                {monthLabel(month, { long: true })}
              </CardDescription>
            </div>
            <MonthSelector month={month} basePath="/dashboard" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
                    <ArrowDownLeft className="h-4 w-4" />
                  </span>
                  Ingresos
                </span>
                <span className="text-sm font-semibold text-emerald-500 accounting">
                  +{formatMoney(flow.income)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-coral-500/10 text-coral-500">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                  Gastos y compras
                </span>
                <span className="text-sm font-semibold text-coral-500 accounting">
                  −{formatMoney(flow.expenses)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                    <Repeat className="h-4 w-4" />
                  </span>
                  Recurrentes
                </span>
                <span className="text-sm font-medium text-muted-foreground accounting">
                  {formatMoney(recurring)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Ahorro neto
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-2xl font-semibold accounting",
                      flow.savings >= 0 ? "text-emerald-500" : "text-coral-500"
                    )}
                  >
                    {formatSignedMoney(flow.savings)}
                  </p>
                </div>
                <Badge variant={previousSavingsDiff >= 0 ? "success" : "danger"}>
                  {previousSavingsDiff >= 0 ? "↑" : "↓"}{" "}
                  {formatMoney(Math.abs(previousSavingsDiff))} vs mes anterior
                </Badge>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Tasa de ahorro</span>
                <span>{formatPercent(Number.isFinite(flow.savingsRate) ? flow.savingsRate : 0)}</span>
              </div>
              <Progress
                value={Math.max(0, Math.min(flow.savingsRate, 100))}
                color={flow.savingsRate >= 0 ? "#00C087" : "#F6465D"}
                className="mt-1.5 h-1.5"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Ingresos vs. Gastos</CardTitle>
              <CardDescription>Últimos 6 meses</CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Ingresos
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-coral-500" /> Gastos
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <IncomeExpenseChart data={series} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Gastos por categoría</CardTitle>
            <CardDescription className="capitalize">
              {monthLabel(month, { long: true })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={categoryData}
              centerLabel="Gastos"
              centerValue={formatMoney(flow.expenses)}
            />
          </CardContent>
        </Card>
      </div>

      {/* Alertas y recientes */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Próximos vencimientos</CardTitle>
              <CardDescription>Tarjetas · próximos 7 días</CardDescription>
            </div>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/20 p-4">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <div>
                  <p className="text-sm font-medium">Todo al día</p>
                  <p className="text-xs text-muted-foreground">
                    Sin cortes ni pagos en los próximos 7 días.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {events.slice(0, 5).map((event) => (
                  <div
                    key={`${event.card.id}-${event.type}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/20 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${event.card.color}1A`,
                          color: event.card.color,
                        }}
                      >
                        <CreditCardIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">
                          {event.card.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {event.type === "cutoff" ? "Fecha de corte" : "Pago límite"} ·{" "}
                          {event.date.toLocaleDateString("es-SV", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        event.daysLeft === 0
                          ? "danger"
                          : event.daysLeft <= 2
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {event.daysLeft === 0 ? "Hoy" : `${event.daysLeft} d`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-xs">
              <span className="text-muted-foreground">Deuda total de tarjetas</span>
              <span className="font-semibold text-coral-500 accounting">
                {formatMoney(cardDebt)}
              </span>
            </div>
            <Button asChild variant="ghost" size="sm" className="mt-2 w-full">
              <Link href="/cuentas">
                Gestionar tarjetas <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Movimientos recientes</CardTitle>
              <CardDescription>Últimos registros de tus cuentas</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/movimientos">
                Ver todos <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState
                icon="Receipt"
                title="Aún no hay movimientos"
                description="Registra tu primer gasto o ingreso con el botón +."
                className="py-8"
              />
            ) : (
              <div className="space-y-1">
                {recent.map((tx) => {
                  const category = tx.category_id
                    ? categoryMap.get(tx.category_id)
                    : null;
                  const isIncome = tx.type === "income";
                  const isTransfer = tx.type === "transfer";
                  const color = category?.color ?? (isIncome ? "#00C087" : "#F6465D");
                  const label =
                    category?.name ??
                    (isTransfer
                      ? "Transferencia"
                      : tx.type === "purchase"
                        ? "Compra"
                        : tx.type === "expense"
                          ? "Gasto"
                          : "Ingreso");

                  let detail = tx.note ?? "";
                  if (!detail) {
                    if (isTransfer) {
                      const from = tx.account_id
                        ? accountMap.get(tx.account_id)?.name
                        : null;
                      const to = tx.to_account_id
                        ? accountMap.get(tx.to_account_id)?.name
                        : null;
                      detail = from && to ? `${from} → ${to}` : from ? `Salida de ${from}` : to ? `Entrada a ${to}` : "Transferencia";
                    } else {
                      detail = tx.credit_card_id ? "Tarjeta de crédito" : "Cuenta";
                    }
                  }

                  return (
                    <div
                      key={tx.id}
                      className="flex items-center gap-3 rounded-xl px-1 py-2 transition-colors hover:bg-accent/40"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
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
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{label}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {tx.date.split("-").reverse().join("/")} · {detail}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 text-sm font-semibold accounting",
                          isIncome
                            ? "text-emerald-500"
                            : isTransfer
                              ? "text-muted-foreground"
                              : "text-coral-500"
                        )}
                      >
                        {isTransfer
                          ? formatMoney(tx.amount)
                          : `${isIncome ? "+" : "−"}${formatMoney(tx.amount)}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
