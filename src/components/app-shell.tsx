"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CandlestickChart,
  CreditCard,
  LayoutDashboard,
  LineChart,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Target,
  X,
} from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Brand } from "@/components/brand";
import { SyncStatus } from "@/components/sync-status";
import { TransactionDialog } from "@/components/transaction-dialog";
import { Button } from "@/components/ui/button";
import { DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import type { QuickAddData } from "@/lib/types";
import { cn, initials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { href: "/cuentas", label: "Cuentas y Tarjetas", icon: CreditCard },
  {
    href: "/trading",
    label: "Trading / Parlays",
    icon: CandlestickChart,
    tag: "Aislado",
  },
  { href: "/inversiones", label: "Inversiones", icon: LineChart, tag: "Aislado" },
  { href: "/presupuestos", label: "Presupuestos y Metas", icon: Target },
];

interface ShellUser {
  name: string;
  email: string;
  currency: string;
}

export function AppShell({
  user,
  quickAdd,
  children,
}: {
  user: ShellUser;
  quickAdd: QuickAddData;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const saved =
      window.localStorage.getItem("deltavault:sidebar") ??
      window.localStorage.getItem("finanzas:sidebar");
    if (saved === "1") setCollapsed(true);
  }, []);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem("deltavault:sidebar", next ? "1" : "0");
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Si falla la red, igual enviamos al login.
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  function isActive(href: string) {
    return href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  const navLinks = (mobile = false) =>
    NAV_ITEMS.map((item) => {
      const active = isActive(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={mobile ? () => setMobileOpen(false) : undefined}
          title={!mobile && collapsed ? item.label : undefined}
          className={cn(
            "group relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition-colors",
            !mobile && collapsed ? "justify-center px-0" : "px-3",
            active
              ? "bg-secondary/90 text-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
          )}
        >
          {active ? (
            <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary" />
          ) : null}
          <item.icon
            className={cn("h-[18px] w-[18px] shrink-0", active && "text-primary")}
            strokeWidth={1.9}
          />
          {!mobile && collapsed ? null : (
            <>
              <span className="flex-1 truncate">{item.label}</span>
              {item.tag ? (
                <span className="rounded-full border border-border/80 bg-background/60 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {item.tag}
                </span>
              ) : null}
            </>
          )}
        </Link>
      );
    });

  return (
    <div className="min-h-dvh">
      {/* Sidebar escritorio */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border/70 bg-[#080B0F]/95 backdrop-blur-xl transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border/60",
            collapsed ? "justify-center px-2" : "justify-between px-5"
          )}
        >
          <Brand compact={collapsed} />
          {!collapsed ? (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleCollapsed}
              aria-label="Colapsar menú"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          ) : null}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
          {!collapsed ? (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/60">
              Módulos
            </p>
          ) : null}
          {navLinks()}
        </nav>

        <div className="space-y-3 border-t border-border/60 p-3">
          {collapsed ? (
            <Button
              size="icon"
              className="mx-auto"
              onClick={() => setQuickOpen(true)}
              aria-label="Nuevo movimiento"
              title="Nuevo movimiento"
            >
              <Plus className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              className="w-full justify-start"
              size="sm"
              onClick={() => setQuickOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Nuevo movimiento
            </Button>
          )}

          <div
            className={cn(
              "flex items-center",
              collapsed ? "justify-center" : "justify-start px-1"
            )}
          >
            <SyncStatus compact={collapsed} />
          </div>

          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl border border-border/60 bg-secondary/25 p-2",
              collapsed && "flex-col"
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/30 to-emerald-500/5 text-[11px] font-bold text-emerald-400 ring-1 ring-emerald-500/20">
              {initials(user.name)}
            </div>
            {!collapsed ? (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {user.name}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  {loggingOut ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" />
                  )}
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {collapsed ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="mx-auto"
              onClick={toggleCollapsed}
              aria-label="Expandir menú"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </aside>

      {/* Header móvil */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/70 bg-[#080B0F]/90 px-4 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <Brand />
        </div>
        <div className="flex items-center gap-1.5">
          <SyncStatus compact className="mr-1" />
          <Button
            size="icon"
            onClick={() => setQuickOpen(true)}
            aria-label="Nuevo movimiento"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/30 to-emerald-500/5 text-[11px] font-bold text-emerald-400 ring-1 ring-emerald-500/20">
            {initials(user.name)}
          </div>
        </div>
      </header>

      {/* Drawer móvil */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPortal>
          <DialogOverlay />
          <DialogPrimitive.Content className="sheet-content fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-[320px] flex-col border-r border-border bg-[#080B0F] shadow-2xl">
            <DialogPrimitive.Title className="sr-only">
              Menú principal
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Navegación entre los módulos de DeltaVault.
            </DialogPrimitive.Description>

            <div className="flex h-16 items-center justify-between border-b border-border/60 px-5">
              <Brand />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setMobileOpen(false)}
                aria-label="Cerrar menú"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/60">
                Módulos
              </p>
              {navLinks(true)}
            </nav>

            <div className="space-y-3 border-t border-border/60 p-4">
              <Button className="w-full justify-start" onClick={() => { setMobileOpen(false); setQuickOpen(true); }}>
                <Plus className="h-4 w-4" />
                Nuevo movimiento
              </Button>
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/60">
                  Sincronización
                </span>
                <SyncStatus />
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/25 p-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/30 to-emerald-500/5 text-[11px] font-bold text-emerald-400 ring-1 ring-emerald-500/20">
                  {initials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      </DialogPrimitive.Root>

      {/* Contenido */}
      <div
        className={cn(
          "transition-[padding] duration-200",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"
        )}
      >
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* FAB global */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_16px_40px_-10px_rgba(0,192,135,0.75)] transition-transform hover:scale-105 active:scale-95 lg:bottom-8 lg:right-8"
        aria-label="Registrar movimiento rápido"
        title="Registrar movimiento"
      >
        <Plus className="h-6 w-6" strokeWidth={2.4} />
      </button>

      <TransactionDialog
        accounts={quickAdd.accounts}
        categories={quickAdd.categories}
        cards={quickAdd.cards}
        open={quickOpen}
        onOpenChange={setQuickOpen}
        defaultType="expense"
      />
    </div>
  );
}
