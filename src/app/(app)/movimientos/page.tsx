import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Account, Category, CreditCard, Transaction } from "@/lib/types";
import { MovementsClient } from "./movements-client";

export const metadata: Metadata = { title: "Movimientos" };
export const dynamic = "force-dynamic";

export default async function MovementsPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const [accountsResult, categoriesResult, cardsResult, transactionsResult] =
    await Promise.all([
      supabase.from("accounts").select("*").eq("user_id", user.id).order("name"),
      supabase.from("categories").select("*").eq("user_id", user.id).order("name"),
      supabase.from("credit_cards").select("*").eq("user_id", user.id).order("name"),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
    ]);

  return (
    <MovementsClient
      accounts={(accountsResult.data ?? []) as Account[]}
      categories={(categoriesResult.data ?? []) as Category[]}
      cards={(cardsResult.data ?? []) as CreditCard[]}
      transactions={(transactionsResult.data ?? []) as Transaction[]}
    />
  );
}
