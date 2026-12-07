import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  Account,
  CreditCard,
  Loan,
  LoanPayment,
  Transaction,
} from "@/lib/types";
import { AccountsClient } from "./accounts-client";

export const metadata: Metadata = { title: "Cuentas y Tarjetas" };
export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const [accounts, cards, transactions, loans, payments] = await Promise.all([
    supabase.from("accounts").select("*").eq("user_id", user.id).order("created_at"),
    supabase
      .from("credit_cards")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("created_at"),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false }),
    supabase.from("loans").select("*").eq("user_id", user.id).order("created_at"),
    supabase
      .from("loan_payments")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false }),
  ]);

  return (
    <AccountsClient
      accounts={(accounts.data ?? []) as Account[]}
      cards={(cards.data ?? []) as CreditCard[]}
      transactions={(transactions.data ?? []) as Transaction[]}
      loans={(loans.data ?? []) as Loan[]}
      payments={(payments.data ?? []) as LoanPayment[]}
    />
  );
}
