'use client';
import type { StudentProfile } from '@/types';
import { formatVnd } from '@/lib/format';

function untilSale(clock?: string, start?: string): string {
  if (!clock || !start) return '';
  const ms = new Date(start).getTime() - new Date(clock).getTime();
  if (ms <= 0) return 'Sale đang diễn ra';
  const min = Math.ceil(ms / 60000);
  if (min < 60) return `Sale mở sau ${min} phút`;
  const h = Math.floor(min / 60);
  return h < 24 ? `Sale mở sau ${h} giờ` : `Sale mở sau ${Math.floor(h / 24)} ngày`;
}

/** Ngân sách Sale 12.12 UniCalm đã tự khóa. Nằm trong khối đầu trang Home. */
export function AirlockCard({ student, demoClock, saleStart }: { student: StudentProfile; demoClock?: string; saleStart?: string }) {
  // Chỉ là độ dài thanh tiến độ (hiển thị), không phải số tiền nghiệp vụ.
  const pct = student.saleBudgetCap > 0 ? Math.min(100, (student.saleSpent / student.saleBudgetCap) * 100) : 100;
  const over = student.saleSpent > student.saleBudgetCap;
  const until = untilSale(demoClock, saleStart);

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-white/90 bg-white/92 p-4 shadow-[0_14px_34px_-16px_rgb(165_0_100/0.24),0_2px_6px_rgb(33_29_41/0.04)] backdrop-blur">
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-brand-soft/75 blur-xl" />

      <div className="relative flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4.5" y="9" width="11" height="8" rx="2.5" />
              <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
            </svg>
          </span>
          <p className="truncate text-xs font-semibold text-slate-700">Ngân sách Sale 12.12</p>
        </div>
        {until && (
          <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-bold text-brand ring-1 ring-brand/15">
            {until}
          </span>
        )}
      </div>

      <div className="relative mt-3 flex items-baseline justify-between gap-2">
        <p className="text-[32px] font-bold leading-none tracking-tight text-slate-900 tabular-nums">
          {formatVnd(student.saleBudgetCap)}
        </p>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Đã tự khóa
        </span>
      </div>

      <div
        className="relative mt-3.5 h-3 overflow-hidden rounded-full bg-slate-100 p-0.5"
        role="progressbar"
        aria-label="Đã dùng ngân sách sale"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${
            over
              ? 'bg-gradient-to-r from-red-500 to-red-600'
              : pct > 0
                ? 'bg-gradient-to-r from-[#d63384] to-brand'
                : 'bg-emerald-500/40'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="relative mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
        <p className={over ? 'font-bold text-red-700' : 'font-medium text-slate-700'}>
          Đã dùng {formatVnd(student.saleSpent)}
        </p>
        <p className="text-slate-500">Ngân sách {formatVnd(student.saleBudgetCap)}</p>
      </div>

      <p className="relative mt-3 flex items-start gap-1.5 rounded-2xl bg-calm-paper px-3 py-2 text-[11px] leading-relaxed text-slate-600">
        <svg viewBox="0 0 16 16" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M13 3C8.5 3 4.5 5.8 3.5 11.5c5.7-1 8.5-5 9.5-8.5z" />
          <path d="M3.5 11.5L7.5 7.5" />
        </svg>
        <span>Mức này UniCalm tự tính từ trợ cấp và chi phí cố định của bạn, không cần cài đặt.</span>
      </p>
    </div>
  );
}
