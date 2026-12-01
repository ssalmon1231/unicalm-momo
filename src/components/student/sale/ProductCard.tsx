'use client';
import type { FlashSaleItem } from '@/types';
import { formatVnd } from '@/lib/format';

const EMOJI: Record<string, string> = {
  'SALE-HEADPHONE': '🎧', 'SALE-HOODIE': '🧥', 'SALE-SERUM': '🧴', 'SALE-KEYBOARD': '⌨️',
};

export function ProductCard({
  item, inCart, locked, onToggle,
}: { item: FlashSaleItem; inCart: boolean; locked: boolean; onToggle: () => void }) {
  const discount = Math.round((1 - item.price / item.originalPrice) * 100);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative flex h-24 items-center justify-center bg-gradient-to-br from-orange-100 to-pink-100 text-4xl">
        <span aria-hidden>{EMOJI[item.sku] ?? '🛍️'}</span>
        <span className="absolute left-1.5 top-1.5 rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">−{discount}%</span>
        {locked && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-xs font-semibold text-slate-700">
            🔒 Đang tạm khóa
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <h3 className="line-clamp-2 text-[13px] font-medium leading-tight">{item.nameVi}</h3>
        <p className="text-sm font-bold text-red-600 tabular-nums">{formatVnd(item.price)}</p>
        <p className="text-[11px] text-slate-400 line-through tabular-nums">{formatVnd(item.originalPrice)}</p>
        <div className="flex flex-wrap gap-1">
          {item.fomoBadgesVi.map((b) => (
            <span key={b} className="rounded bg-orange-50 px-1 py-0.5 text-[10px] font-medium text-orange-700">{b}</span>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggle}
          disabled={locked}
          className={`mt-auto min-h-11 rounded-lg py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 ${
            inCart ? 'bg-slate-100 text-slate-700' : 'bg-orange-500 text-white hover:bg-orange-600'
          }`}
        >
          {locked ? 'Không thể thêm' : inCart ? '✓ Đã thêm · Bỏ ra' : 'Thêm vào giỏ'}
        </button>
      </div>
    </article>
  );
}
