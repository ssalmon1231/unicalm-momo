'use client';
import { useEffect, useState } from 'react';

/** Đồng hồ đếm ngược trang trí của sàn (tạo cảm giác FOMO đúng như sàn thật). */
export function SaleCountdownHeader() {
  const [left, setLeft] = useState(15 * 60 - 1);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 15 * 60 - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <div className="bg-gradient-to-r from-orange-500 to-red-600 px-4 py-3 text-white">
      <p className="text-[11px] font-semibold uppercase tracking-widest opacity-90">Sàn Flash Sale</p>
      <div className="flex items-end justify-between">
        <h1 className="text-xl font-extrabold">12.12 Siêu Sale</h1>
        <p className="text-xs">
          Kết thúc sau{' '}
          <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono font-bold tabular-nums">00:{mm}:{ss}</span>
        </p>
      </div>
    </div>
  );
}
