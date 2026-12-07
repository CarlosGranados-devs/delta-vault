"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney, formatPercent } from "@/lib/utils";

export interface DonutDatum {
  name: string;
  value: number;
  color: string;
}

function DonutTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: DonutDatum }>;
  total: number;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-border bg-[#0D1218] px-3 py-2 text-xs shadow-2xl">
      <p className="flex items-center gap-1.5 font-semibold">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: item.payload?.color }}
        />
        {item.name}
      </p>
      <p className="mt-1 text-muted-foreground accounting">
        {formatMoney(item.value)} ·{" "}
        {formatPercent(((item.value ?? 0) / (total || 1)) * 100)}
      </p>
    </div>
  );
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
  height = 220,
}: {
  data: DonutDatum[];
  centerLabel: string;
  centerValue: string;
  height?: number;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const visible = data.filter((item) => item.value > 0);

  if (visible.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center text-sm text-muted-foreground"
        style={{ height }}
      >
        <div className="mb-2 h-12 w-12 rounded-full border border-dashed border-border" />
        Sin datos para mostrar
      </div>
    );
  }

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[1fr_1fr]">
      <div className="relative mx-auto w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={visible}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="90%"
              paddingAngle={2}
              stroke="none"
            >
              {visible.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip total={total} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {centerLabel}
          </span>
          <span className="mt-0.5 text-lg font-semibold accounting">{centerValue}</span>
        </div>
      </div>

      <div className="space-y-2.5">
        {visible.slice(0, 7).map((item) => (
          <div key={item.name} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {item.name}
            </span>
            <span className="font-medium accounting">{formatMoney(item.value)}</span>
            <span className="w-10 text-right text-muted-foreground/70">
              {formatPercent((item.value / (total || 1)) * 100, 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
