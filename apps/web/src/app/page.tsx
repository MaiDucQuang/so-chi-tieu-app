'use client';

import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import { formatVnd } from '@so-chi-tieu/shared';
import { useFinance } from '@/lib/store';
import { TransactionModal } from '@/components/TransactionModal';
import { WalletModal } from '@/components/WalletModal';

export default function DashboardPage() {
  const {
    isLoading,
    wallets,
    categories,
    walletBalances,
    totalBalance,
    periodMode,
    setPeriodMode,
    periodOffset,
    setPeriodOffset,
    periodRange,
    periodTransactions,
    periodSummary,
    deleteTransaction,
  } = useFinance();

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-500">
        Đang tải dữ liệu sổ chi tiêu...
      </div>
    );
  }

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      {/* Tổng số dư + Nút hành động nhanh */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-teal-700 to-teal-600 p-5 text-white shadow-sm">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-teal-100">
            Tổng số dư ({wallets.length} ví)
          </div>
          <div className="mt-1 text-3xl font-extrabold">{formatVnd(totalBalance)}</div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setWalletModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/25"
          >
            <WalletIcon className="h-4 w-4" />
            + Cài đặt Ví
          </button>
          <button
            type="button"
            onClick={() => setTxModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-teal-700 shadow hover:bg-teal-50"
          >
            <Plus className="h-4 w-4" />
            Ghi chép Thu/Chi
          </button>
        </div>
      </div>

      {/* Bộ chọn Tuần / Tháng */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setPeriodMode('week');
              setPeriodOffset(0);
            }}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
              periodMode === 'week'
                ? 'bg-white text-teal-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Theo Tuần
          </button>
          <button
            type="button"
            onClick={() => {
              setPeriodMode('month');
              setPeriodOffset(0);
            }}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
              periodMode === 'month'
                ? 'bg-white text-teal-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Theo Tháng
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPeriodOffset(periodOffset - 1)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[160px] text-center text-sm font-bold text-slate-800">
            {periodRange.label}
          </span>
          <button
            type="button"
            onClick={() => setPeriodOffset(periodOffset + 1)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3 Thẻ tổng hợp Thu / Chi / Chênh lệch */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Tổng Thu nhập</div>
          <div className="mt-1 text-xl font-bold text-emerald-600">
            +{formatVnd(periodSummary.totalIncome)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Tổng Chi tiêu</div>
          <div className="mt-1 text-xl font-bold text-rose-600">
            -{formatVnd(periodSummary.totalExpense)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Chênh lệch</div>
          <div
            className={`mt-1 text-xl font-bold ${
              periodSummary.net >= 0 ? 'text-teal-700' : 'text-rose-600'
            }`}
          >
            {periodSummary.net >= 0 ? '+' : ''}
            {formatVnd(periodSummary.net)}
          </div>
        </div>
      </div>

      {/* Phân bổ chi tiêu & Danh sách ví nhanh */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Danh sách giao dịch */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Giao dịch ({periodTransactions.length})
            </h2>
          </div>

          {periodTransactions.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Chưa có giao dịch nào trong {periodRange.label.toLowerCase()}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {periodTransactions.map((tx) => {
                const wallet = walletMap.get(tx.wallet_id);
                const toWallet = tx.to_wallet_id ? walletMap.get(tx.to_wallet_id) : null;
                const cat = tx.category_id ? catMap.get(tx.category_id) : null;
                const dateLabel = new Date(tx.occurred_at).toLocaleString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          tx.type === 'income'
                            ? 'bg-emerald-50 text-emerald-600'
                            : tx.type === 'expense'
                              ? 'bg-rose-50 text-rose-600'
                              : 'bg-blue-50 text-blue-600'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : tx.type === 'expense' ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowLeftRight className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">
                          {tx.type === 'transfer'
                            ? `Chuyển ví: ${wallet?.name ?? '?'} → ${toWallet?.name ?? '?'}`
                            : cat?.name ?? 'Giao dịch'}
                        </div>
                        {tx.note && (
                          <div className="text-xs text-slate-600 truncate">{tx.note}</div>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span>{dateLabel}</span>
                          <span>·</span>
                          <span className="font-medium text-slate-700">
                            {wallet?.name ?? 'Ví đã xóa'}
                          </span>
                          {tx.location_address && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 text-teal-700">
                                <MapPin className="h-3 w-3" />
                                {tx.location_address}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold ${
                          tx.type === 'income'
                            ? 'text-emerald-600'
                            : tx.type === 'expense'
                              ? 'text-rose-600'
                              : 'text-blue-600'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                        {formatVnd(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteTransaction(tx.id)}
                        title="Xóa giao dịch"
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cột phải: Tỷ trọng chi tiêu + Số dư từng ví */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Chi tiêu theo danh mục
            </h2>
            {periodSummary.expenseByCategory.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có khoản chi nào.</p>
            ) : (
              <div className="space-y-3">
                {periodSummary.expenseByCategory.map((item) => (
                  <div key={item.categoryId}>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-slate-700">{item.name}</span>
                      <span className="text-slate-900 font-semibold">
                        {formatVnd(item.total)} ({item.percent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.percent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">Số dư các Ví</h2>
              <button
                type="button"
                onClick={() => setWalletModalOpen(true)}
                className="text-xs font-semibold text-teal-600 hover:underline"
              >
                + Thêm ví
              </button>
            </div>
            {wallets.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có ví nào được cài đặt.</p>
            ) : (
              <div className="space-y-2.5">
                {wallets.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: w.color }}
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-800">{w.name}</div>
                        {w.bank_name && (
                          <div className="text-[11px] text-slate-500">
                            {w.bank_name}
                            {w.account_last4 ? ` · *${w.account_last4}` : ''}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {formatVnd(walletBalances.get(w.id) ?? 0)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onNeedWallet={() => setWalletModalOpen(true)}
      />

      <WalletModal open={walletModalOpen} onClose={() => setWalletModalOpen(false)} />
    </div>
  );
}
