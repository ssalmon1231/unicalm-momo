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

/** Ngân sách Sale 12.12 UniCalm đã tự khóa. Nằm trong khối đầu trang Home (nền kính mờ). */
export function AirlockCard({ student, demoClock, saleStart }: { student: StudentProfile; demoClock?: string; saleStart?: string }) {
  // Chỉ là độ dài thanh tiến độ (hiển thị), không phải số tiền nghiệp vụ.
  const pct = student.saleBudgetCap > 0 ? Math.min(100, (student.saleSpent / student.saleBudgetCap) * 100) : 100;
  const over = student.saleSpent > student.saleBudgetCap;
  const until = untilSale(demoClock, saleStart);
  return (
    <div className="rounded-3xl border border-white/80 bg-white/75 p-4 shadow-[0_8px_24px_-12px_rgb(165_0_100/0.25)] backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <span aria-hidden>🔒</span> Ngân sách Sale 12.12
        </p>
        {until && <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand">{until}</span>}
      </div>
      <p className="mt-1 text-3xl font-bold tracking-tight text-brand tabular-nums">{formatVnd(student.saleBudgetCap)}</p>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label="Đã dùng ngân sách sale"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <div className={`h-full rounded-full transition-[width] duration-700 ${over ? 'bg-danger' : 'bg-gradient-to-r from-brand/70 to-brand'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-1.5 text-xs tabular-nums ${over ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
        Đã dùng {formatVnd(student.saleSpent)} / {formatVnd(student.saleBudgetCap)}
      </p>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">Mức này UniCalm tự tính từ trợ cấp và chi phí cố định của bạn, không cần cài đặt.</p>
    </div>
  );
}
