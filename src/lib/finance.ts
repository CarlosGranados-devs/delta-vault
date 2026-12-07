import type {
  Account,
  AccountWithBalance,
  AssetPosition,
  Budget,
  CardWithBalance,
  Category,
  CreditCard,
  InvestmentAsset,
  InvestmentTransaction,
  Loan,
  LoanPayment,
  LoanWithProgress,
  SavingsGoal,
  TradingOperation,
  TradingSettings,
  TradingTransfer,
  Transaction,
} from "./types";
import {
  addMonthsToKey,
  daysInMonth,
  inMonth,
  monthKey,
  monthLabel,
  nextOccurrence,
  pct,
} from "./utils";

/* ------------------------------ Cuentas ------------------------------ */

export function computeAccountBalances(
  accounts: Account[],
  transactions: Transaction[]
): AccountWithBalance[] {
  return accounts.map((account) => {
    let balance = Number(account.initial_balance ?? 0);

    for (const tx of transactions) {
      const amount = Number(tx.amount ?? 0);
      if (tx.type === "income" && tx.account_id === account.id) {
        balance += amount;
      } else if (
        (tx.type === "expense" || tx.type === "purchase") &&
        tx.account_id === account.id &&
        !tx.credit_card_id
      ) {
        balance -= amount;
      } else if (tx.type === "transfer") {
        if (tx.account_id === account.id) balance -= amount;
        if (tx.to_account_id === account.id) balance += amount;
      }
    }

    return { ...account, balance };
  });
}

export function liquidityTotals(accounts: AccountWithBalance[]) {
  const active = accounts.filter((account) => !account.is_archived);
  const cash = active
    .filter((account) => account.kind === "cash")
    .reduce((sum, account) => sum + account.balance, 0);
  const digital = active
    .filter((account) => account.kind === "bank")
    .reduce((sum, account) => sum + account.balance, 0);
  return { cash, digital, total: cash + digital };
}

/* --------------------------- Tarjetas de crédito --------------------------- */

export function computeCardBalances(
  cards: CreditCard[],
  transactions: Transaction[]
): CardWithBalance[] {
  return cards.map((card) => {
    let used = Number(card.initial_balance ?? 0);
    for (const tx of transactions) {
      if (tx.credit_card_id !== card.id) continue;
      if (tx.type === "expense" || tx.type === "purchase") {
        used += Number(tx.amount ?? 0);
      } else if (tx.type === "transfer") {
        used -= Number(tx.amount ?? 0);
      }
    }
    return {
      ...card,
      used_amount: used,
      available_credit: Number(card.credit_limit ?? 0) - used,
    };
  });
}

export function upcomingCardEvents(cards: CardWithBalance[], days = 7) {
  const events: Array<{
    card: CardWithBalance;
    type: "cutoff" | "payment";
    daysLeft: number;
    date: Date;
  }> = [];

  for (const card of cards.filter((item) => !item.is_archived)) {
    const cutoff = nextOccurrence(card.cutoff_day);
    const payment = nextOccurrence(card.payment_day);
    if (cutoff.days <= days) {
      events.push({
        card,
        type: "cutoff",
        daysLeft: cutoff.days,
        date: cutoff.date,
      });
    }
    if (payment.days <= days) {
      events.push({
        card,
        type: "payment",
        daysLeft: payment.days,
        date: payment.date,
      });
    }
  }

  return events.sort((a, b) => a.daysLeft - b.daysLeft);
}

/* ------------------------------ Movimientos ------------------------------ */

export function transactionInMonth(tx: Transaction, month: string) {
  return inMonth(tx.date, month);
}

export function monthFlow(transactions: Transaction[], month: string) {
  let income = 0;
  let expenses = 0;
  for (const tx of transactions) {
    if (!inMonth(tx.date, month)) continue;
    const amount = Number(tx.amount ?? 0);
    if (tx.type === "income") income += amount;
    else if (tx.type === "expense" || tx.type === "purchase") expenses += amount;
  }
  const savings = income - expenses;
  return {
    income,
    expenses,
    savings,
    savingsRate: income > 0 ? (savings / income) * 100 : 0,
  };
}

export function monthlyFlowSeries(transactions: Transaction[], count = 6) {
  const months: string[] = [];
  const current = monthKey();
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(addMonthsToKey(current, -i));
  }
  return months.map((month) => {
    const flow = monthFlow(transactions, month);
    const [year, monthNumber] = month.split("-").map(Number);
    const label = new Intl.DateTimeFormat("es-SV", { month: "short" })
      .format(new Date(year, monthNumber - 1, 1))
      .replace(".", "");
    return {
      month,
      label: label.charAt(0).toUpperCase() + label.slice(1),
      income: flow.income,
      expenses: flow.expenses,
      savings: flow.savings,
    };
  });
}

export function expensesByCategory(
  transactions: Transaction[],
  month: string,
  categories: Category[]
) {
  const map = new Map<string, number>();
  for (const tx of transactions) {
    if (!inMonth(tx.date, month)) continue;
    if (tx.type !== "expense" && tx.type !== "purchase") continue;
    const key = tx.category_id ?? "uncategorized";
    map.set(key, (map.get(key) ?? 0) + Number(tx.amount ?? 0));
  }

  return Array.from(map.entries())
    .map(([id, total]) => {
      const category = categories.find((item) => item.id === id);
      return {
        id,
        name: category?.name ?? "Sin categoría",
        color: category?.color ?? "#64748B",
        total,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function monthlyRecurringTotal(transactions: Transaction[], month: string) {
  return transactions
    .filter(
      (tx) =>
        inMonth(tx.date, month) &&
        tx.is_recurring &&
        (tx.type === "expense" || tx.type === "purchase")
    )
    .reduce((sum, tx) => sum + Number(tx.amount ?? 0), 0);
}

export function sortTransactions(transactions: Transaction[]) {
  return [...transactions].sort((a, b) => {
    if (a.date === b.date) {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    return a.date < b.date ? 1 : -1;
  });
}

export function recentTransactions(transactions: Transaction[], limit = 6) {
  return sortTransactions(transactions).slice(0, limit);
}

/* ------------------------------- Préstamos ------------------------------- */

export function computeLoans(
  loans: Loan[],
  payments: LoanPayment[]
): LoanWithProgress[] {
  return loans.map((loan) => {
    const paid = payments
      .filter((payment) => payment.loan_id === loan.id)
      .reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0);
    const principal = Number(loan.principal ?? 0);
    return {
      ...loan,
      paid,
      pending: Math.max(principal - paid, 0),
      progress: principal > 0 ? Math.min((paid / principal) * 100, 100) : 0,
    };
  });
}

export function loanTotals(loans: LoanWithProgress[]) {
  const lent = loans
    .filter((loan) => loan.direction === "lent")
    .reduce((sum, loan) => sum + loan.pending, 0);
  const borrowed = loans
    .filter((loan) => loan.direction === "borrowed")
    .reduce((sum, loan) => sum + loan.pending, 0);
  return { lent, borrowed };
}

/* --------------------------- Trading / Parlays --------------------------- */

export function computeTrading(
  settings: TradingSettings | null,
  operations: TradingOperation[],
  transfers: TradingTransfer[],
  month: string
) {
  const initial = Number(settings?.initial_bankroll ?? 0);
  const totalPnl = operations.reduce((sum, op) => sum + Number(op.pnl ?? 0), 0);
  const deposits = transfers
    .filter((transfer) => transfer.direction === "from_main")
    .reduce((sum, transfer) => sum + Number(transfer.amount ?? 0), 0);
  const withdrawals = transfers
    .filter((transfer) => transfer.direction === "to_main")
    .reduce((sum, transfer) => sum + Number(transfer.amount ?? 0), 0);

  const bankroll = initial + totalPnl + deposits - withdrawals;

  const monthOps = operations.filter((op) => inMonth(op.date, month));
  const monthPnl = monthOps.reduce((sum, op) => sum + Number(op.pnl ?? 0), 0);

  const byDay = new Map<string, { pnl: number; operations: TradingOperation[] }>();
  for (const op of monthOps) {
    const existing = byDay.get(op.date) ?? { pnl: 0, operations: [] };
    existing.pnl += Number(op.pnl ?? 0);
    existing.operations.push(op);
    byDay.set(op.date, existing);
  }

  const activeDays = byDay.size;
  const greenDays = Array.from(byDay.values()).filter((day) => day.pnl > 0).length;
  const redDays = Array.from(byDay.values()).filter((day) => day.pnl < 0).length;

  const sortedDays = Array.from(byDay.entries())
    .map(([date, data]) => ({ date, pnl: data.pnl }))
    .sort((a, b) => b.pnl - a.pnl);

  const bestDay = sortedDays[0] ?? null;
  const worstDay = sortedDays.length ? sortedDays[sortedDays.length - 1] : null;

  let cumulative = 0;
  const dailySeries = Array.from({ length: daysInMonth(month) }, (_, index) => {
    const day = `${month}-${`${index + 1}`.padStart(2, "0")}`;
    cumulative += byDay.get(day)?.pnl ?? 0;
    return { day: index + 1, date: day, pnl: byDay.get(day)?.pnl ?? 0, cumulative };
  });

  return {
    initial,
    totalPnl,
    deposits,
    withdrawals,
    bankroll,
    monthPnl,
    byDay,
    activeDays,
    greenDays,
    redDays,
    winRate: activeDays > 0 ? (greenDays / activeDays) * 100 : 0,
    bestDay,
    worstDay,
    dailySeries,
    monthOps: [...monthOps].sort((a, b) => {
      if (a.date === b.date) {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return a.date < b.date ? 1 : -1;
    }),
    monthLabel: monthLabel(month, { long: true }),
  };
}

/* ------------------------------ Inversiones ------------------------------ */

export function computePortfolio(
  assets: InvestmentAsset[],
  transactions: InvestmentTransaction[]
) {
  const positions: AssetPosition[] = assets.map((asset) => {
    const assetTxs = transactions
      .filter((tx) => tx.asset_id === asset.id)
      .sort((a, b) => {
        if (a.date === b.date) {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        return a.date < b.date ? -1 : 1;
      });

    let shares = 0;
    let costBasis = 0;
    let realized = 0;
    let dividends = 0;

    for (const tx of assetTxs) {
      const txShares = Number(tx.shares ?? 0);
      const price = Number(tx.price ?? 0);

      if (tx.type === "buy") {
        shares += txShares;
        costBasis += txShares * price;
      } else if (tx.type === "dividend") {
        shares += txShares;
        costBasis += txShares * price;
        dividends += txShares * price;
      } else if (tx.type === "sell") {
        const sellShares = Math.min(txShares, shares);
        const avgCost = shares > 0 ? costBasis / shares : 0;
        const basis = sellShares * avgCost;
        shares = Math.max(shares - sellShares, 0);
        costBasis = Math.max(costBasis - basis, 0);
        realized += sellShares * price - basis;
      }
    }

    const currentPrice = Number(asset.current_price ?? 0);
    const effectivePrice =
      currentPrice > 0 ? currentPrice : shares > 0 ? costBasis / shares : 0;
    const marketValue = shares * effectivePrice;
    const unrealized = marketValue - costBasis;

    return {
      ...asset,
      shares,
      cost_basis: costBasis,
      avg_cost: shares > 0 ? costBasis / shares : 0,
      market_value: marketValue,
      unrealized,
      unrealized_pct: costBasis > 0 ? (unrealized / costBasis) * 100 : 0,
      realized,
      dividends,
      weight: 0,
    };
  });

  const totalValue = positions.reduce((sum, item) => sum + item.market_value, 0);
  const totalCost = positions.reduce((sum, item) => sum + item.cost_basis, 0);
  const totalUnrealized = totalValue - totalCost;
  const totalRealized = positions.reduce((sum, item) => sum + item.realized, 0);
  const totalDividends = positions.reduce((sum, item) => sum + item.dividends, 0);

  for (const position of positions) {
    position.weight = totalValue > 0
      ? pct(position.market_value, totalValue)
      : pct(position.cost_basis, totalCost);
  }

  return {
    positions: positions.sort((a, b) => b.market_value - a.market_value),
    totalValue,
    totalCost,
    totalUnrealized,
    totalPnlPct: totalCost > 0 ? (totalUnrealized / totalCost) * 100 : 0,
    totalRealized,
    totalDividends,
  };
}

/* ------------------------------- Presupuestos ------------------------------ */

export function spentByCategory(
  transactions: Transaction[],
  categoryId: string,
  month: string
) {
  return transactions
    .filter(
      (tx) =>
        inMonth(tx.date, month) &&
        (tx.type === "expense" || tx.type === "purchase") &&
        tx.category_id === categoryId
    )
    .reduce((sum, tx) => sum + Number(tx.amount ?? 0), 0);
}

export function budgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  month: string
) {
  return budgets
    .filter((budget) => budget.month.slice(0, 7) === month)
    .map((budget) => {
      const category = categories.find((item) => item.id === budget.category_id);
      const spent = spentByCategory(transactions, budget.category_id, month);
      const limit = Number(budget.amount_limit ?? 0);
      const progress = limit > 0 ? (spent / limit) * 100 : 0;
      return {
        ...budget,
        categoryName: category?.name ?? "Categoría",
        color: category?.color ?? "#64748B",
        spent,
        limit,
        remaining: limit - spent,
        progress,
        status: progress >= 100 ? "danger" : progress >= 75 ? "warning" : "safe",
      } as const;
    })
    .sort((a, b) => b.progress - a.progress);
}

export function goalProgress(goals: SavingsGoal[]) {
  return goals.map((goal) => {
    const current = Number(goal.current_amount ?? 0);
    const target = Number(goal.target_amount ?? 0);
    return {
      ...goal,
      progress: target > 0 ? Math.min((current / target) * 100, 100) : 0,
      remaining: Math.max(target - current, 0),
      completed: current >= target,
    };
  });
}
