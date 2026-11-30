import { z } from 'zod';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'credit' | 'other';
export type TransactionType = 'expense' | 'income' | 'transfer';
export type PeriodMode = 'week' | 'month';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  bank_name: string | null;
  account_last4: string | null;
  initial_balance: number;
  color: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Category {
  id: string;
  name: string;
  type: 'expense' | 'income';
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  wallet_id: string;
  to_wallet_id: string | null; // Dùng khi chuyển tiền giữa các ví
  category_id: string | null;
  note: string | null;
  occurred_at: string; // ISO datetime string
  location_address: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: 'Tiền mặt',
  bank: 'Ngân hàng',
  ewallet: 'Ví điện tử',
  credit: 'Thẻ tín dụng',
  other: 'Khác',
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-food', name: 'Ăn uống', type: 'expense', color: '#EA580C' },
  { id: 'cat-move', name: 'Di chuyển & Xăng xe', type: 'expense', color: '#2563EB' },
  { id: 'cat-shop', name: 'Mua sắm', type: 'expense', color: '#DB2777' },
  { id: 'cat-bill', name: 'Hóa đơn & Nhà cửa', type: 'expense', color: '#7C3AED' },
  { id: 'cat-health', name: 'Sức khỏe', type: 'expense', color: '#DC2626' },
  { id: 'cat-fun', name: 'Giải trí & Du lịch', type: 'expense', color: '#0891B2' },
  { id: 'cat-other-exp', name: 'Chi khác', type: 'expense', color: '#57534E' },
  { id: 'cat-salary', name: 'Lương', type: 'income', color: '#16A34A' },
  { id: 'cat-bonus', name: 'Thưởng', type: 'income', color: '#059669' },
  { id: 'cat-biz', name: 'Kinh doanh / Bán hàng', type: 'income', color: '#0D9488' },
  { id: 'cat-other-inc', name: 'Thu khác', type: 'income', color: '#4F46E5' },
];

export const walletInputSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên ví'),
  type: z.enum(['cash', 'bank', 'ewallet', 'credit', 'other']),
  bank_name: z.string().nullable().optional(),
  account_last4: z.string().max(4).nullable().optional(),
  initial_balance: z.number().default(0),
  color: z.string().default('#0F766E'),
});

export type WalletInput = z.infer<typeof walletInputSchema>;

export const transactionInputSchema = z.object({
  type: z.enum(['expense', 'income', 'transfer']),
  amount: z.number().positive('Số tiền phải lớn hơn 0'),
  wallet_id: z.string().min(1, 'Vui lòng chọn ví'),
  to_wallet_id: z.string().nullable().optional(),
  category_id: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  occurred_at: z.string(),
  location_address: z.string().nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
});

export type TransactionInput = z.infer<typeof transactionInputSchema>;
