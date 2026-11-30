import { describe, expect, it } from 'vitest';
import {
  computePeriodSummary,
  computeWalletBalance,
  filterTransactionsByRange,
  getMonthRange,
  getWeekRange,
} from '../src/utils/periodAnalytics';
import { DEFAULT_CATEGORIES, type Transaction, type Wallet } from '../src/types/finance';

const makeWallet = (id: string, initial: number): Wallet => ({
  id,
  name: 'Ví test',
  type: 'cash',
  bank_name: null,
  account_last4: null,
  initial_balance: initial,
  color: '#0F766E',
  created_at: '2026-11-01T00:00:00.000Z',
  updated_at: '2026-11-01T00:00:00.000Z',
  deleted_at: null,
});

const makeTx = (
  partial: Partial<Transaction> & Pick<Transaction, 'id' | 'type' | 'amount' | 'wallet_id' | 'occurred_at'>
): Transaction => ({
  to_wallet_id: null,
  category_id: 'cat-food',
  note: null,
  location_address: null,
  latitude: null,
  longitude: null,
  created_at: partial.occurred_at,
  updated_at: partial.occurred_at,
  deleted_at: null,
  ...partial,
});

describe('periodAnalytics', () => {
  it('tính đúng số dư ví khi có thu, chi và chuyển khoản', () => {
    const cash = makeWallet('w-cash', 1_000_000);
    const bank = makeWallet('w-bank', 5_000_000);

    const txs: Transaction[] = [
      makeTx({ id: 't1', type: 'expense', amount: 150_000, wallet_id: 'w-cash', occurred_at: '2026-11-30T08:00:00.000Z' }),
      makeTx({ id: 't2', type: 'income', amount: 2_000_000, wallet_id: 'w-bank', category_id: 'cat-salary', occurred_at: '2026-11-30T09:00:00.000Z' }),
      makeTx({ id: 't3', type: 'transfer', amount: 500_000, wallet_id: 'w-bank', to_wallet_id: 'w-cash', category_id: null, occurred_at: '2026-11-30T10:00:00.000Z' }),
    ];

    expect(computeWalletBalance(cash, txs)).toBe(1_350_000);
    expect(computeWalletBalance(bank, txs)).toBe(6_500_000);
  });

  it('lọc đúng giao dịch theo Tuần và Tháng', () => {
    // 2026-11-30 là Thứ Hai
    const ref = new Date(2026, 10, 30);
    const week = getWeekRange(ref, 0);
    expect(week.start.getDate()).toBe(30);
    expect(week.end.getDate()).toBe(6);

    const month = getMonthRange(ref, 0);
    expect(month.start.getMonth()).toBe(10);
    expect(month.end.getDate()).toBe(30);

    const txs: Transaction[] = [
      makeTx({ id: 't1', type: 'expense', amount: 50_000, wallet_id: 'w1', occurred_at: new Date(2026, 10, 30, 12, 0).toISOString() }),
      makeTx({ id: 't2', type: 'expense', amount: 80_000, wallet_id: 'w1', occurred_at: new Date(2026, 9, 15, 12, 0).toISOString() }),
    ];

    const inMonth = filterTransactionsByRange(txs, month.start, month.end);
    expect(inMonth.length).toBe(1);
    expect(inMonth[0].id).toBe('t1');

    const summary = computePeriodSummary(inMonth, DEFAULT_CATEGORIES);
    expect(summary.totalExpense).toBe(50_000);
    expect(summary.expenseByCategory[0].percent).toBe(100);
  });
});
