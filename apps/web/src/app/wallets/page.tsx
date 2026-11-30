'use client';

import React, { useRef, useState } from 'react';
import { Download, Edit2, Plus, Trash2, Upload, Wallet as WalletIcon } from 'lucide-react';
import type { Wallet } from '@so-chi-tieu/shared';
import { formatVnd, WALLET_TYPE_LABELS } from '@so-chi-tieu/shared';
import { useFinance } from '@/lib/store';
import { WalletModal } from '@/components/WalletModal';

export default function WalletsPage() {
  const { wallets, walletBalances, deleteWallet, exportJson, importJson } = useFinance();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDownload = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sao-luu-chi-tieu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await importJson(await file.text());
    alert('Khôi phục dữ liệu thành công!');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <WalletIcon className="h-6 w-6 text-teal-600" />
            Quản lý Các Loại Ví
          </h1>
          <p className="text-sm text-slate-500">
            Cài đặt ví Tiền mặt, tài khoản Ngân hàng, Ví điện tử, Thẻ tín dụng và sao lưu dữ liệu.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Sao lưu JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            Nhập JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Thêm Ví mới
          </button>
        </div>
      </div>

      {wallets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Chưa có ví nào. Hãy bấm <strong>+ Thêm Ví mới</strong> để cài đặt Tiền mặt hoặc tài
          khoản Ngân hàng của bạn.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {wallets.map((w) => (
            <div
              key={w.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              style={{ borderTopWidth: 4, borderTopColor: w.color }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {WALLET_TYPE_LABELS[w.type]}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">{w.name}</h2>
                  {w.bank_name && (
                    <p className="text-xs text-slate-500">
                      {w.bank_name}
                      {w.account_last4 ? ` · Số cuối *${w.account_last4}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(w);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Xóa ví "${w.name}"?`)) void deleteWallet(w.id);
                    }}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
                <span className="text-xs text-slate-500">Số dư hiện tại</span>
                <span className="text-xl font-extrabold text-slate-900">
                  {formatVnd(walletBalances.get(w.id) ?? 0)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <WalletModal
        open={modalOpen}
        editingWallet={editing}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
