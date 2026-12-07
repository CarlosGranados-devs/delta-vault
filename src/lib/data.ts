import { createClient } from "@/lib/supabase/server";
import type {
  Account,
  Category,
  CreditCard,
  QuickAddData,
} from "@/lib/types";

export async function getQuickAddData(userId: string): Promise<QuickAddData> {
  const supabase = await createClient();

  const [accountsResult, categoriesResult, cardsResult] = await Promise.all([
    supabase
      .from("accounts")
      .select("*")
      .eq("user_id", userId)
      .eq("is_archived", false)
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", userId)
      .order("type", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("credit_cards")
      .select("*")
      .eq("user_id", userId)
      .eq("is_archived", false)
      .order("created_at", { ascending: true }),
  ]);

  return {
    accounts: (accountsResult.data ?? []) as Account[],
    categories: (categoriesResult.data ?? []) as Category[],
    cards: (cardsResult.data ?? []) as CreditCard[],
  };
}
