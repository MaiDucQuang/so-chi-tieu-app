import Dexie, { type Table } from 'dexie';
import type { Category, Transaction, Wallet } from '@so-chi-tieu/shared';
import { DEFAULT_CATEGORIES } from '@so-chi-tieu/shared';

class FinanceDatabase extends Dexie {
  wallets!: Table<Wallet, string>;
  categories!: Table<Category, string>;
  transactions!: Table<Transaction, string>;

  constructor() {
    super('SoChiTieuOfflineDB');
    this.version(1).stores({
      wallets: 'id, type, updated_at',
      categories: 'id, type',
      transactions: 'id, type, wallet_id, category_id, occurred_at',
    });
  }
}

export const db = new FinanceDatabase();

export async function ensureCategories(): Promise<void> {
  const count = await db.categories.count();
  if (count === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
  }
}
