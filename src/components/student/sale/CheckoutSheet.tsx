'use client';
import type { CartItem } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { formatVnd } from '@/lib/format';

export function CheckoutSheet({
  open, items, total, installmentMonths, onInstallmentChange, onRemove, onClose, onPay, busy,
}: {
  open: boolean; items: CartItem[]; total: number; installmentMonths: 1 | 3;
  onInstallmentChange: (m: 1 | 3) => void; onRemove: (sku: string) => void;
  onClose: () => void; onPay: () => void; busy: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="checkout-title">
      <div className="space-y-4 px-5 pb-5 pt-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="checkout-title" className="text-base font-bold text-slate-900">Giỏ hàng của bạn</h2>
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-700 tabular-nums">
              {items.length} món
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-brand"
            aria-label="Đóng giỏ hàng"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <p className="rounded-2xl bg-calm-paper py-7 text-center text-sm text-slate-500">Giỏ hàng đang trống.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-calm-paper/60 px-3">
            {items.map((i) => (
              <li key={i.sku} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{i.nameVi}</p>
                  <p className="text-xs text-slate-400 line-through tabular-nums">{formatVnd(i.originalPrice)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-bold text-slate-900 tabular-nums">{formatVnd(i.price)}</span>
                  <button
                    type="button"
                    onClick={() => onRemove(i.sku)}
                    className="-mr-1 inline-flex min-h-11 items-center rounded-xl px-2 text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-brand"
                    aria-label={`Xóa ${i.nameVi} khỏi giỏ`}
                  >
                    Xóa
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Trả sau theo</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Số kỳ trả sau">
            {([1, 3] as const).map((m) => {
              const active = installmentMonths === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onInstallmentChange(m)}
                  className={`flex min-h-11 flex-col items-start justify-center rounded-2xl border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    active
                      ? 'border-brand bg-brand-soft/80 text-brand shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="text-xs font-bold">{m === 1 ? 'Trả 1 lần tháng sau' : 'Chia 3 kỳ'}</span>
                  <span className={`mt-0.5 text-[10px] ${active ? 'text-brand/80' : 'text-slate-500'}`}>
                    {m === 1 ? 'Thanh toán gọn 1 đợt' : 'Trải đều 3 tháng'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-calm-paper px-3.5 py-3">
          <div>
            <p className="text-xs font-medium text-slate-600">Tổng thanh toán</p>
            <p className="text-[11px] text-slate-400">Hôm nay trả 0đ</p>
          </div>
          <span className="text-xl font-bold text-[#dc2626] tabular-nums">{formatVnd(total)}</span>
        </div>

        <Button block onClick={onPay} disabled={items.length === 0 || busy}>
          {busy ? 'Đang xử lý…' : 'Thanh toán bằng Ví trả sau MoMo'}
        </Button>

        <p className="text-center text-[11px] text-slate-500">
          Hôm nay trả 0đ · Hóa đơn sẽ đến hạn ngày 10 tháng sau
        </p>
      </div>
    </Modal>
  );
}
