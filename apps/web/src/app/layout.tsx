import type { Metadata } from 'next';
import Link from 'next/link';
import { LayoutDashboard, Wallet } from 'lucide-react';
import './globals.css';
import { FinanceProvider } from '@/lib/store';

export const metadata: Metadata = {
  title: 'Sổ Chi Tiêu & Thu Nhập',
  description: 'Quản lý thu chi đa ví, tự định vị địa điểm GPS, thống kê theo Tuần và Tháng.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col antialiased">
        <FinanceProvider>
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white">
                  ₫
                </div>
                <span className="text-base font-bold text-slate-900">Sổ Chi Tiêu</span>
              </Link>

              <nav className="flex items-center gap-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LayoutDashboard className="h-4 w-4 text-teal-600" />
                  Tổng quan
                </Link>
                <Link
                  href="/wallets"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Wallet className="h-4 w-4 text-teal-600" />
                  Ví & Sao lưu
                </Link>
              </nav>
            </div>
          </header>

          <main className="flex-1">{children}</main>
        </FinanceProvider>
      </body>
    </html>
  );
}
