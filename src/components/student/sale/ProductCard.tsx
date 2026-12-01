'use client';
import type { FlashSaleItem } from '@/types';
import { formatVnd } from '@/lib/format';

/** Minh họa SVG gọn cho từng món Flash Sale (tránh lệ thuộc ảnh ngoài hay emoji thô). */
function ProductArtwork({ sku }: { sku: string }) {
  if (sku === 'SALE-HEADPHONE') {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
        <path d="M14 35v-3a18 18 0 0 1 36 0v3" stroke="#9a3412" strokeWidth="4.5" strokeLinecap="round" />
        <rect x="10" y="33" width="11" height="18" rx="5" fill="#fb923c" stroke="#9a3412" strokeWidth="2.5" />
        <rect x="43" y="33" width="11" height="18" rx="5" fill="#fb923c" stroke="#9a3412" strokeWidth="2.5" />
        <path d="M24 22c3-2.5 13-2.5 16 0" stroke="#fdba74" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (sku === 'SALE-HOODIE') {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
        <path d="M22 15c2-4 18-4 20 0l10 10-6 7-5-4v23H23V28l-5 4-6-7 10-10z" fill="#fb7185" stroke="#9f1239" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M26 16c2 4 10 4 12 0" stroke="#fff1f2" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="26" y="36" width="12" height="8" rx="3" fill="#ffe4e6" stroke="#9f1239" strokeWidth="2" />
      </svg>
    );
  }
  if (sku === 'SALE-SERUM') {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
        <rect x="26" y="10" width="12" height="8" rx="3" fill="#f97316" stroke="#9a3412" strokeWidth="2.2" />
        <rect x="24" y="18" width="16" height="5" rx="2" fill="#fed7aa" stroke="#9a3412" strokeWidth="2.2" />
        <rect x="20" y="23" width="24" height="29" rx="7" fill="#fff7ed" stroke="#9a3412" strokeWidth="2.5" />
        <rect x="24" y="32" width="16" height="13" rx="3" fill="#fdba74" />
        <path d="M32 35c2 2.4 2 5 0 6.5-2-1.5-2-4.1 0-6.5z" fill="#ea580c" />
      </svg>
    );
  }
  if (sku === 'SALE-KEYBOARD') {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
        <rect x="8" y="21" width="48" height="26" rx="6" fill="#fff7ed" stroke="#9a3412" strokeWidth="2.5" />
        <rect x="13" y="26" width="6" height="5" rx="1.5" fill="#fb923c" />
        <rect x="21" y="26" width="6" height="5" rx="1.5" fill="#fdba74" />
        <rect x="29" y="26" width="6" height="5" rx="1.5" fill="#fdba74" />
        <rect x="37" y="26" width="6" height="5" rx="1.5" fill="#fdba74" />
        <rect x="45" y="26" width="6" height="5" rx="1.5" fill="#fb7185" />
        <rect x="13" y="34" width="8" height="5" rx="1.5" fill="#fdba74" />
        <rect x="23" y="34" width="18" height="5" rx="1.5" fill="#f97316" />
        <rect x="43" y="34" width="8" height="5" rx="1.5" fill="#fdba74" />
      </svg>
    );
  }
  return <span aria-hidden className="text-4xl">🛍️</span>;
}

export function ProductCard({
  item, inCart, locked, onToggle,
}: { item: FlashSaleItem; inCart: boolean; locked: boolean; onToggle: () => void }) {
  const discount = Math.round((1 - item.price / item.originalPrice) * 100);
  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white transition ${
        inCart
          ? 'border-orange-400 shadow-[0_6px_18px_-10px_rgb(234_88_12/0.45)] ring-1 ring-orange-200'
          : 'border-orange-100 shadow-[0_2px_10px_-6px_rgb(33_29_41/0.12)]'
      }`}
    >
      <div className="relative flex h-28 items-center justify-center bg-gradient-to-br from-orange-100 via-amber-50 to-rose-100">
        <ProductArtwork sku={item.sku} />
        <span className="absolute left-2 top-2 rounded-lg bg-[#e11d48] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
          −{discount}%
        </span>
        <span className="absolute bottom-1.5 right-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-orange-700 shadow-xs">
          Còn {item.stockLeft}
        </span>
        {locked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/85 px-2 text-center backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200">
              🔒 Đang tạm khóa
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
        <h3 className="line-clamp-2 min-h-[32px] text-[13px] font-semibold leading-tight text-slate-900">
          {item.nameVi}
        </h3>

        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <p className="text-[15px] font-bold leading-none text-[#dc2626] tabular-nums">{formatVnd(item.price)}</p>
          <p className="text-[11px] text-slate-400 line-through tabular-nums">{formatVnd(item.originalPrice)}</p>
        </div>

        <div className="flex flex-wrap gap-1">
          {item.fomoBadgesVi.map((b) => (
            <span
              key={b}
              className="rounded-md border border-orange-200/80 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-orange-700"
            >
              {b}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggle}
          disabled={locked}
          className={`mt-auto min-h-11 rounded-xl px-2 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
            inCart
              ? 'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              : 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-[0_6px_14px_-8px_rgb(244_63_94/0.7)] hover:brightness-105'
          }`}
        >
          {locked ? 'Không thể thêm' : inCart ? '✓ Đã thêm · Bỏ ra' : 'Thêm vào giỏ'}
        </button>
      </div>
    </article>
  );
}
