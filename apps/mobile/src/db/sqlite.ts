import * as SQLite from 'expo-sqlite';
import { DEFAULT_CATEGORIES } from '@so-chi-tieu/shared';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync('so_chi_tieu.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      bank_name TEXT,
      account_last4 TEXT,
      initial_balance REAL NOT NULL DEFAULT 0,
      color TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      color TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      wallet_id TEXT NOT NULL,
      to_wallet_id TEXT,
      category_id TEXT,
      note TEXT,
      occurred_at TEXT NOT NULL,
      location_address TEXT,
      latitude REAL,
      longitude REAL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
  `);

  const row = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM categories');
  if (!row || row.cnt === 0) {
    await db.withTransactionAsync(async () => {
      for (const c of DEFAULT_CATEGORIES) {
        await db.runAsync(
          'INSERT OR REPLACE INTO categories (id, name, type, color) VALUES (?, ?, ?, ?)',
          [c.id, c.name, c.type, c.color]
        );
      }
    });
  }

  dbInstance = db;
  return db;
}
