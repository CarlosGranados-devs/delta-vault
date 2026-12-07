"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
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
import { useAction } from "@/hooks/use-action";
import {
  createAsset,
  createInvestmentTransaction,
  updateAsset,
} from "@/lib/actions";
import type {
  AssetPosition,
  AssetType,
  InvestmentTransaction,
  InvestmentTxType,
} from "@/lib/types";
import { cn, formatNumber, todayISO } from "@/lib/utils";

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

const TYPE_LABEL: Record<AssetType, string> = {
  etf: "ETF",
  stock: "Acción",
  crypto: "Cripto",
};

export function AssetDialog({
  open,
  onOpenChange,
  asset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: AssetPosition | null;
}) {
  const [ticker, setTicker] = useState("");
  const [name, setName] = useState("");
  const [assetType, setAssetType] = useState<AssetType>("etf");
  const [price, setPrice] = useState("0");
  const [color, setColor] = useState("#00C087");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!open) return;
    if (asset) {
      setTicker(asset.ticker);
      setName(asset.name);
      setAssetType(asset.asset_type);
      setPrice(String(asset.current_price));
      setColor(asset.color);
    } else {
      setTicker("");
      setName("");
      setAssetType("etf");
      setPrice("0");
      setColor("#00C087");
    }
  }, [open, asset?.id]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      name,
      asset_type: assetType,
      current_price: Number(price) || 0,
      color,
    };
    run(
      () =>
        asset
          ? updateAsset({ id: asset.id, ...payload })
          : createAsset({ ticker, ...payload }),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asset ? "Editar activo" : "Nuevo activo"}</DialogTitle>
          <DialogDescription>
            Agrega ETFs, acciones o criptomonedas. El ticker identifica el activo y
            el precio actual puede actualizarse manualmente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Ticker" hint={asset ? "El ticker no se puede cambiar." : "Ej. VOO, QQQM, BTC-USD"}>
              <Input
                value={ticker}
                onChange={(event) => setTicker(event.target.value.toUpperCase())}
                placeholder="VOO"
                maxLength={12}
                required
                disabled={Boolean(asset)}
                className="font-mono uppercase"
              />
            </FormField>
            <FormField label="Tipo de activo">
              <Select
                value={assetType}
                onChange={(event) => setAssetType(event.target.value as AssetType)}
              >
                <option value="etf">ETF / Fondo indexado</option>
                <option value="stock">Acción</option>
                <option value="crypto">Criptomoneda</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Nombre">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Vanguard S&P 500 ETF"
              required
              maxLength={80}
            />
          </FormField>

          <FormField
            label="Precio actual"
            hint="Puedes actualizarlo a mano o usar el botón de Yahoo Finance."
          >
            <Input
              type="number"
              min="0"
              step="0.000001"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="accounting"
            />
          </FormField>

          <FormField label="Color">
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setColor(item)}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                    color === item ? "border-white" : "border-transparent"
                  )}
                  style={{ backgroundColor: item }}
                  aria-label={`Color ${item}`}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                className="h-7 w-9 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
                aria-label="Color personalizado"
              />
            </div>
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
              {asset ? "Guardar cambios" : "Agregar activo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function InvestmentTxDialog({
  open,
  onOpenChange,
  assets,
  transactions,
  defaultAssetId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assets: AssetPosition[];
  transactions: InvestmentTransaction[];
  defaultAssetId?: string;
}) {
  const [assetId, setAssetId] = useState("");
  const [type, setType] = useState<InvestmentTxType>("buy");
  const [shares, setShares] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const { pending, run } = useAction();

  const holdings = useMemo(() => {
    const map = new Map<string, number>();
    for (const transaction of transactions) {
      const current = map.get(transaction.asset_id) ?? 0;
      map.set(
        transaction.asset_id,
        transaction.type === "sell"
          ? Math.max(current - transaction.shares, 0)
          : current + transaction.shares
      );
    }
    return map;
  }, [transactions]);

  const selectedAsset = assets.find((asset) => asset.id === assetId);
  const held = selectedAsset ? holdings.get(selectedAsset.id) ?? 0 : 0;
  const estimated = (Number(shares) || 0) * (Number(price) || 0);

  useEffect(() => {
    if (!open) return;
    const initial = defaultAssetId ?? assets[0]?.id ?? "";
    setAssetId(initial);
    setType("buy");
    setShares("");
    setPrice(
      String(assets.find((asset) => asset.id === initial)?.current_price ?? "")
    );
    setDate(todayISO());
    setNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultAssetId]);

  function handleAssetChange(nextId: string) {
    setAssetId(nextId);
    const nextAsset = assets.find((asset) => asset.id === nextId);
    if (nextAsset && nextAsset.current_price > 0) {
      setPrice(String(nextAsset.current_price));
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () =>
        createInvestmentTransaction({
          asset_id: assetId,
          type,
          shares: Number(shares) || 0,
          price: Number(price) || 0,
          date,
          note,
        }),
      {
        onSuccess: () => {
          setShares("");
          setNote("");
          onOpenChange(false);
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Operación de inversión</DialogTitle>
          <DialogDescription>
            Registra compras (DCA), ventas o dividendos reinvertidos (DRIP).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Activo">
            <Select
              value={assetId}
              onChange={(event) => handleAssetChange(event.target.value)}
              required
            >
              <option value="" disabled>
                Selecciona un activo
              </option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.ticker} · {asset.name}
                </option>
              ))}
            </Select>
          </FormField>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-secondary/20 p-1.5">
            {[
              { value: "buy" as const, label: "Compra" },
              { value: "sell" as const, label: "Venta" },
              { value: "dividend" as const, label: "DRIP" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setType(option.value)}
                className={cn(
                  "rounded-lg py-2 text-xs font-semibold transition-colors",
                  type === option.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={type === "dividend" ? "Participaciones reinvertidas" : "Participaciones"}
              hint={type === "sell" ? `Disponibles: ${formatNumber(held, 6)}` : undefined}
            >
              <Input
                type="number"
                min="0.000001"
                step="0.000001"
                max={type === "sell" ? held : undefined}
                value={shares}
                onChange={(event) => setShares(event.target.value)}
                placeholder="0.000000"
                required
                className="accounting"
              />
            </FormField>
            <FormField label="Precio por participación">
              <div className="space-y-1.5">
                <Input
                  type="number"
                  min="0"
                  step="0.000001"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="0.00"
                  required
                  className="accounting"
                />
                {selectedAsset && selectedAsset.current_price > 0 ? (
                  <button
                    type="button"
                    className="text-[11px] text-primary hover:underline"
                    onClick={() => setPrice(String(selectedAsset.current_price))}
                  >
                    Usar precio actual ({formatNumber(selectedAsset.current_price, 6)})
                  </button>
                ) : null}
              </div>
            </FormField>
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
            <FormField label="Monto estimado">
              <div className="flex h-10 items-center rounded-xl border border-border bg-secondary/30 px-3 text-sm font-semibold accounting">
                ${formatNumber(estimated, 2)}
              </div>
            </FormField>
          </div>

          <FormField label="Nota (opcional)">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ej. Aporte mensual DCA, dividendo QQQM"
              className="min-h-[60px]"
            />
          </FormField>

          {type === "dividend" ? (
            <p className="rounded-xl border border-sky-500/20 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
              DRIP: las participaciones indicadas se suman al portafolio como
              reinversión del dividendo.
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
            <Button type="submit" disabled={pending || assets.length === 0}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Registrar operación
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
