"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/utils";

export function TradingPnlChart({
  data,
}: {
  data: Array<{ day: number; cumulative: number }>;
}) {
  const last = data[data.length - 1]?.cumulative ?? 0;

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="pnlFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={last >= 0 ? "#00C087" : "#F6465D"}
                stopOpacity={0.35}
              />
              <stop
                offset="100%"
                stopColor={last >= 0 ? "#00C087" : "#F6465D"}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(255,255,255,0.06)"
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            interval="preserveStartEnd"
            minTickGap={20}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={52}
            tickFormatter={(value: number) =>
              `$${new Intl.NumberFormat("es-SV", {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format(value)}`
            }
          />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="rounded-xl border border-border bg-[#0D1218] px-3 py-2 text-xs shadow-2xl">
                  <p className="mb-1 font-semibold">Día {label}</p>
                  <p
                    className={
                      Number(payload[0]?.value) >= 0
                        ? "text-emerald-500"
                        : "text-coral-500"
                    }
                  >
                    Acumulado: {formatMoney(Number(payload[0]?.value))}
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="cumulative"
            stroke={last >= 0 ? "#00C087" : "#F6465D"}
            strokeWidth={2}
            fill="url(#pnlFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
