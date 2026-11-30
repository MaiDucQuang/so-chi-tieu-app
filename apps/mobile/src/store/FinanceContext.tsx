import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  Category,
  DateRange,
  PeriodMode,
  PeriodSummary,
  Transaction,
  TransactionInput,
  Wallet,
  WalletInput,
} from '@so-chi-tieu/shared';
import {
  computePeriodSummary,
  computeWalletBalance,
  filterTransactionsByRange,
  getPeriodRange,
} from '@so-chi-tieu/shared';
import { getDb } from '../db/sqlite';

interface MobileFinanceContextValue {
  isLoading: boolean;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  walletBalances: Map<string, number>;
  totalBalance: number;
  periodMode: PeriodMode;
  setPeriodMode: (m: PeriodMode) => void;
  periodOffset: number;
  setPeriodOffset: (o: number) => void;
  periodRange: DateRange;
  periodTransactions: Transaction[];
  periodSummary: PeriodSummary;
  addWallet: (input: WalletInput) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
}

const MobileFinanceContext = createContext<MobileFinanceContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function MobileFinanceProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('week');
  const [periodOffset, setPeriodOffset] = useState(0);

  const reload = useCallback(async () => {
    const db = await getDb();
    const [w, c, t] = await Promise.all([
      db.getAllAsync<Wallet>('SELECT * FROM wallets WHERE deleted_at IS NULL'),
      db.getAllAsync<Category>('SELECT * FROM categories'),
      db.getAllAsync<Transaction>('SELECT * FROM transactions WHERE deleted_at IS NULL'),
    ]);
    setWallets(w);
    setCategories(c);
    setTransactions(t);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const walletBalances = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of wallets) {
      map.set(w.id, computeWalletBalance(w, transactions));
    }
    return map;
  }, [wallets, transactions]);

  const totalBalance = useMemo(() => {
    let sum = 0;
    for (const v of walletBalances.values()) sum += v;
    return sum;
  }, [walletBalances]);

  const periodRange = useMemo(
    () => getPeriodRange(periodMode, new Date(), periodOffset),
    [periodMode, periodOffset]
  );

  const periodTransactions = useMemo(
    () => filterTransactionsByRange(transactions, periodRange.start, periodRange.end),
    [transactions, periodRange]
  );

  const periodSummary = useMemo(
    () => computePeriodSummary(periodTransactions, categories),
    [periodTransactions, categories]
  );

  const addWallet = useCallback(
    async (input: WalletInput) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.runAsync(
        `INSERT INTO wallets (id, name, type, bank_name, account_last4, initial_balance, color, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          makeId('w'),
          input.name,
          input.type,
          input.bank_name ?? null,
          input.account_last4 ?? null,
          input.initial_balance,
          input.color,
          now,
          now,
        ]
      );
      await reload();
    },
    [reload]
  );

  const deleteWallet = useCallback(
    async (id: string) => {
      const db = await getDb();
      await db.runAsync('UPDATE wallets SET deleted_at = ?, updated_at = ? WHERE id = ?', [
        new Date().toISOString(),
        new Date().toISOString(),
        id,
      ]);
      await reload();
    },
    [reload]
  );

  const addTransaction = useCallback(
    async (input: TransactionInput) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.runAsync(
        `INSERT INTO transactions (id, type, amount, wallet_id, to_wallet_id, category_id, note, occurred_at, location_address, latitude, longitude, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          makeId('tx'),
          input.type,
          input.amount,
          input.wallet_id,
          input.to_wallet_id ?? null,
          input.category_id ?? null,
          input.note ?? null,
          input.occurred_at,
          input.location_address ?? null,
          input.latitude ?? null,
          input.longitude ?? null,
          now,
          now,
        ]
      );
      await reload();
    },
    [reload]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const db = await getDb();
      await db.runAsync('UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id = ?', [
        new Date().toISOString(),
        new Date().toISOString(),
        id,
      ]);
      await reload();
    },
    [reload]
  );

  return (
    <MobileFinanceContext.Provider
      value={{
        isLoading,
        wallets,
        categories,
        transactions,
        walletBalances,
        totalBalance,
        periodMode,
        setPeriodMode,
        periodOffset,
        setPeriodOffset,
        periodRange,
        periodTransactions,
        periodSummary,
        addWallet,
        deleteWallet,
        addTransaction,
        deleteTransaction,
      }}
    >
      {children}
    </MobileFinanceContext.Provider>
  );
}

export function useMobileFinance(): MobileFinanceContextValue {
  const ctx = useContext(MobileFinanceContext);
  if (!ctx) throw new Error('useMobileFinance phải dùng bên trong MobileFinanceProvider');
  return ctx;
}
