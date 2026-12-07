"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { toNumber } from "@/lib/utils";

/* -------------------------------- Helpers -------------------------------- */

const TRANSACTION_TYPES = ["income", "expense", "purchase", "transfer"] as const;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function ok(message?: string): ActionResult {
  return { ok: true, message };
}

function fail(error: string): ActionResult {
  return { ok: false, error };
}

function refresh() {
  revalidatePath("/", "layout");
}

function dbError(message: string | undefined): string {
  if (!message) return "No se pudo completar la operación.";
  if (message.includes("duplicate key")) {
    return "Ya existe un registro con esos datos.";
  }
  if (message.includes("violates foreign key")) {
    return "El registro relacionado no existe o fue eliminado.";
  }
  if (message.includes("violates check constraint")) {
    return "Los datos no cumplen las reglas del sistema.";
  }
  if (message.includes("JWT") || message.includes("auth")) {
    return "Tu sesión expiró. Vuelve a iniciar sesión.";
  }
  return message;
}

async function context() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

function isDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

function normalizeMonth(month: string) {
  if (!/^\d{4}-\d{2}/.test(month)) return null;
  return `${month.slice(0, 7)}-01`;
}

function text(value: string | null | undefined, max = 500) {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

/* -------------------------------- Perfil -------------------------------- */

export async function updateProfile(input: {
  full_name: string;
  currency: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const name = text(input.full_name, 80);
  const currency = (input.currency || "USD").trim().toUpperCase().slice(0, 3);
  if (!/^[A-Z]{3}$/.test(currency)) return fail("Moneda inválida.");

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: name, currency })
    .eq("id", user.id);

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Perfil actualizado.");
}

/* ------------------------------- Categorías ------------------------------- */

export async function createCategory(input: {
  name: string;
  type: "income" | "expense";
  icon?: string;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const name = text(input.name, 60);
  if (!name) return fail("Escribe un nombre para la categoría.");
  if (input.type !== "income" && input.type !== "expense") {
    return fail("Tipo de categoría inválido.");
  }

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    name,
    type: input.type,
    icon: input.icon || "Tag",
    color: input.color || "#00C087",
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Categoría creada.");
}

export async function updateCategory(input: {
  id: string;
  name: string;
  icon?: string;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 60);
  if (!name) return fail("Escribe un nombre para la categoría.");

  const { data, error } = await supabase
    .from("categories")
    .update({ name, icon: input.icon || "Tag", color: input.color || "#00C087" })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Categoría no encontrada.");
  refresh();
  return ok("Categoría actualizada.");
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Categoría eliminada.");
}

/* --------------------------------- Cuentas -------------------------------- */

export async function createAccount(input: {
  name: string;
  kind: "cash" | "bank";
  initial_balance: number;
  icon?: string;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const name = text(input.name, 60);
  if (!name) return fail("Escribe un nombre para la cuenta.");
  if (input.kind !== "cash" && input.kind !== "bank") {
    return fail("Tipo de cuenta inválido.");
  }

  const { error } = await supabase.from("accounts").insert({
    user_id: user.id,
    name,
    kind: input.kind,
    initial_balance: Number(input.initial_balance) || 0,
    icon: input.icon || (input.kind === "cash" ? "Banknote" : "Landmark"),
    color: input.color || (input.kind === "cash" ? "#F59E0B" : "#3B82F6"),
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Cuenta creada.");
}

export async function updateAccount(input: {
  id: string;
  name: string;
  kind: "cash" | "bank";
  initial_balance: number;
  icon?: string;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 60);
  if (!name) return fail("Escribe un nombre para la cuenta.");

  const { data, error } = await supabase
    .from("accounts")
    .update({
      name,
      kind: input.kind,
      initial_balance: Number(input.initial_balance) || 0,
      icon: input.icon || "Wallet",
      color: input.color || "#00C087",
    })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Cuenta no encontrada.");
  refresh();
  return ok("Cuenta actualizada.");
}

export async function deleteAccount(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Cuenta eliminada. Los movimientos históricos se conservan sin cuenta.");
}

export async function transferBetweenAccounts(input: {
  from_account_id: string;
  to_account_id: string;
  amount: number;
  date: string;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const amount = toNumber(input.amount);
  if (amount <= 0) return fail("El monto debe ser mayor que cero.");
  if (!input.from_account_id || !input.to_account_id) {
    return fail("Selecciona la cuenta de origen y destino.");
  }
  if (input.from_account_id === input.to_account_id) {
    return fail("Las cuentas de origen y destino deben ser distintas.");
  }
  if (!isDate(input.date)) return fail("Fecha inválida.");

  const { data: accounts, error: accountsError } = await supabase
    .from("accounts")
    .select("id")
    .eq("user_id", user.id)
    .in("id", [input.from_account_id, input.to_account_id]);

  if (accountsError) return fail(dbError(accountsError.message));
  if (!accounts || accounts.length !== 2) {
    return fail("Una de las cuentas no existe.");
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: "transfer",
    amount,
    date: input.date,
    account_id: input.from_account_id,
    to_account_id: input.to_account_id,
    note: text(input.note) || "Transferencia entre cuentas",
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Transferencia registrada. No afecta tus ingresos ni gastos.");
}

/* --------------------------- Tarjetas de crédito --------------------------- */

export async function createCard(input: {
  name: string;
  credit_limit: number;
  initial_balance: number;
  cutoff_day: number;
  payment_day: number;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 60);
  if (!name) return fail("Escribe un nombre para la tarjeta.");

  const creditLimit = toNumber(input.credit_limit);
  const initial = toNumber(input.initial_balance);
  const cutoff = Math.round(toNumber(input.cutoff_day));
  const payment = Math.round(toNumber(input.payment_day));
  if (creditLimit < 0 || initial < 0) return fail("Los montos no pueden ser negativos.");
  if (cutoff < 1 || cutoff > 31 || payment < 1 || payment > 31) {
    return fail("Los días de corte y pago deben estar entre 1 y 31.");
  }

  const { error } = await supabase.from("credit_cards").insert({
    user_id: user.id,
    name,
    credit_limit: creditLimit,
    initial_balance: initial,
    cutoff_day: cutoff,
    payment_day: payment,
    color: input.color || "#8B5CF6",
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Tarjeta creada.");
}

export async function updateCard(input: {
  id: string;
  name: string;
  credit_limit: number;
  initial_balance: number;
  cutoff_day: number;
  payment_day: number;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 60);
  if (!name) return fail("Escribe un nombre para la tarjeta.");

  const creditLimit = toNumber(input.credit_limit);
  const initial = toNumber(input.initial_balance);
  const cutoff = Math.round(toNumber(input.cutoff_day));
  const payment = Math.round(toNumber(input.payment_day));
  if (creditLimit < 0 || initial < 0) return fail("Los montos no pueden ser negativos.");
  if (cutoff < 1 || cutoff > 31 || payment < 1 || payment > 31) {
    return fail("Los días de corte y pago deben estar entre 1 y 31.");
  }

  const { data, error } = await supabase
    .from("credit_cards")
    .update({
      name,
      credit_limit: creditLimit,
      initial_balance: initial,
      cutoff_day: cutoff,
      payment_day: payment,
      color: input.color || "#8B5CF6",
    })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Tarjeta no encontrada.");
  refresh();
  return ok("Tarjeta actualizada.");
}

export async function deleteCard(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const { error } = await supabase
    .from("credit_cards")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Tarjeta eliminada.");
}

export async function payCard(input: {
  card_id: string;
  account_id: string;
  amount: number;
  date: string;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const amount = toNumber(input.amount);
  if (amount <= 0) return fail("El monto debe ser mayor que cero.");
  if (!isDate(input.date)) return fail("Fecha inválida.");

  const { data: card } = await supabase
    .from("credit_cards")
    .select("id, name, initial_balance")
    .eq("id", input.card_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!card) return fail("Tarjeta no encontrada.");

  const { data: cardTxs } = await supabase
    .from("transactions")
    .select("amount, type")
    .eq("user_id", user.id)
    .eq("credit_card_id", input.card_id);

  const used = (cardTxs ?? []).reduce((sum, tx) => {
    const value = Number(tx.amount ?? 0);
    if (tx.type === "expense" || tx.type === "purchase") return sum + value;
    if (tx.type === "transfer") return sum - value;
    return sum;
  }, Number(card.initial_balance ?? 0));

  if (used <= 0) return fail("Esta tarjeta no tiene deuda pendiente.");
  if (amount > used + 0.009) {
    return fail("El monto excede la deuda actual de la tarjeta.");
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: "transfer",
    amount,
    date: input.date,
    account_id: input.account_id,
    credit_card_id: input.card_id,
    note: text(input.note) || `Pago de tarjeta ${card.name}`,
    origin: "card_payment",
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Pago registrado. Es una transferencia interna, no un gasto.");
}

/* -------------------------------- Préstamos ------------------------------- */

export async function createLoan(input: {
  name: string;
  direction: "lent" | "borrowed";
  principal: number;
  due_date?: string | null;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 80);
  if (!name) return fail("Escribe un nombre para el préstamo.");
  if (input.direction !== "lent" && input.direction !== "borrowed") {
    return fail("Dirección de préstamo inválida.");
  }
  const principal = toNumber(input.principal);
  if (principal <= 0) return fail("El monto debe ser mayor que cero.");
  if (input.due_date && !isDate(input.due_date)) return fail("Fecha límite inválida.");

  const { error } = await supabase.from("loans").insert({
    user_id: user.id,
    name,
    direction: input.direction,
    principal,
    due_date: input.due_date || null,
    note: text(input.note),
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Préstamo registrado.");
}

export async function updateLoan(input: {
  id: string;
  name: string;
  direction: "lent" | "borrowed";
  principal: number;
  due_date?: string | null;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 80);
  const principal = toNumber(input.principal);
  if (!name) return fail("Escribe un nombre para el préstamo.");
  if (principal <= 0) return fail("El monto debe ser mayor que cero.");
  if (input.due_date && !isDate(input.due_date)) return fail("Fecha límite inválida.");

  const { data, error } = await supabase
    .from("loans")
    .update({
      name,
      direction: input.direction,
      principal,
      due_date: input.due_date || null,
      note: text(input.note),
    })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Préstamo no encontrado.");
  refresh();
  return ok("Préstamo actualizado.");
}

export async function deleteLoan(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("loans")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Préstamo eliminado.");
}

export async function addLoanPayment(input: {
  loan_id: string;
  amount: number;
  date: string;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const amount = toNumber(input.amount);
  if (amount <= 0) return fail("El monto debe ser mayor que cero.");
  if (!isDate(input.date)) return fail("Fecha inválida.");

  const { data: loan } = await supabase
    .from("loans")
    .select("id")
    .eq("id", input.loan_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!loan) return fail("Préstamo no encontrado.");

  const { error } = await supabase.from("loan_payments").insert({
    user_id: user.id,
    loan_id: input.loan_id,
    amount,
    date: input.date,
    note: text(input.note),
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Abono registrado.");
}

export async function deleteLoanPayment(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("loan_payments")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Abono eliminado.");
}

/* ------------------------------- Movimientos ------------------------------ */

interface TransactionInput {
  type: string;
  amount: number;
  date: string;
  account_id?: string | null;
  to_account_id?: string | null;
  credit_card_id?: string | null;
  category_id?: string | null;
  note?: string | null;
  is_recurring?: boolean;
}

interface NormalizedTransaction {
  type: (typeof TRANSACTION_TYPES)[number];
  amount: number;
  date: string;
  account_id: string | null;
  to_account_id: string | null;
  credit_card_id: string | null;
  category_id: string | null;
  note: string | null;
  is_recurring: boolean;
}

function normalizeTransaction(
  input: TransactionInput
): { data: NormalizedTransaction } | { error: string } {
  if (!TRANSACTION_TYPES.includes(input.type as (typeof TRANSACTION_TYPES)[number])) {
    return { error: "Tipo de movimiento inválido." };
  }
  const type = input.type as NormalizedTransaction["type"];
  const amount = toNumber(input.amount);
  if (amount <= 0) return { error: "El monto debe ser mayor que cero." };
  if (!isDate(input.date)) return { error: "Fecha inválida." };

  let accountId = input.account_id || null;
  let toAccountId = input.to_account_id || null;
  let cardId = input.credit_card_id || null;
  const categoryId = input.category_id || null;

  if (type === "income" || type === "expense") {
    if (!accountId) return { error: "Selecciona una cuenta." };
    if (!categoryId) return { error: "Selecciona una categoría." };
    toAccountId = null;
    cardId = null;
  }

  if (type === "purchase") {
    if (!categoryId) return { error: "Selecciona una categoría." };
    if (accountId && cardId) {
      return { error: "Elige una cuenta o una tarjeta, no ambas." };
    }
    if (!accountId && !cardId) {
      return { error: "Selecciona la cuenta o tarjeta con la que pagaste." };
    }
    if (cardId) accountId = null;
    toAccountId = null;
  }

  if (type === "transfer") {
    if (!accountId && !toAccountId && !cardId) {
      return { error: "Selecciona el origen y el destino de la transferencia." };
    }
    if (toAccountId && cardId) {
      return { error: "Una transferencia no puede tener dos destinos." };
    }
    if (toAccountId && !accountId) {
      // Entrada externa (por ejemplo, retiro de la banca de trading): válida.
    } else if (cardId && !accountId) {
      return { error: "Selecciona la cuenta desde la que pagas la tarjeta." };
    }
    if (accountId && toAccountId && accountId === toAccountId) {
      return { error: "Las cuentas deben ser distintas." };
    }
  }

  return {
    data: {
      type,
      amount,
      date: input.date,
      account_id: accountId,
      to_account_id: toAccountId,
      credit_card_id: cardId,
      category_id: type === "transfer" ? null : categoryId,
      note: text(input.note),
      is_recurring: Boolean(input.is_recurring),
    },
  };
}

export async function createTransaction(input: TransactionInput): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const normalized = normalizeTransaction(input);
  if ("error" in normalized) return fail(normalized.error);

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    ...normalized.data,
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Movimiento registrado.");
}

export async function updateTransaction(
  id: string,
  input: TransactionInput
): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  if (!UUID_RE.test(id)) return fail("Movimiento inválido.");
  const normalized = normalizeTransaction(input);
  if ("error" in normalized) return fail(normalized.error);

  const { data: existing } = await supabase
    .from("transactions")
    .select("origin")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return fail("Movimiento no encontrado.");
  if (existing.origin !== "manual") {
    return fail(
      "Este movimiento está vinculado a trading o a un pago de tarjeta. Gestiónalo desde su módulo."
    );
  }

  const { data, error } = await supabase
    .from("transactions")
    .update(normalized.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Movimiento no encontrado.");
  refresh();
  return ok("Movimiento actualizado.");
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { data: existing } = await supabase
    .from("transactions")
    .select("origin")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return fail("Movimiento no encontrado.");
  if (existing.origin === "trading") {
    return fail(
      "Esta transferencia pertenece a la banca de trading. Elimínala desde Trading → Transferencias."
    );
  }
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Movimiento eliminado.");
}

/* --------------------------- Trading / Parlays --------------------------- */

export async function saveTradingSettings(initial_bankroll: number): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const value = toNumber(initial_bankroll);
  if (value < 0) return fail("La banca inicial no puede ser negativa.");

  const { error } = await supabase.from("trading_settings").upsert(
    {
      user_id: user.id,
      initial_bankroll: value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Banca inicial actualizada.");
}

export async function createTradingOperation(input: {
  date: string;
  kind: "trading" | "parlay";
  description?: string;
  stake: number;
  pnl: number;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  if (!isDate(input.date)) return fail("Fecha inválida.");
  if (input.kind !== "trading" && input.kind !== "parlay") {
    return fail("Tipo de operación inválido.");
  }
  const stake = toNumber(input.stake);
  const pnl = toNumber(input.pnl);
  if (stake < 0) return fail("El stake no puede ser negativo.");
  if (pnl === 0 && stake === 0) return fail("Ingresa un resultado o un stake.");

  const { error } = await supabase.from("trading_operations").insert({
    user_id: user.id,
    date: input.date,
    kind: input.kind,
    description: text(input.description, 200),
    stake,
    pnl,
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Operación registrada.");
}

export async function updateTradingOperation(input: {
  id: string;
  date: string;
  kind: "trading" | "parlay";
  description?: string;
  stake: number;
  pnl: number;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  if (!isDate(input.date)) return fail("Fecha inválida.");
  const stake = toNumber(input.stake);
  const pnl = toNumber(input.pnl);
  if (stake < 0) return fail("El stake no puede ser negativo.");

  const { data, error } = await supabase
    .from("trading_operations")
    .update({
      date: input.date,
      kind: input.kind,
      description: text(input.description, 200),
      stake,
      pnl,
    })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Operación no encontrada.");
  refresh();
  return ok("Operación actualizada.");
}

export async function deleteTradingOperation(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("trading_operations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Operación eliminada.");
}

export async function transferTradingFunds(input: {
  direction: "to_main" | "from_main";
  amount: number;
  account_id: string;
  date: string;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  if (input.direction !== "to_main" && input.direction !== "from_main") {
    return fail("Dirección de transferencia inválida.");
  }
  const amount = toNumber(input.amount);
  if (amount <= 0) return fail("El monto debe ser mayor que cero.");
  if (!isDate(input.date)) return fail("Fecha inválida.");
  if (!UUID_RE.test(input.account_id)) return fail("Cuenta inválida.");

  const { data: account } = await supabase
    .from("accounts")
    .select("id, name")
    .eq("id", input.account_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!account) return fail("Cuenta no encontrada.");

  if (input.direction === "to_main") {
    const [{ data: settings }, { data: ops }, { data: transfers }] = await Promise.all([
      supabase.from("trading_settings").select("initial_bankroll").eq("user_id", user.id).maybeSingle(),
      supabase.from("trading_operations").select("pnl").eq("user_id", user.id),
      supabase.from("trading_transfers").select("direction, amount").eq("user_id", user.id),
    ]);

    const bankroll =
      Number(settings?.initial_bankroll ?? 0) +
      (ops ?? []).reduce((sum, op) => sum + Number(op.pnl ?? 0), 0) +
      (transfers ?? []).filter((t) => t.direction === "from_main").reduce((sum, t) => sum + Number(t.amount ?? 0), 0) -
      (transfers ?? []).filter((t) => t.direction === "to_main").reduce((sum, t) => sum + Number(t.amount ?? 0), 0);

    if (amount > bankroll + 0.009) {
      return fail("El monto excede la banca actual de trading.");
    }
  }

  const isWithdrawal = input.direction === "to_main";
  const note =
    text(input.note) ||
    (isWithdrawal ? "Retiro de banca Trading a cuenta principal" : "Aporte a banca Trading");

  const { data: tx, error: txError } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      type: "transfer",
      amount,
      date: input.date,
      account_id: isWithdrawal ? null : input.account_id,
      to_account_id: isWithdrawal ? input.account_id : null,
      note,
      origin: "trading",
    })
    .select("id")
    .single();

  if (txError) return fail(dbError(txError.message));

  const { error } = await supabase.from("trading_transfers").insert({
    user_id: user.id,
    direction: input.direction,
    amount,
    account_id: input.account_id,
    transaction_id: tx.id,
    date: input.date,
    note,
  });

  if (error) {
    await supabase.from("transactions").delete().eq("id", tx.id).eq("user_id", user.id);
    return fail(dbError(error.message));
  }

  refresh();
  return ok(
    isWithdrawal
      ? "Retiro registrado en tu cuenta principal (sin contarse como ingreso)."
      : "Aporte enviado a la banca de trading (sin contarse como gasto)."
  );
}

export async function deleteTradingTransfer(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const { data: transfer } = await supabase
    .from("trading_transfers")
    .select("id, transaction_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!transfer) return fail("Transferencia no encontrada.");

  const { error } = await supabase
    .from("trading_transfers")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));

  if (transfer.transaction_id) {
    await supabase
      .from("transactions")
      .delete()
      .eq("id", transfer.transaction_id)
      .eq("user_id", user.id);
  }

  refresh();
  return ok("Transferencia eliminada.");
}

/* ------------------------------- Inversiones ------------------------------ */

export async function createAsset(input: {
  ticker: string;
  name: string;
  asset_type: "etf" | "stock" | "crypto";
  current_price: number;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const ticker = (input.ticker || "").trim().toUpperCase().slice(0, 12);
  const name = text(input.name, 80);
  if (!ticker) return fail("Escribe el ticker del activo.");
  if (!name) return fail("Escribe el nombre del activo.");
  if (!["etf", "stock", "crypto"].includes(input.asset_type)) {
    return fail("Tipo de activo inválido.");
  }
  const price = toNumber(input.current_price);
  if (price < 0) return fail("El precio no puede ser negativo.");

  const { error } = await supabase.from("investment_assets").insert({
    user_id: user.id,
    ticker,
    name,
    asset_type: input.asset_type,
    current_price: price,
    color: input.color || "#00C087",
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Activo agregado al portafolio.");
}

export async function updateAsset(input: {
  id: string;
  name: string;
  asset_type: "etf" | "stock" | "crypto";
  current_price: number;
  color?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 80);
  if (!name) return fail("Escribe el nombre del activo.");
  const price = toNumber(input.current_price);
  if (price < 0) return fail("El precio no puede ser negativo.");

  const { data, error } = await supabase
    .from("investment_assets")
    .update({
      name,
      asset_type: input.asset_type,
      current_price: price,
      color: input.color || "#00C087",
    })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Activo no encontrado.");
  refresh();
  return ok("Activo actualizado.");
}

export async function deleteAsset(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("investment_assets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Activo eliminado del portafolio.");
}

export async function createInvestmentTransaction(input: {
  asset_id: string;
  type: "buy" | "sell" | "dividend";
  shares: number;
  price: number;
  date: string;
  note?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  if (!isDate(input.date)) return fail("Fecha inválida.");
  if (!["buy", "sell", "dividend"].includes(input.type)) {
    return fail("Tipo de operación inválida.");
  }
  const shares = toNumber(input.shares);
  const price = toNumber(input.price);
  if (shares <= 0) return fail("Las participaciones deben ser mayores que cero.");
  if (price < 0) return fail("El precio no puede ser negativo.");

  const { data: asset } = await supabase
    .from("investment_assets")
    .select("id, current_price")
    .eq("id", input.asset_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!asset) return fail("Activo no encontrado.");

  if (input.type === "sell") {
    const { data: txs } = await supabase
      .from("investment_transactions")
      .select("type, shares")
      .eq("user_id", user.id)
      .eq("asset_id", input.asset_id);

    const held = (txs ?? []).reduce((sum, tx) => {
      if (tx.type === "sell") return sum - Number(tx.shares ?? 0);
      return sum + Number(tx.shares ?? 0);
    }, 0);

    if (shares > held + 0.000001) {
      return fail("No tienes suficientes participaciones para vender.");
    }
  }

  const { error } = await supabase.from("investment_transactions").insert({
    user_id: user.id,
    asset_id: input.asset_id,
    type: input.type,
    shares,
    price,
    date: input.date,
    note: text(input.note),
  });

  if (error) return fail(dbError(error.message));

  if (
    (input.type === "buy" || input.type === "dividend") &&
    Number(asset.current_price ?? 0) <= 0 &&
    price > 0
  ) {
    await supabase
      .from("investment_assets")
      .update({ current_price: price })
      .eq("id", input.asset_id)
      .eq("user_id", user.id);
  }

  refresh();
  return ok("Operación de inversión registrada.");
}

export async function deleteInvestmentTransaction(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("investment_transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Operación eliminada.");
}

export async function refreshInvestmentPrices(): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");

  const { data: assets } = await supabase
    .from("investment_assets")
    .select("id, ticker")
    .eq("user_id", user.id);

  if (!assets || assets.length === 0) return fail("No hay activos en el portafolio.");

  let updated = 0;
  const failed: string[] = [];

  await Promise.all(
    assets.map(async (asset) => {
      try {
        const ticker = encodeURIComponent(String(asset.ticker).toUpperCase());
        const response = await fetch(
          `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`,
          {
            headers: { "User-Agent": "Mozilla/5.0" },
            cache: "no-store",
            signal: AbortSignal.timeout(7000),
          }
        );
        if (!response.ok) throw new Error("Sin datos");
        const json = await response.json();
        const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
        if (typeof price !== "number" || !Number.isFinite(price)) {
          throw new Error("Precio inválido");
        }
        const { error } = await supabase
          .from("investment_assets")
          .update({ current_price: price })
          .eq("id", asset.id)
          .eq("user_id", user.id);
        if (error) throw error;
        updated += 1;
      } catch {
        failed.push(String(asset.ticker));
      }
    })
  );

  refresh();

  if (updated === 0) {
    return fail(
      "No se pudieron obtener precios automáticamente. Puedes actualizar cada ticker manualmente."
    );
  }

  return ok(
    `Precios actualizados: ${updated}.${
      failed.length ? ` Sin datos para: ${failed.join(", ")}.` : ""
    }`
  );
}

/* ------------------------------- Presupuestos ------------------------------ */

export async function saveBudget(input: {
  category_id: string;
  month: string;
  amount_limit: number;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const month = normalizeMonth(input.month);
  if (!month) return fail("Mes inválido.");
  const limit = toNumber(input.amount_limit);
  if (limit <= 0) return fail("El límite debe ser mayor que cero.");

  const { data: category } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", input.category_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!category) return fail("Categoría no encontrada.");
  if (category.type !== "expense") return fail("Solo puedes presupuestar categorías de gasto.");

  const { error } = await supabase.from("budgets").upsert(
    {
      user_id: user.id,
      category_id: input.category_id,
      month,
      amount_limit: limit,
    },
    { onConflict: "user_id,category_id,month" }
  );

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Presupuesto guardado.");
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Presupuesto eliminado.");
}

/* --------------------------------- Metas --------------------------------- */

export async function createGoal(input: {
  name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string | null;
  color?: string;
  icon?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 80);
  if (!name) return fail("Escribe un nombre para la meta.");
  const target = toNumber(input.target_amount);
  const current = toNumber(input.current_amount);
  if (target <= 0) return fail("El monto objetivo debe ser mayor que cero.");
  if (current < 0) return fail("El monto actual no puede ser negativo.");
  if (input.target_date && !isDate(input.target_date)) return fail("Fecha inválida.");

  const { error } = await supabase.from("savings_goals").insert({
    user_id: user.id,
    name,
    target_amount: target,
    current_amount: current,
    target_date: input.target_date || null,
    color: input.color || "#00C087",
    icon: input.icon || "Target",
  });

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Meta creada.");
}

export async function updateGoal(input: {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string | null;
  color?: string;
  icon?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const name = text(input.name, 80);
  if (!name) return fail("Escribe un nombre para la meta.");
  const target = toNumber(input.target_amount);
  const current = toNumber(input.current_amount);
  if (target <= 0) return fail("El monto objetivo debe ser mayor que cero.");
  if (current < 0) return fail("El monto actual no puede ser negativo.");

  const { data, error } = await supabase
    .from("savings_goals")
    .update({
      name,
      target_amount: target,
      current_amount: current,
      target_date: input.target_date || null,
      color: input.color || "#00C087",
      icon: input.icon || "Target",
    })
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return fail(dbError(error.message));
  if (!data) return fail("Meta no encontrada.");
  refresh();
  return ok("Meta actualizada.");
}

export async function addToGoal(input: {
  id: string;
  amount: number;
}): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const amount = toNumber(input.amount);
  if (amount <= 0) return fail("Ingresa un monto mayor que cero.");

  const { data: goal } = await supabase
    .from("savings_goals")
    .select("current_amount")
    .eq("id", input.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!goal) return fail("Meta no encontrada.");

  const next = Math.max(Number(goal.current_amount ?? 0) + amount, 0);

  const { error } = await supabase
    .from("savings_goals")
    .update({ current_amount: next })
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Meta actualizada.");
}

export async function deleteGoal(id: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!user) return fail("Sesión expirada.");
  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok("Meta eliminada.");
}
