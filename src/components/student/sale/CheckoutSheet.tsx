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
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 id="checkout-title" className="text-base font-bold">Giỏ hàng của bạn</h2>
          <button type="button" onClick={onClose} className="-mr-3 flex h-11 w-11 items-center justify-center rounded-full text-base text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Đóng giỏ hàng">✕</button>
        </div>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Giỏ hàng đang trống.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((i) => (
              <li key={i.sku} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p className="font-medium">{i.nameVi}</p>
                  <p className="text-xs text-slate-400 line-through tabular-nums">{formatVnd(i.originalPrice)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{formatVnd(i.price)}</span>
                  <button type="button" onClick={() => onRemove(i.sku)} className="-mr-2 min-h-11 px-2 text-xs text-slate-500 hover:text-red-600" aria-label={`Xóa ${i.nameVi} khỏi giỏ`}>Xóa</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-500">Trả sau theo</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Số kỳ trả sau">
            {([1, 3] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={installmentMonths === m}
                onClick={() => onInstallmentChange(m)}
                className={`min-h-11 rounded-xl border px-3 py-2 text-sm ${installmentMonths === m ? 'border-brand bg-brand-soft font-semibold text-brand' : 'border-slate-200'}`}
              >
                {m === 1 ? 'Trả 1 lần tháng sau' : 'Chia 3 kỳ'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-sm text-slate-600">Tổng thanh toán</span>
          <span className="text-lg font-bold text-red-600 tabular-nums">{formatVnd(total)}</span>
        </div>
        <Button block onClick={onPay} disabled={items.length === 0 || busy}>
          {busy ? 'Đang xử lý…' : 'Thanh toán bằng Ví trả sau MoMo'}
        </Button>
        <p className="text-center text-[11px] text-slate-400">Hôm nay trả 0đ · Hóa đơn sẽ đến hạn ngày 10 tháng sau</p>
      </div>
    </Modal>
  );
}
