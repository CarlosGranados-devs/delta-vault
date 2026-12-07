"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/utils";

interface Point {
  label: string;
  income: number;
  expenses: number;
}

function compact(value: number) {
  return new Intl.NumberFormat("es-SV", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-[#0D1218] px-3 py-2 text-xs shadow-2xl">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      {payload.map((item) => (
        <div
          key={String(item.dataKey)}
          className="flex items-center justify-between gap-6 py-0.5"
        >
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor:
                  item.dataKey === "income" ? "#00C087" : "#F6465D",
              }}
            />
            {item.dataKey === "income" ? "Ingresos" : "Gastos"}
          </span>
          <span className="font-medium accounting">{formatMoney(item.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function IncomeExpenseChart({ data }: { data: Point[] }) {
  return (
    <div className="h-[270px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(255,255,255,0.06)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `$${compact(value)}`}
            width={54}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.035)" }}
            content={<ChartTooltip />}
          />
          <Bar dataKey="income" fill="#00C087" radius={[5, 5, 0, 0]} maxBarSize={26} />
          <Bar dataKey="expenses" fill="#F6465D" radius={[5, 5, 0, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
