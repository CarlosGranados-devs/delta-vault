"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  Pencil,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { MonthSelector } from "@/components/month-selector";
import { EmptyState } from "@/components/empty-state";
import { DynamicIcon } from "@/components/dynamic-icon";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { budgetProgress, goalProgress } from "@/lib/finance";
import { deleteBudget, deleteGoal } from "@/lib/actions";
import type { Budget, Category, SavingsGoal, Transaction } from "@/lib/types";
import {
  cn,
  formatMoney,
  formatPercent,
  monthLabel,
} from "@/lib/utils";
import { BudgetDialog, GoalContributionDialog, GoalDialog } from "./budget-dialogs";

const STATUS_META = {
  safe: { label: "En control", variant: "success" as const, color: "#00C087" },
  warning: { label: "Cerca del límite", variant: "warning" as const, color: "#F59E0B" },
  danger: { label: "Excedido", variant: "danger" as const, color: "#F6465D" },
};

export function BudgetsClient({
  month,
  budgets,
  categories,
  transactions,
  goals,
}: {
  month: string;
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
  goals: SavingsGoal[];
}) {
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<
    ReturnType<typeof budgetProgress>[number] | null
  >(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [contributionGoal, setContributionGoal] = useState<SavingsGoal | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((category) => category.type === "expense"),
    [categories]
  );

  const progress = useMemo(
    () => budgetProgress(budgets, transactions, categories, month),
    [budgets, transactions, categories, month]
  );

  const goalsWithProgress = useMemo(() => goalProgress(goals), [goals]);

  const usedCategoryIds = progress.map((item) => item.category_id);

  const totals = useMemo(() => {
    const limit = progress.reduce((sum, item) => sum + item.limit, 0);
    const spent = progress.reduce((sum, item) => sum + item.spent, 0);
    return {
      limit,
      spent,
      remaining: limit - spent,
      percent: limit > 0 ? (spent / limit) * 100 : 0,
      over: progress.filter((item) => item.status === "danger").length,
      near: progress.filter((item) => item.status === "warning").length,
    };
  }, [progress]);

  const goalsTotals = useMemo(() => {
    const target = goalsWithProgress.reduce((sum, goal) => sum + goal.target_amount, 0);
    const current = goalsWithProgress.reduce((sum, goal) => sum + goal.current_amount, 0);
    return {
      target,
      current,
      remaining: Math.max(target - current, 0),
      percent: target > 0 ? (current / target) * 100 : 0,
      completed: goalsWithProgress.filter((goal) => goal.completed).length,
    };
  }, [goalsWithProgress]);

  function openNewBudget() {
    setEditingBudget(null);
    setBudgetOpen(true);
  }

  function openEditBudget(item: ReturnType<typeof budgetProgress>[number]) {
    setEditingBudget(item);
    setBudgetOpen(true);
  }

  function openNewGoal() {
    setEditingGoal(null);
    setGoalOpen(true);
  }

  function openEditGoal(goal: SavingsGoal) {
    setEditingGoal(goal);
    setGoalOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Presupuestos y metas"
        description="Controla tus límites de gasto por categoría y el avance de tus objetivos de ahorro."
        icon="PiggyBank"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={openNewGoal}>
              <Target className="h-4 w-4" />
              Nueva meta
            </Button>
            <Button onClick={openNewBudget} disabled={expenseCategories.length === 0}>
              <Plus className="h-4 w-4" />
              Nuevo presupuesto
            </Button>
          </div>
        }
      />

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Presupuestado
            </p>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">{formatMoney(totals.limit)}</p>
          <p className="text-[11px] text-muted-foreground">
            {progress.length} categoría{progress.length === 1 ? "" : "s"}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Gastado
            </p>
            <TrendingUp className="h-4 w-4 text-coral-500" />
          </div>
          <p className="mt-2 text-xl font-semibold text-coral-500 accounting">
            {formatMoney(totals.spent)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {formatPercent(totals.percent, 0)} del límite total
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Disponible
            </p>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p
            className={cn(
              "mt-2 text-xl font-semibold accounting",
              totals.remaining < 0 ? "text-coral-500" : "text-emerald-500"
            )}
          >
            {formatMoney(totals.remaining)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {totals.over > 0
              ? `${totals.over} excedido${totals.over === 1 ? "" : "s"}`
              : totals.near > 0
                ? `${totals.near} cerca del límite`
                : "Todo en control"}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Metas de ahorro
            </p>
            <Target className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 text-xl font-semibold accounting">
            {formatPercent(goalsTotals.percent, 0)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {goalsTotals.completed} de {goalsWithProgress.length} completada
            {goalsWithProgress.length === 1 ? "" : "s"}
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Presupuesto del mes
              </CardTitle>
              <CardDescription className="capitalize">
                {monthLabel(month, { long: true })}
              </CardDescription>
            </div>
            <MonthSelector month={month} basePath="/presupuestos" />
          </CardHeader>
          <CardContent>
            {progress.length === 0 ? (
              <EmptyState
                icon="PiggyBank"
                title="Sin presupuestos este mes"
                description="Define un límite por categoría de gasto y la app te avisará cuando te acerques o lo excedas."
                action={
                  <Button onClick={openNewBudget} disabled={expenseCategories.length === 0}>
                    <Plus className="h-4 w-4" /> Crear presupuesto
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <div className="space-y-4">
                {progress.map((item) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <div key={item.id}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <p className="truncate text-sm font-medium">{item.categoryName}</p>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditBudget(item)}
                            aria-label="Editar presupuesto"
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <ConfirmDialog
                            title="Eliminar presupuesto"
                            description="El límite de esta categoría se eliminará para este mes. Tus movimientos no se verán afectados."
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground hover:text-coral-500"
                                aria-label="Eliminar presupuesto"
                                title="Eliminar"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            }
                            action={() => deleteBudget(item.id)}
                          />
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-end justify-between gap-2">
                        <p className="text-xs text-muted-foreground accounting">
                          {formatMoney(item.spent)}{" "}
                          <span className="text-muted-foreground/60">
                            de {formatMoney(item.limit)}
                          </span>
                        </p>
                        <span
                          className={cn(
                            "text-xs font-semibold accounting",
                            item.status === "danger"
                              ? "text-coral-500"
                              : item.status === "warning"
                                ? "text-amber-400"
                                : "text-emerald-500"
                          )}
                        >
                          {formatPercent(item.progress, 0)}
                        </span>
                      </div>

                      <Progress
                        value={Math.min(Math.max(item.progress, 0), 100)}
                        color={meta.color}
                        className="mt-1.5 h-1.5"
                      />

                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {item.remaining >= 0
                          ? `Te quedan ${formatMoney(item.remaining)}`
                          : `Excedido por ${formatMoney(Math.abs(item.remaining))}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>Metas de ahorro</CardTitle>
              <CardDescription>
                {formatMoney(goalsTotals.current)} de {formatMoney(goalsTotals.target)}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={openNewGoal}>
              <Plus className="h-3.5 w-3.5" /> Nueva
            </Button>
          </CardHeader>
          <CardContent>
            {goalsWithProgress.length === 0 ? (
              <EmptyState
                icon="Target"
                title="Sin metas todavía"
                description="Crea un objetivo de ahorro y registra aportes para alcanzarlo."
                action={
                  <Button onClick={openNewGoal}>
                    <Plus className="h-4 w-4" /> Crear meta
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <div className="space-y-4">
                {goalsWithProgress.map((goal) => {
                  const pending = goal.target_date
                    ? new Date(`${goal.target_date}T00:00:00`).toLocaleDateString(
                        "es-SV",
                        { day: "2-digit", month: "short", year: "numeric" }
                      )
                    : null;

                  return (
                    <div
                      key={goal.id}
                      className="rounded-xl border border-border/70 bg-secondary/15 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: `${goal.color}1A`,
                              color: goal.color,
                            }}
                          >
                            <DynamicIcon name={goal.icon} className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{goal.name}</p>
                            <p className="truncate text-[10px] text-muted-foreground">
                              {goal.completed
                                ? "¡Meta completada!"
                                : pending
                                  ? `Objetivo: ${pending}`
                                  : `${formatMoney(goal.remaining)} restantes`}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditGoal(goal)}
                            aria-label="Editar meta"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <ConfirmDialog
                            title="Eliminar meta"
                            description="Se eliminará la meta y su progreso guardado. Esta acción no se puede deshacer."
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground hover:text-coral-500"
                                aria-label="Eliminar meta"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            }
                            action={() => deleteGoal(goal.id)}
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-2 text-xs">
                        <span className="font-semibold accounting">
                          {formatMoney(goal.current_amount)}
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            / {formatMoney(goal.target_amount)}
                          </span>
                        </span>
                        <span className="font-semibold accounting">
                          {formatPercent(goal.progress, 0)}
                        </span>
                      </div>
                      <Progress
                        value={goal.progress}
                        color={goal.completed ? "#00C087" : goal.color}
                        className="mt-1.5 h-1.5"
                      />

                      <div className="mt-2.5 flex items-center justify-between">
                        {goal.completed ? (
                          <Badge variant="success">Completada</Badge>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setContributionGoal(goal)}
                          >
                            <PiggyBank className="h-3.5 w-3.5" /> Agregar aporte
                          </Button>
                        )}
                        <span className="text-[10px] text-muted-foreground">
                          {goal.completed
                            ? formatMoney(goal.current_amount)
                            : `${formatMoney(goal.remaining)} restantes`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <BudgetDialog
        open={budgetOpen}
        onOpenChange={setBudgetOpen}
        month={month}
        categories={expenseCategories}
        budget={editingBudget}
        usedCategoryIds={usedCategoryIds}
      />
      <GoalDialog open={goalOpen} onOpenChange={setGoalOpen} goal={editingGoal} />
      <GoalContributionDialog
        goal={contributionGoal}
        onClose={() => setContributionGoal(null)}
      />
    </div>
  );
}
