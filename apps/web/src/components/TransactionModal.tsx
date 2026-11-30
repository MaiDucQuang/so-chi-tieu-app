'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, MapPin, Navigation, X } from 'lucide-react';
import type { TransactionType } from '@so-chi-tieu/shared';
import { reverseGeocodeNominatim } from '@so-chi-tieu/shared';
import { useFinance } from '@/lib/store';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onNeedWallet: () => void;
}

function toLocalDatetimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function TransactionModal({ open, onClose, onNeedWallet }: TransactionModalProps) {
  const { wallets, categories, addTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [occurredAt, setOccurredAt] = useState('');
  const [note, setNote] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = categories.filter(
    (c) => c.type === (type === 'income' ? 'income' : 'expense')
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAmountStr('');
    setNote('');
    setAddress('');
    setCoords(null);
    setOccurredAt(toLocalDatetimeInput(new Date()));
    if (wallets.length > 0) {
      setWalletId(wallets[0].id);
      setToWalletId(wallets[1]?.id ?? wallets[0].id);
    }
  }, [open, wallets]);

  useEffect(() => {
    if (filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, categories]);

  if (!open) return null;

  const handleAutoLocate = () => {
    if (!('geolocation' in navigator)) {
      setError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lon: longitude });
        const resolved = await reverseGeocodeNominatim(latitude, longitude);
        setAddress(resolved);
        setLocating(false);
      },
      (err) => {
        setError(`Không lấy được vị trí: ${err.message}`);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseFloat(amountStr.replace(/,/g, ''));
    if (Number.isNaN(amount) || amount <= 0) {
      setError('Số tiền phải lớn hơn 0.');
      return;
    }
    if (!walletId) {
      setError('Vui lòng tạo ít nhất 1 ví trước khi ghi chép.');
      return;
    }
    if (type === 'transfer' && walletId === toWalletId) {
      setError('Ví chuyển đi và ví nhận phải khác nhau.');
      return;
    }

    await addTransaction({
      type,
      amount,
      wallet_id: walletId,
      to_wallet_id: type === 'transfer' ? toWalletId : null,
      category_id: type === 'transfer' ? null : categoryId || null,
      note: note.trim() || null,
      occurred_at: new Date(occurredAt).toISOString(),
      location_address: address.trim() || null,
      latitude: coords?.lat ?? null,
      longitude: coords?.lon ?? null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <h2 className="text-lg font-bold text-slate-900">Ghi chép giao dịch</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {wallets.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Bạn chưa cài đặt ví nào (Tiền mặt, Ngân hàng...). Hãy tạo ví đầu tiên để bắt đầu ghi
              chép.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNeedWallet();
              }}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              + Cài đặt Ví ngay
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
                {error}
              </div>
            )}

            {/* Chọn loại Thu / Chi / Chuyển ví */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'expense', label: 'Chi tiêu' },
                  { id: 'income', label: 'Thu nhập' },
                  { id: 'transfer', label: 'Chuyển ví' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setType(tab.id)}
                  className={`rounded-lg py-1.5 text-sm font-semibold transition ${
                    type === tab.id
                      ? tab.id === 'expense'
                        ? 'bg-rose-600 text-white shadow'
                        : tab.id === 'income'
                          ? 'bg-emerald-600 text-white shadow'
                          : 'bg-blue-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Số tiền (VNĐ) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="VD: 150000"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-base font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {type === 'transfer' ? 'Từ ví' : 'Ví sử dụng'}
                </label>
                <select
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              {type === 'transfer' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Đến ví
                  </label>
                  <select
                    value={toWalletId}
                    onChange={(e) => setToWalletId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Danh mục
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Thời gian</label>
              <input
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            {/* Địa chỉ + Tự định vị GPS */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                  Địa chỉ / Địa điểm
                </label>
                <button
                  type="button"
                  onClick={handleAutoLocate}
                  disabled={locating}
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-100 disabled:opacity-50"
                >
                  {locating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Navigation className="h-3 w-3" />
                  )}
                  {locating ? 'Đang định vị...' : 'Tự định vị GPS'}
                </button>
              </div>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nhập địa chỉ hoặc bấm Tự định vị GPS"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Ghi chú</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Ăn trưa, đóng tiền điện..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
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
                Lưu giao dịch
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
