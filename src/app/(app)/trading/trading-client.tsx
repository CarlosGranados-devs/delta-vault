"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarDays,
  Plus,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { MonthSelector } from "@/components/month-selector";
import { TradingPnlChart } from "@/components/charts/trading-pnl-chart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { computeTrading } from "@/lib/finance";
import type {
  Account,
  TradingOperation,
  TradingSettings,
  TradingTransfer,
} from "@/lib/types";
import {
  cn,
  formatDate,
  formatMoney,
  formatPercent,
  formatSignedMoney,
  monthLabel,
  daysInMonth,
  todayISO,
} from "@/lib/utils";
import {
  BankrollDialog,
  TradingOperationDialog,
  TradingTransferDialog,
  TransfersHistoryDialog,
} from "./trading-dialogs";
import { TradingDayPanel } from "./day-panel";

function cellAmount(value: number) {
  const abs = new Intl.NumberFormat("es-SV", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${abs}`;
}

function Metric({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "success" | "danger" | "warning";
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        <Icon
          className={cn(
            "h-4 w-4",
            tone === "success"
              ? "text-emerald-500"
              : tone === "danger"
                ? "text-coral-500"
                : tone === "warning"
                  ? "text-amber-400"
                  : "text-muted-foreground"
          )}
        />
      </div>
      <p
        className={cn(
          "mt-2 text-xl font-semibold accounting",
          tone === "success" && "text-emerald-500",
          tone === "danger" && "text-coral-500"
        )}
      >
        {value}
      </p>
      {sub ? <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p> : null}
    </Card>
  );
}

export function TradingClient({
  initialMonth,
  settings,
  operations,
  transfers,
  accounts,
}: {
  initialMonth: string;
  settings: TradingSettings | null;
  operations: TradingOperation[];
  transfers: TradingTransfer[];
  accounts: Account[];
}) {
  const [month, setMonth] = useState(initialMonth);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [operationOpen, setOperationOpen] = useState(false);
  const [editingOperation, setEditingOperation] = useState<TradingOperation | null>(null);
  const [operationDate, setOperationDate] = useState(todayISO());
  const [bankrollOpen, setBankrollOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    setMonth(initialMonth);
  }, [initialMonth]);

  useEffect(() => {
    setSelectedDay(null);
  }, [month]);

  const trading = useMemo(
    () => computeTrading(settings, operations, transfers, month),
    [settings, operations, transfers, month]
  );

  const [year, monthIndex] = month.split("-").map(Number);
  const firstWeekday = (new Date(year, monthIndex - 1, 1).getDay() + 6) % 7;
  const totalDays = daysInMonth(month);
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: totalDays }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const today = todayISO();
  const weekdayLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const selectedOperations = selectedDay
    ? trading.byDay.get(selectedDay)?.operations ?? []
    : [];

  function openNewOperation(date = todayISO()) {
    setEditingOperation(null);
    setOperationDate(date);
    setOperationOpen(true);
  }

  function handleEditOperation(operation: TradingOperation) {
    setSelectedDay(null);
    setEditingOperation(operation);
    setOperationDate(operation.date);
    setOperationOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Trading / Parlays"
        description="Banca aislada con calendario PnL diario estilo exchange."
        icon="Trading"
        actions={
          <Button onClick={() => openNewOperation()}>
            <Plus className="h-4 w-4" />
            Nueva operación
          </Button>
        }
      />

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-violet-500/20 bg-violet-500/[0.07] px-3.5 py-2.5 text-xs text-violet-200/90">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
        <p>
          <span className="font-semibold text-violet-200">Banca aislada:</span> los
          resultados de trading y parleys no afectan tus ingresos, gastos ni ahorro
          diario. Solo se mueven si usas una transferencia de banca.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Metric
          label="PnL del mes"
          value={formatSignedMoney(trading.monthPnl)}
          sub={`${trading.activeDays} día${trading.activeDays === 1 ? "" : "s"} activo${trading.activeDays === 1 ? "" : "s"}`}
          icon={trading.monthPnl >= 0 ? TrendingUp : TrendingDown}
          tone={trading.monthPnl > 0 ? "success" : trading.monthPnl < 0 ? "danger" : "default"}
        />
        <Metric
          label="Banca actual"
          value={formatMoney(trading.bankroll)}
          sub={`Inicial ${formatMoney(trading.initial)}`}
          icon={Wallet}
        />
        <Metric
          label="Win rate"
          value={formatPercent(trading.winRate, 0)}
          sub={`${trading.greenDays} de ${trading.activeDays} días en verde`}
          icon={Target}
          tone="success"
        />
        <Metric
          label="Mejor día"
          value={trading.bestDay ? formatSignedMoney(trading.bestDay.pnl) : "—"}
          sub={trading.bestDay ? formatDate(trading.bestDay.date) : "Sin actividad"}
          icon={Trophy}
          tone={trading.bestDay && trading.bestDay.pnl > 0 ? "success" : "default"}
        />
        <Metric
          label="Peor día"
          value={trading.worstDay ? formatSignedMoney(trading.worstDay.pnl) : "—"}
          sub={trading.worstDay ? formatDate(trading.worstDay.date) : "Sin actividad"}
          icon={TrendingDown}
          tone={trading.worstDay && trading.worstDay.pnl < 0 ? "danger" : "default"}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                Calendario PnL
              </CardTitle>
              <CardDescription className="capitalize">
                {monthLabel(month, { long: true })} · tocá un día para registrar o editar
              </CardDescription>
            </div>
            <MonthSelector month={month} basePath="/trading" />
          </CardHeader>
          <CardContent className="p-3 sm:p-5 sm:pt-0">
            <div className="mb-2 flex flex-wrap items-center justify-end gap-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ganancia
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-coral-500" />
                Pérdida
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
                Sin actividad
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {weekdayLabels.map((label) => (
                <div
                  key={label}
                  className="pb-1 text-center text-[9px] font-semibold uppercase tracking-wide text-muted-foreground/70 sm:text-[10px]"
                >
                  {label}
                </div>
              ))}

              {cells.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      key={`empty-${index}`}
                      className="min-h-[56px] rounded-lg border border-transparent sm:min-h-[82px]"
                    />
                  );
                }

                const dateStr = `${month}-${`${day}`.padStart(2, "0")}`;
                const data = trading.byDay.get(dateStr);
                const pnl = data?.pnl ?? 0;
                const isToday = dateStr === today;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDay(dateStr)}
                    title={`${dateStr} · ${pnl === 0 ? "0.00" : formatSignedMoney(pnl)}`}
                    className={cn(
                      "relative flex min-h-[56px] flex-col justify-between rounded-lg border p-1.5 text-left transition-colors sm:min-h-[82px] sm:p-2",
                      pnl > 0
                        ? "border-emerald-500/20 bg-emerald-500/[0.08] hover:bg-emerald-500/[0.14]"
                        : pnl < 0
                          ? "border-coral-500/20 bg-coral-500/[0.08] hover:bg-coral-500/[0.14]"
                          : "border-border/50 bg-card/30 hover:bg-accent/40",
                      isToday && "ring-1 ring-primary/50"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] font-medium sm:text-xs",
                        isToday ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      {day}
                    </span>
                    <span
                      className={cn(
                        "text-[9px] font-semibold leading-tight accounting sm:text-[11px]",
                        pnl > 0
                          ? "text-emerald-500"
                          : pnl < 0
                            ? "text-coral-500"
                            : "text-muted-foreground/60"
                      )}
                    >
                      {cellAmount(pnl)}
                    </span>
                    {data && data.operations.length > 1 ? (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-background/70 px-1 text-[8px] text-muted-foreground">
                        {data.operations.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between">
              <div>
                <CardTitle>Banca de trading</CardTitle>
                <CardDescription>Capital exclusivo de este módulo.</CardDescription>
              </div>
              <Badge variant="purple">
                <ShieldCheck className="h-3 w-3" /> Aislada
              </Badge>
            </CardHeader>
            <CardContent>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Banca actual
              </p>
              <p className="mt-1 text-3xl font-semibold accounting">
                {formatMoney(trading.bankroll)}
              </p>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Banca inicial</span>
                  <span className="font-medium accounting">{formatMoney(trading.initial)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">PnL histórico</span>
                  <span
                    className={cn(
                      "font-medium accounting",
                      trading.totalPnl >= 0 ? "text-emerald-500" : "text-coral-500"
                    )}
                  >
                    {formatSignedMoney(trading.totalPnl)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <ArrowUpFromLine className="h-3 w-3" /> Aportes
                  </span>
                  <span className="font-medium text-emerald-500 accounting">
                    {formatMoney(trading.deposits)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <ArrowDownToLine className="h-3 w-3" /> Retiros
                  </span>
                  <span className="font-medium text-amber-400 accounting">
                    {formatMoney(trading.withdrawals)}
                  </span>
                </div>
              </div>

              <Separator className="my-4" />

              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setBankrollOpen(true)}>
                  Ajustar banca
                </Button>
                <Button size="sm" onClick={() => setTransferOpen(true)}>
                  Transferir
                </Button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 w-full"
                onClick={() => setHistoryOpen(true)}
              >
                Ver transferencias ({transfers.length})
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Días del mes</CardTitle>
              <CardDescription>Consistencia de tus resultados.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.05]">
                <div
                  className="h-full bg-emerald-500"
                  style={{
                    width: `${
                      trading.activeDays > 0
                        ? (trading.greenDays / trading.activeDays) * 100
                        : 0
                    }%`,
                  }}
                />
                <div
                  className="h-full bg-coral-500"
                  style={{
                    width: `${
                      trading.activeDays > 0
                        ? (trading.redDays / trading.activeDays) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-lg font-semibold text-emerald-500 accounting">
                    {trading.greenDays}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Verdes</p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-coral-500 accounting">
                    {trading.redDays}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Rojos</p>
                </div>
                <div>
                  <p className="text-lg font-semibold accounting">
                    {trading.activeDays}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Activos</p>
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                Win rate del mes:{" "}
                <span className="font-semibold text-foreground">
                  {formatPercent(trading.winRate, 0)}
                </span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>PnL acumulado del mes</CardTitle>
          <CardDescription className="capitalize">
            {monthLabel(month, { long: true })} · resultados diarios acumulados
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TradingPnlChart
            data={trading.dailySeries.map((point) => ({
              day: point.day,
              cumulative: point.cumulative,
            }))}
          />
        </CardContent>
      </Card>

      {selectedDay ? (
        <TradingDayPanel
          date={selectedDay}
          operations={selectedOperations}
          onClose={() => setSelectedDay(null)}
          onEdit={handleEditOperation}
        />
      ) : null}

      <TradingOperationDialog
        open={operationOpen}
        onOpenChange={setOperationOpen}
        operation={editingOperation}
        defaultDate={operationDate}
      />
      <BankrollDialog
        open={bankrollOpen}
        onOpenChange={setBankrollOpen}
        initial={trading.initial}
      />
      <TradingTransferDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        accounts={accounts}
        bankroll={trading.bankroll}
      />
      <TransfersHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        transfers={transfers}
        accounts={accounts}
      />
    </div>
  );
}
