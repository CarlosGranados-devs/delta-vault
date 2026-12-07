"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Coins,
  Pencil,
  PiggyBank,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DonutChart } from "@/components/charts/donut-chart";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAction } from "@/hooks/use-action";
import { computePortfolio } from "@/lib/finance";
import {
  deleteAsset,
  deleteInvestmentTransaction,
  refreshInvestmentPrices,
} from "@/lib/actions";
import type {
  AssetPosition,
  InvestmentAsset,
  InvestmentTransaction,
} from "@/lib/types";
import {
  cn,
  formatMoney,
  formatNumber,
  formatPercent,
  formatPrice,
  formatSignedMoney,
} from "@/lib/utils";
import { AssetDialog, InvestmentTxDialog } from "./investment-dialogs";

const TYPE_LABEL: Record<string, string> = {
  etf: "ETF",
  stock: "Acción",
  crypto: "Cripto",
};

const TX_META: Record<
  InvestmentTransaction["type"],
  { label: string; variant: "success" | "danger" | "secondary" }
> = {
  buy: { label: "Compra", variant: "success" },
  sell: { label: "Venta", variant: "danger" },
  dividend: { label: "DRIP", variant: "secondary" },
};

export function InvestmentsClient({
  assets,
  transactions,
}: {
  assets: InvestmentAsset[];
  transactions: InvestmentTransaction[];
}) {
  const [assetOpen, setAssetOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AssetPosition | null>(null);
  const [txOpen, setTxOpen] = useState(false);
  const [txAssetId, setTxAssetId] = useState<string | undefined>(undefined);
  const refresh = useAction();

  const portfolio = useMemo(
    () => computePortfolio(assets, transactions),
    [assets, transactions]
  );

  const assetMap = useMemo(
    () => new Map(assets.map((asset) => [asset.id, asset])),
    [assets]
  );

  const history = useMemo(
    () =>
      [...transactions].sort((a, b) => {
        if (a.date === b.date) {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        return a.date < b.date ? 1 : -1;
      }),
    [transactions]
  );

  const donutData = portfolio.positions
    .filter((position) => position.shares > 0 || position.cost_basis > 0)
    .map((position) => ({
      name: position.ticker,
      value: position.market_value > 0 ? position.market_value : position.cost_basis,
      color: position.color,
    }));

  function openNewAsset() {
    setEditingAsset(null);
    setAssetOpen(true);
  }

  function openEditAsset(position: AssetPosition) {
    setEditingAsset(position);
    setAssetOpen(true);
  }

  function openNewOperation(assetId?: string) {
    setTxAssetId(assetId);
    setTxOpen(true);
  }

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        onClick={() => refresh.run(refreshInvestmentPrices)}
        disabled={refresh.pending || assets.length === 0}
      >
        <RefreshCw className={cn("h-4 w-4", refresh.pending && "animate-spin")} />
        Actualizar precios
      </Button>
      <Button
        variant="outline"
        onClick={() => openNewOperation()}
        disabled={assets.length === 0}
      >
        <ArrowLeftRight className="h-4 w-4" />
        Operar
      </Button>
      <Button onClick={openNewAsset}>
        <Plus className="h-4 w-4" />
        Nuevo activo
      </Button>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Inversiones"
        description="Portafolio de largo plazo, aislado de tus finanzas diarias y del trading."
        icon="LineChart"
        actions={actions}
      />

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.05] px-3.5 py-2.5 text-xs text-emerald-100/80">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <p>
          <span className="font-semibold text-emerald-300">Capital aislado:</span> las
          compras, ventas y dividendos de este portafolio no se mezclan con tus
          cuentas ni con la banca de trading.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Valor actual
            </p>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">
            {formatMoney(portfolio.totalValue)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {portfolio.positions.length} activo
            {portfolio.positions.length === 1 ? "" : "s"}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Capital invertido
            </p>
            <PiggyBank className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">
            {formatMoney(portfolio.totalCost)}
          </p>
          <p className="text-[11px] text-muted-foreground">Costo de las posiciones</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              P&L no realizado
            </p>
            <Coins
              className={cn(
                "h-4 w-4",
                portfolio.totalUnrealized >= 0 ? "text-emerald-500" : "text-coral-500"
              )}
            />
          </div>
          <p
            className={cn(
              "mt-2 text-xl font-semibold accounting",
              portfolio.totalUnrealized >= 0 ? "text-emerald-500" : "text-coral-500"
            )}
          >
            {formatSignedMoney(portfolio.totalUnrealized)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {formatPercent(portfolio.totalPnlPct)} · Realizado{" "}
            {formatSignedMoney(portfolio.totalRealized)}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Dividendos DRIP
            </p>
            <Coins className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">
            {formatMoney(portfolio.totalDividends)}
          </p>
          <p className="text-[11px] text-muted-foreground">Reinvertidos</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Posiciones</CardTitle>
              <CardDescription>
                Participaciones, costo promedio y rendimiento por activo.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {portfolio.positions.length === 0 ? (
              <EmptyState
                icon="LineChart"
                title="Tu portafolio está vacío"
                description="Agrega tu primer activo (VOO, QQQM, AVUV, BTC...) y registra tu compra inicial."
                action={
                  <Button onClick={openNewAsset}>
                    <Plus className="h-4 w-4" /> Agregar activo
                  </Button>
                }
                className="py-10"
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {portfolio.positions.map((position) => {
                  const pendingPrice = position.current_price <= 0;
                  return (
                    <div
                      key={position.id}
                      className="rounded-xl border border-border/70 bg-secondary/15 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-bold"
                            style={{
                              backgroundColor: `${position.color}1A`,
                              color: position.color,
                            }}
                          >
                            {position.ticker.slice(0, 4)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {position.ticker}
                            </p>
                            <p className="truncate text-[10px] text-muted-foreground">
                              {position.name}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold accounting">
                            {formatMoney(position.market_value)}
                          </p>
                          <p
                            className={cn(
                              "text-[10px] accounting",
                              position.unrealized >= 0
                                ? "text-emerald-500"
                                : "text-coral-500"
                            )}
                          >
                            {formatSignedMoney(position.unrealized)} (
                            {formatPercent(position.unrealized_pct)})
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">{TYPE_LABEL[position.asset_type]}</Badge>
                        {pendingPrice ? (
                          <Badge variant="warning">Precio pendiente</Badge>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">
                            {formatPrice(position.current_price)} / unidad
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div>
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                            Part.
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium accounting">
                            {formatNumber(position.shares, 6)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                            Precio prom.
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium accounting">
                            {formatPrice(position.avg_cost)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                            Invertido
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium accounting">
                            {formatMoney(position.cost_basis)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <Progress
                          value={position.weight}
                          color={position.color}
                          className="h-1"
                        />
                        <span className="w-10 shrink-0 text-right text-[9px] text-muted-foreground">
                          {formatPercent(position.weight, 0)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openNewOperation(position.id)}
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                          Operar
                        </Button>
                        <div className="flex items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditAsset(position)}
                            aria-label="Editar activo"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <ConfirmDialog
                            title="Eliminar activo"
                            description="Se eliminarán también todas las operaciones de este activo. Esta acción no se puede deshacer."
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground hover:text-coral-500"
                                aria-label="Eliminar activo"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            }
                            action={() => deleteAsset(position.id)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Distribución</CardTitle>
            <CardDescription>Peso de cada activo en el portafolio.</CardDescription>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={donutData}
              centerLabel="Portafolio"
              centerValue={formatMoney(portfolio.totalValue)}
            />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Historial de operaciones</CardTitle>
            <CardDescription>Compras, ventas y dividendos reinvertidos.</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => openNewOperation()}
            disabled={assets.length === 0}
          >
            <Plus className="h-3.5 w-3.5" />
            Registrar
          </Button>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <EmptyState
              icon="Coins"
              title="Sin operaciones todavía"
              description="Registra una compra para empezar a construir tu portafolio."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="max-h-[360px] divide-y divide-border/50 overflow-y-auto pr-1">
              {history.slice(0, 40).map((transaction) => {
                const asset = assetMap.get(transaction.asset_id);
                const meta = TX_META[transaction.type];
                const amount = transaction.shares * transaction.price;
                return (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="hidden w-16 shrink-0 text-[10px] text-muted-foreground sm:block">
                        {transaction.date.split("-").reverse().join("/")}
                      </span>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[9px] font-bold"
                        style={{
                          backgroundColor: `${asset?.color ?? "#64748B"}18`,
                          color: asset?.color ?? "#64748B",
                        }}
                      >
                        {asset?.ticker?.slice(0, 4) ?? "—"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {asset?.ticker ?? "Activo eliminado"}{" "}
                          <span className="font-normal text-muted-foreground">
                            · {asset?.name ?? ""}
                          </span>
                        </p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {transaction.date.split("-").reverse().join("/")} ·{" "}
                          {formatNumber(transaction.shares, 6)} ×{" "}
                          {formatPrice(transaction.price)}
                          {transaction.note ? ` · ${transaction.note}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={meta.variant} className="hidden sm:inline-flex">
                        {meta.label}
                      </Badge>
                      <span className="text-xs font-semibold accounting">
                        {formatMoney(amount)}
                      </span>
                      <ConfirmDialog
                        title="Eliminar operación"
                        description="El portafolio y el precio promedio se recalcularán automáticamente."
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:text-coral-500"
                            aria-label="Eliminar operación"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        }
                        action={() => deleteInvestmentTransaction(transaction.id)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <AssetDialog open={assetOpen} onOpenChange={setAssetOpen} asset={editingAsset} />
      <InvestmentTxDialog
        open={txOpen}
        onOpenChange={setTxOpen}
        assets={portfolio.positions}
        transactions={transactions}
        defaultAssetId={txAssetId}
      />
    </div>
  );
}
