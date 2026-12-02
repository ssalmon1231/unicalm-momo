'use client';
import { useEffect, useState } from 'react';

/** Đồng hồ đếm ngược trang trí của sàn (tạo cảm giác FOMO ồn ào, đối lập hoàn toàn với UniCalm). */
export function SaleCountdownHeader() {
  const [left, setLeft] = useState(15 * 60 - 1);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 15 * 60 - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-[#ff5a1f] via-[#f43f5e] to-[#c81e1e] px-4 pb-3.5 pt-3.5 text-white shadow-sm">
      {/* Họa tiết tia chớp mờ tạo cảm giác sàn thương mại ồn ào */}
      <svg viewBox="0 0 360 120" className="pointer-events-none absolute inset-0 h-full w-full opacity-15" fill="none" aria-hidden="true">
        <path d="M295 -8L248 62H286L262 128L334 46H292L318 -8H295Z" fill="#ffffff" />
        <circle cx="32" cy="14" r="46" fill="#fde047" />
      </svg>

      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-900 shadow-xs">
          <span aria-hidden>⚡</span> Sàn Flash Sale
        </span>
        <span className="text-[11px] font-semibold text-orange-100">Đang diễn ra · 0h00</span>
      </div>

      <div className="relative mt-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-none tracking-tight drop-shadow-xs">12.12 Siêu Sale</h1>
          <p className="mt-1 text-[11px] font-medium text-orange-100">Freeship 0đ · Ví trả sau 0đ hôm nay</p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-orange-100">Kết thúc sau</p>
          <div className="mt-1 inline-flex items-center gap-0.5 font-mono text-xs font-bold tabular-nums" aria-label={`Kết thúc sau 00:${mm}:${ss}`}>
            <span className="rounded-md bg-black/40 px-1.5 py-0.5 ring-1 ring-white/20">00</span>
            <span aria-hidden className="text-yellow-200">:</span>
            <span className="rounded-md bg-black/40 px-1.5 py-0.5 ring-1 ring-white/20">{mm}</span>
            <span aria-hidden className="text-yellow-200">:</span>
            <span className="rounded-md bg-black/40 px-1.5 py-0.5 ring-1 ring-white/20">{ss}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
