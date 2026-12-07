import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InvestmentAsset, InvestmentTransaction } from "@/lib/types";
import { InvestmentsClient } from "./investments-client";

export const metadata: Metadata = { title: "Inversiones" };
export const dynamic = "force-dynamic";

export default async function InvestmentsPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const [assetsResult, transactionsResult] = await Promise.all([
    supabase
      .from("investment_assets")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at"),
    supabase
      .from("investment_transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false }),
  ]);

  return (
    <InvestmentsClient
      assets={(assetsResult.data ?? []) as InvestmentAsset[]}
      transactions={(transactionsResult.data ?? []) as InvestmentTransaction[]}
    />
  );
}
