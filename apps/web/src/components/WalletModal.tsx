'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Wallet, WalletType } from '@so-chi-tieu/shared';
import { WALLET_TYPE_LABELS } from '@so-chi-tieu/shared';
import { useFinance } from '@/lib/store';

interface WalletModalProps {
  open: boolean;
  editingWallet?: Wallet | null;
  onClose: () => void;
}

const COLORS = ['#0F766E', '#2563EB', '#D97706', '#9E2A2B', '#7C3AED', '#DB2777'];

export function WalletModal({ open, editingWallet, onClose }: WalletModalProps) {
  const { addWallet, updateWallet } = useFinance();
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('cash');
  const [bankName, setBankName] = useState('');
  const [last4, setLast4] = useState('');
  const [initialBalance, setInitialBalance] = useState('0');
  const [color, setColor] = useState(COLORS[0]);

  useEffect(() => {
    if (!open) return;
    if (editingWallet) {
      setName(editingWallet.name);
      setType(editingWallet.type);
      setBankName(editingWallet.bank_name ?? '');
      setLast4(editingWallet.account_last4 ?? '');
      setInitialBalance(String(editingWallet.initial_balance));
      setColor(editingWallet.color);
    } else {
      setName('');
      setType('cash');
      setBankName('');
      setLast4('');
      setInitialBalance('0');
      setColor(COLORS[0]);
    }
  }, [open, editingWallet]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const balance = Number.parseFloat(initialBalance) || 0;
    const payload = {
      name: name.trim(),
      type,
      bank_name: type === 'bank' || type === 'credit' ? bankName.trim() || null : null,
      account_last4: type === 'bank' || type === 'credit' ? last4.trim().slice(0, 4) || null : null,
      initial_balance: balance,
      color,
    };

    if (editingWallet) {
      await updateWallet(editingWallet.id, payload);
    } else {
      await addWallet(payload);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {editingWallet ? 'Chỉnh sửa Ví' : 'Thêm Ví mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Loại ví
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as WalletType)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              {(Object.keys(WALLET_TYPE_LABELS) as WalletType[]).map((k) => (
                <option key={k} value={k}>
                  {WALLET_TYPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Tên ví <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Tiền mặt, Vietcombank, MoMo..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          {(type === 'bank' || type === 'credit') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tên ngân hàng
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="VD: Techcombank"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  4 số cuối TK/Thẻ
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value)}
                  placeholder="1234"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Số dư ban đầu (VNĐ)
            </label>
            <input
              type="number"
              step="any"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Màu thẻ ví
            </label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-7 w-7 rounded-full transition ${
                    color === c ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Lưu ví
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
