"use client";

import { useEffect, useState } from "react";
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
import { FormField } from "@/components/form-field";
import { DynamicIcon, ICON_OPTIONS } from "@/components/dynamic-icon";
import { useAction } from "@/hooks/use-action";
import {
  addToGoal,
  createGoal,
  saveBudget,
  updateGoal,
} from "@/lib/actions";
import type { Budget, Category, SavingsGoal } from "@/lib/types";
import { cn, formatMoney, monthLabel } from "@/lib/utils";

export function BudgetDialog({
  open,
  onOpenChange,
  month,
  categories,
  budget,
  usedCategoryIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  categories: Category[];
  budget?: Budget | null;
  usedCategoryIds: string[];
}) {
  const [categoryId, setCategoryId] = useState("");
  const [limit, setLimit] = useState("");
  const { pending, run } = useAction();

  const available = budget
    ? categories.filter((category) => category.id === budget.category_id)
    : categories.filter((category) => !usedCategoryIds.includes(category.id));

  useEffect(() => {
    if (!open) return;
    if (budget) {
      setCategoryId(budget.category_id);
      setLimit(String(budget.amount_limit));
    } else {
      setCategoryId(available[0]?.id ?? "");
      setLimit("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, budget?.id]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!categoryId) return;
    run(
      () =>
        saveBudget({
          category_id: categoryId,
          month,
          amount_limit: Number(limit) || 0,
        }),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{budget ? "Editar presupuesto" : "Nuevo presupuesto"}</DialogTitle>
          <DialogDescription className="capitalize">
            Límite mensual para {monthLabel(month, { long: true })}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Categoría de gasto">
            <Select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={Boolean(budget)}
              required
            >
              <option value="" disabled>
                Selecciona una categoría
              </option>
              {available.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Límite mensual">
            <Input
              type="number"
              min="0.01"
              step="0.01"
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              placeholder="150.00"
              required
              className="h-11 text-lg font-semibold accounting"
            />
          </FormField>

          {!budget && available.length === 0 ? (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Ya tienes presupuesto para todas las categorías de este mes. Edita uno
              existente para ajustarlo.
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
            <Button
              type="submit"
              disabled={pending || (!budget && available.length === 0)}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Guardar presupuesto
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const GOAL_COLORS = [
  "#00C087",
  "#38BDF8",
  "#8B5CF6",
  "#F59E0B",
  "#F6465D",
  "#EC4899",
  "#14B8A6",
];

export function GoalDialog({
  open,
  onOpenChange,
  goal,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: SavingsGoal | null;
}) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("0");
  const [targetDate, setTargetDate] = useState("");
  const [color, setColor] = useState("#00C087");
  const [icon, setIcon] = useState("Target");
  const { pending, run } = useAction();

  useEffect(() => {
    if (!open) return;
    if (goal) {
      setName(goal.name);
      setTarget(String(goal.target_amount));
      setCurrent(String(goal.current_amount));
      setTargetDate(goal.target_date ?? "");
      setColor(goal.color);
      setIcon(goal.icon);
    } else {
      setName("");
      setTarget("");
      setCurrent("0");
      setTargetDate("");
      setColor("#00C087");
      setIcon("Target");
    }
  }, [open, goal?.id]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      name,
      target_amount: Number(target) || 0,
      current_amount: Number(current) || 0,
      target_date: targetDate || null,
      color,
      icon,
    };
    run(
      () => (goal ? updateGoal({ id: goal.id, ...payload }) : createGoal(payload)),
      { onSuccess: () => onOpenChange(false) }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? "Editar meta" : "Nueva meta de ahorro"}</DialogTitle>
          <DialogDescription>
            Define un objetivo y ve acumulando aportes hasta alcanzarlo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Nombre de la meta">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Fondo de emergencia, Auto, Upgrade PC"
              required
              maxLength={80}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Monto objetivo">
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                required
                className="accounting"
              />
            </FormField>
            <FormField label="Monto actual">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                className="accounting"
              />
            </FormField>
          </div>

          <FormField label="Fecha objetivo (opcional)">
            <Input
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Icono">
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50 text-primary">
                  <DynamicIcon name={icon} className="h-4 w-4" />
                </span>
                <Select value={icon} onChange={(event) => setIcon(event.target.value)}>
                  {ICON_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </div>
            </FormField>
            <FormField label="Color">
              <div className="flex flex-wrap items-center gap-1.5">
                {GOAL_COLORS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setColor(item)}
                    className={cn(
                      "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
                      color === item ? "border-white" : "border-transparent"
                    )}
                    style={{ backgroundColor: item }}
                    aria-label={`Color ${item}`}
                  />
                ))}
              </div>
            </FormField>
          </div>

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
              {goal ? "Guardar cambios" : "Crear meta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function GoalContributionDialog({
  goal,
  onClose,
}: {
  goal: SavingsGoal | null;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState("");
  const { pending, run } = useAction();
  const remaining = goal
    ? Math.max(goal.target_amount - goal.current_amount, 0)
    : 0;

  useEffect(() => {
    if (!goal) return;
    setAmount(remaining > 0 ? remaining.toFixed(2) : "");
  }, [goal?.id, remaining]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!goal) return;
    run(
      () => addToGoal({ id: goal.id, amount: Number(amount) || 0 }),
      { onSuccess: onClose }
    );
  }

  return (
    <Dialog open={Boolean(goal)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar aporte</DialogTitle>
          <DialogDescription>
            {goal
              ? `${goal.name} · ${formatMoney(goal.current_amount)} de ${formatMoney(goal.target_amount)}`
              : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Monto del aporte" hint="Se suma al monto actual de la meta.">
            <Input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              className="h-11 text-lg font-semibold accounting"
              autoFocus
            />
          </FormField>

          <div className="flex flex-wrap gap-2">
            {[25, 50, 100, 200].map((preset) => (
              <Button
                key={preset}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount(String(preset))}
              >
                +${preset}
              </Button>
            ))}
            {remaining > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount(remaining.toFixed(2))}
              >
                Restante ({formatMoney(remaining)})
              </Button>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Agregar aporte
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
