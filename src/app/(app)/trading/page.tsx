import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  Account,
  TradingOperation,
  TradingSettings,
  TradingTransfer,
} from "@/lib/types";
import { monthKey } from "@/lib/utils";
import { TradingClient } from "./trading-client";

export const metadata: Metadata = { title: "Trading y Parlays" };
export const dynamic = "force-dynamic";

export default async function TradingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const rawMonth = typeof params.month === "string" ? params.month : "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : monthKey();
  const supabase = await createClient();

  const [settingsResult, operationsResult, transfersResult, accountsResult] =
    await Promise.all([
      supabase
        .from("trading_settings")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("trading_operations")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
      supabase
        .from("trading_transfers")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
      supabase.from("accounts").select("*").eq("user_id", user.id).order("name"),
    ]);

  return (
    <TradingClient
      initialMonth={month}
      settings={(settingsResult.data ?? null) as TradingSettings | null}
      operations={(operationsResult.data ?? []) as TradingOperation[]}
      transfers={(transfersResult.data ?? []) as TradingTransfer[]}
      accounts={(accountsResult.data ?? []) as Account[]}
    />
  );
}
