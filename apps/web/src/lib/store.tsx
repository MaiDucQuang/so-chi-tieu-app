'use client';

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
import { db, ensureCategories } from './db';

interface FinanceContextValue {
  isLoading: boolean;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  walletBalances: Map<string, number>;
  totalBalance: number;
  periodMode: PeriodMode;
  setPeriodMode: (mode: PeriodMode) => void;
  periodOffset: number;
  setPeriodOffset: (offset: number) => void;
  periodRange: DateRange;
  periodTransactions: Transaction[];
  periodSummary: PeriodSummary;
  addWallet: (input: WalletInput) => Promise<Wallet>;
  updateWallet: (id: string, patch: Partial<WalletInput>) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
  exportJson: () => string;
  importJson: (raw: string) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('week');
  const [periodOffset, setPeriodOffset] = useState(0);

  const reload = useCallback(async () => {
    await ensureCategories();
    const [w, c, t] = await Promise.all([
      db.wallets.toArray(),
      db.categories.toArray(),
      db.transactions.toArray(),
    ]);
    setWallets(w.filter((x) => !x.deleted_at));
    setCategories(c);
    setTransactions(t.filter((x) => !x.deleted_at));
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
    for (const val of walletBalances.values()) sum += val;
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
    async (input: WalletInput): Promise<Wallet> => {
      const now = new Date().toISOString();
      const wallet: Wallet = {
        id: makeId(),
        name: input.name,
        type: input.type,
        bank_name: input.bank_name ?? null,
        account_last4: input.account_last4 ?? null,
        initial_balance: input.initial_balance,
        color: input.color,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      };
      await db.wallets.put(wallet);
      await reload();
      return wallet;
    },
    [reload]
  );

  const updateWallet = useCallback(
    async (id: string, patch: Partial<WalletInput>) => {
      const existing = await db.wallets.get(id);
      if (!existing) return;
      await db.wallets.put({
        ...existing,
        ...patch,
        updated_at: new Date().toISOString(),
      });
      await reload();
    },
    [reload]
  );

  const deleteWallet = useCallback(
    async (id: string) => {
      const existing = await db.wallets.get(id);
      if (!existing) return;
      const now = new Date().toISOString();
      await db.wallets.put({ ...existing, deleted_at: now, updated_at: now });
      await reload();
    },
    [reload]
  );

  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<Transaction> => {
      const now = new Date().toISOString();
      const tx: Transaction = {
        id: makeId(),
        type: input.type,
        amount: input.amount,
        wallet_id: input.wallet_id,
        to_wallet_id: input.to_wallet_id ?? null,
        category_id: input.category_id ?? null,
        note: input.note ?? null,
        occurred_at: input.occurred_at,
        location_address: input.location_address ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      };
      await db.transactions.put(tx);
      await reload();
      return tx;
    },
    [reload]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const existing = await db.transactions.get(id);
      if (!existing) return;
      const now = new Date().toISOString();
      await db.transactions.put({ ...existing, deleted_at: now, updated_at: now });
      await reload();
    },
    [reload]
  );

  const exportJson = useCallback(() => {
    return JSON.stringify({ wallets, categories, transactions }, null, 2);
  }, [wallets, categories, transactions]);

  const importJson = useCallback(
    async (raw: string) => {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
        throw new Error('File JSON không hợp lệ');
      }
      await db.transaction('rw', [db.wallets, db.categories, db.transactions], async () => {
        await db.wallets.bulkPut(parsed.wallets);
        if (Array.isArray(parsed.categories)) await db.categories.bulkPut(parsed.categories);
        await db.transactions.bulkPut(parsed.transactions);
      });
      await reload();
    },
    [reload]
  );

  return (
    <FinanceContext.Provider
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
        updateWallet,
        deleteWallet,
        addTransaction,
        deleteTransaction,
        exportJson,
        importJson,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance phải dùng trong FinanceProvider');
  return ctx;
}
