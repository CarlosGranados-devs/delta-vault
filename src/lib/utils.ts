import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace(/\s/g, "").replace(/,/g, ".");
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function stripTime(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function todayISO() {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function monthKey(date: Date | string = new Date()): string {
  if (typeof date === "string") return date.slice(0, 7);
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}`;
}

export function monthStart(month: string): string {
  return `${month}-01`;
}

export function addMonthsToKey(month: string, delta: number): string {
  const [year, monthIndex] = month.split("-").map(Number);
  const date = new Date(year, monthIndex - 1 + delta, 1);
  return monthKey(date);
}

export function monthLabel(
  month: string,
  opts: { long?: boolean; locale?: string } = {}
): string {
  const [year, monthIndex] = month.split("-").map(Number);
  const date = new Date(year, monthIndex - 1, 1);
  return new Intl.DateTimeFormat(opts.locale ?? "es-SV", {
    month: opts.long ? "long" : "short",
    year: "numeric",
  }).format(date);
}

export function lastMonths(count: number, from: string = monthKey()): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    result.push(addMonthsToKey(from, -i));
  }
  return result;
}

export function daysInMonth(month: string): number {
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(year, monthIndex, 0).getDate();
}

export function nextOccurrence(day: number, from: Date = new Date()) {
  const today = stripTime(from);
  const clampedDay = Math.max(1, Math.min(31, day));
  const buildDate = (year: number, monthIndex: number) => {
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    return new Date(year, monthIndex, Math.min(clampedDay, lastDay));
  };

  let date = buildDate(today.getFullYear(), today.getMonth());
  if (date.getTime() < today.getTime()) {
    date = buildDate(today.getFullYear(), today.getMonth() + 1);
  }
  const diff = Math.round((date.getTime() - today.getTime()) / 86_400_000);
  return { days: diff, date };
}

export function formatMoney(
  value: number | null | undefined,
  currency = "USD",
  opts: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...opts,
  }).format(Number(value ?? 0));
}

export function formatSignedMoney(
  value: number | null | undefined,
  currency = "USD"
): string {
  const numeric = Number(value ?? 0);
  const sign = numeric > 0 ? "+" : numeric < 0 ? "−" : "";
  return `${sign}${formatMoney(Math.abs(numeric), currency)}`;
}

export function formatNumber(
  value: number | null | undefined,
  maximumFractionDigits = 2
): string {
  return new Intl.NumberFormat("es-SV", {
    maximumFractionDigits,
  }).format(Number(value ?? 0));
}

export function formatPrice(value: number | null | undefined): string {
  const numeric = Number(value ?? 0);
  const digits = numeric > 0 && numeric < 1 ? 4 : 2;
  return new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: numeric > 0 && numeric < 1 ? 6 : 2,
  }).format(numeric);
}

export function formatPercent(
  value: number | null | undefined,
  digits = 1
): string {
  return `${new Intl.NumberFormat("es-SV", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(Number(value ?? 0))}%`;
}

export function formatDate(
  value: string | Date | null | undefined,
  style: "short" | "long" | "day" = "short"
) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
  if (Number.isNaN(date.getTime())) return "—";
  if (style === "day") {
    return new Intl.DateTimeFormat("es-SV", { day: "2-digit" }).format(date);
  }
  return new Intl.DateTimeFormat("es-SV", {
    day: "2-digit",
    month: style === "long" ? "long" : "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-SV", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function initials(name: string | null | undefined) {
  if (!name) return "US";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function pct(part: number, total: number) {
  if (!total) return 0;
  return (part / total) * 100;
}

export function parseNumberInput(value: FormDataEntryValue | null): number {
  return toNumber(value, 0);
}

export function safeText(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function signedTone(value: number) {
  if (value > 0) return "text-emerald-500";
  if (value < 0) return "text-coral-500";
  return "text-muted-foreground";
}

export function monthRange(month: string): { start: string; end: string } {
  const [year, monthIndex] = month.split("-").map(Number);
  const start = `${month}-01`;
  const last = new Date(year, monthIndex, 0).getDate();
  const end = `${month}-${`${last}`.padStart(2, "0")}`;
  return { start, end };
}

export function inMonth(date: string, month: string) {
  return date.slice(0, 7) === month;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Ocurrió un error inesperado.";
}
