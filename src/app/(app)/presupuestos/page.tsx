import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  Budget,
  Category,
  SavingsGoal,
  Transaction,
} from "@/lib/types";
import { monthKey } from "@/lib/utils";
import { BudgetsClient } from "./budgets-client";

export const metadata: Metadata = { title: "Presupuestos y Metas" };
export const dynamic = "force-dynamic";

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const rawMonth = typeof params.month === "string" ? params.month : "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : monthKey();
  const supabase = await createClient();

  const [budgetsResult, categoriesResult, transactionsResult, goalsResult] =
    await Promise.all([
      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", user.id)
        .eq("month", `${month}-01`),
      supabase.from("categories").select("*").eq("user_id", user.id).order("name"),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
      supabase
        .from("savings_goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  return (
    <BudgetsClient
      month={month}
      budgets={(budgetsResult.data ?? []) as Budget[]}
      categories={(categoriesResult.data ?? []) as Category[]}
      transactions={(transactionsResult.data ?? []) as Transaction[]}
      goals={(goalsResult.data ?? []) as SavingsGoal[]}
    />
  );
}
