export type TransactionType = "income" | "expense" | "purchase" | "transfer";
export type CategoryType = "income" | "expense";
export type AccountKind = "cash" | "bank";
export type LoanDirection = "lent" | "borrowed";
export type TradingKind = "trading" | "parlay";
export type AssetType = "etf" | "stock" | "crypto";
export type InvestmentTxType = "buy" | "sell" | "dividend";

export interface Profile {
  id: string;
  full_name: string | null;
  currency: string;
  locale: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  created_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  kind: AccountKind;
  icon: string;
  color: string;
  initial_balance: number;
  is_archived: boolean;
  created_at: string;
}

export interface CreditCard {
  id: string;
  user_id: string;
  name: string;
  credit_limit: number;
  initial_balance: number;
  cutoff_day: number;
  payment_day: number;
  color: string;
  is_archived: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  date: string;
  account_id: string | null;
  to_account_id: string | null;
  credit_card_id: string | null;
  category_id: string | null;
  note: string | null;
  is_recurring: boolean;
  origin: "manual" | "trading" | "card_payment";
  created_at: string;
}

export interface Loan {
  id: string;
  user_id: string;
  name: string;
  direction: LoanDirection;
  principal: number;
  due_date: string | null;
  note: string | null;
  created_at: string;
}

export interface LoanPayment {
  id: string;
  user_id: string;
  loan_id: string;
  amount: number;
  date: string;
  note: string | null;
  created_at: string;
}

export interface TradingSettings {
  user_id: string;
  initial_bankroll: number;
  created_at: string;
  updated_at: string;
}

export interface TradingOperation {
  id: string;
  user_id: string;
  date: string;
  kind: TradingKind;
  description: string | null;
  stake: number;
  pnl: number;
  created_at: string;
}

export interface TradingTransfer {
  id: string;
  user_id: string;
  direction: "to_main" | "from_main";
  amount: number;
  account_id: string | null;
  date: string;
  note: string | null;
  created_at: string;
}

export interface InvestmentAsset {
  id: string;
  user_id: string;
  ticker: string;
  name: string;
  asset_type: AssetType;
  current_price: number;
  color: string;
  created_at: string;
}

export interface InvestmentTransaction {
  id: string;
  user_id: string;
  asset_id: string;
  type: InvestmentTxType;
  shares: number;
  price: number;
  date: string;
  note: string | null;
  created_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  month: string;
  amount_limit: number;
  created_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
}

/* ----------------------------- Computed types ----------------------------- */

export interface AccountWithBalance extends Account {
  balance: number;
}

export interface CardWithBalance extends CreditCard {
  used_amount: number;
  available_credit: number;
}

export interface LoanWithProgress extends Loan {
  paid: number;
  pending: number;
  progress: number;
}

export interface AssetPosition extends InvestmentAsset {
  shares: number;
  cost_basis: number;
  avg_cost: number;
  market_value: number;
  unrealized: number;
  unrealized_pct: number;
  realized: number;
  dividends: number;
  weight: number;
}

export interface SerializedOption {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  kind?: string;
  type?: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

export interface QuickAddData {
  accounts: Account[];
  categories: Category[];
  cards: CreditCard[];
}
