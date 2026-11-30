import type { Category, PeriodMode, Transaction, Wallet } from '../types/finance';

export interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

/**
 * Lấy khoảng thời gian Tuần (Thứ 2 -> Chủ nhật) theo offsetWeeks (0 = tuần này, -1 = tuần trước).
 */
export function getWeekRange(referenceDate: Date = new Date(), offsetWeeks = 0): DateRange {
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + offsetWeeks * 7
  );
  const day = base.getDay(); // 0 = CN, 1 = T2 ...
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMonday, 0, 0, 0, 0);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);

  const fmt = (d: Date) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  return {
    start,
    end,
    label: `Tuần ${fmt(start)} – ${fmt(end)}`,
  };
}

/**
 * Lấy khoảng thời gian Tháng theo offsetMonths (0 = tháng này, -1 = tháng trước).
 */
export function getMonthRange(referenceDate: Date = new Date(), offsetMonths = 0): DateRange {
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + offsetMonths,
    1,
    0,
    0,
    0,
    0
  );
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
  return {
    start,
    end,
    label: `Tháng ${String(start.getMonth() + 1).padStart(2, '0')}/${start.getFullYear()}`,
  };
}

export function getPeriodRange(
  mode: PeriodMode,
  referenceDate: Date = new Date(),
  offset = 0
): DateRange {
  return mode === 'week'
    ? getWeekRange(referenceDate, offset)
    : getMonthRange(referenceDate, offset);
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  start: Date,
  end: Date
): Transaction[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  return transactions
    .filter((t) => {
      if (t.deleted_at) return false;
      const ms = Date.parse(t.occurred_at);
      return !Number.isNaN(ms) && ms >= startMs && ms <= endMs;
    })
    .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at));
}

export interface CategoryBreakdown {
  categoryId: string;
  name: string;
  color: string;
  total: number;
  percent: number;
}

export interface PeriodSummary {
  totalIncome: number;
  totalExpense: number;
  net: number;
  expenseByCategory: CategoryBreakdown[];
}

export function computePeriodSummary(
  transactions: Transaction[],
  categories: Category[]
): PeriodSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  const catTotals = new Map<string, number>();

  for (const t of transactions) {
    if (t.deleted_at) continue;
    if (t.type === 'income') {
      totalIncome += t.amount;
    } else if (t.type === 'expense') {
      totalExpense += t.amount;
      const cid = t.category_id ?? 'cat-other-exp';
      catTotals.set(cid, (catTotals.get(cid) ?? 0) + t.amount);
    }
  }

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const expenseByCategory: CategoryBreakdown[] = Array.from(catTotals.entries())
    .map(([categoryId, total]) => {
      const cat = catMap.get(categoryId);
      return {
        categoryId,
        name: cat?.name ?? 'Khác',
        color: cat?.color ?? '#57534E',
        total,
        percent: totalExpense > 0 ? Math.round((total / totalExpense) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  return {
    totalIncome,
    totalExpense,
    net: totalIncome - totalExpense,
    expenseByCategory,
  };
}

export function computeWalletBalance(wallet: Wallet, transactions: Transaction[]): number {
  let balance = wallet.initial_balance;
  for (const t of transactions) {
    if (t.deleted_at) continue;
    if (t.type === 'income' && t.wallet_id === wallet.id) {
      balance += t.amount;
    } else if (t.type === 'expense' && t.wallet_id === wallet.id) {
      balance -= t.amount;
    } else if (t.type === 'transfer') {
      if (t.wallet_id === wallet.id) balance -= t.amount;
      if (t.to_wallet_id === wallet.id) balance += t.amount;
    }
  }
  return balance;
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}
