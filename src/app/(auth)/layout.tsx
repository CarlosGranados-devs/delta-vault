import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight,
  CalendarRange,
  CandlestickChart,
  ShieldCheck,
} from "lucide-react";
import { Brand, DeltaVaultMark } from "@/components/brand";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Acceso",
};

const features = [
  {
    icon: CalendarRange,
    title: "Calendario PnL",
    text: "Cada día en verde o rojo, estilo exchange.",
  },
  {
    icon: ArrowLeftRight,
    title: "Saldos aislados",
    text: "Finanzas, trading e inversiones nunca se mezclan.",
  },
  {
    icon: ShieldCheck,
    title: "Privado por diseño",
    text: "Row Level Security: solo tú ves tus datos.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh lg:grid lg:grid-cols-[1.08fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-border/70 bg-[#080B0F] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
        <DeltaVaultMark
          withGlow={false}
          className="pointer-events-none absolute -right-14 top-1/2 h-80 w-80 -translate-y-1/2 opacity-[0.035]"
        />

        <Brand className="relative" />

        <div className="relative max-w-lg">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
            <DeltaVaultMark withGlow={false} className="h-4 w-4" />
            Liquidez, PnL y Portafolio
          </div>
          <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight">
            Todo tu dinero.
            <br />
            <span className="text-muted-foreground">Cada cuenta en su lugar.</span>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            DeltaVault reúne tus gastos diarios, la banca de trading y tu
            portafolio de inversiones en un solo lugar, sin que un módulo
            contamine al otro.
          </p>

          <div className="mt-8 space-y-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex items-start gap-3 rounded-xl border border-border/60 bg-card/40 p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/60 text-emerald-500">
                  <feature.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">{feature.title}</p>
                  <p className="text-xs text-muted-foreground">{feature.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-6 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CandlestickChart className="h-4 w-4 text-emerald-500" />
            Binance-style PnL
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Supabase Auth + RLS
          </span>
        </div>
      </aside>

      <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-8 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Brand />
        </div>
        <div className="w-full max-w-md">
          {!isSupabaseConfigured ? (
            <div className="mb-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-200">
              <p className="font-semibold">Supabase no está configurado</p>
              <p className="mt-1 text-amber-200/80">
                Crea un archivo <code className="font-mono">.env.local</code> con{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, y
                ejecuta el SQL de <code className="font-mono">supabase/schema.sql</code>.
              </p>
            </div>
          ) : null}
          {children}
        </div>
        <p className="mt-8 text-center text-[11px] text-muted-foreground/70">
          DeltaVault · Tus datos están protegidos con RLS por usuario y se
          sincronizan en vivo.
        </p>
      </main>
    </div>
  );
}
