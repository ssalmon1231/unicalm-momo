'use client';
import type { StudentProfile } from '@/types';
import { Card } from '@/components/ui/Card';
import { formatVnd } from '@/lib/format';

function untilSale(clock?: string, start?: string): string {
  if (!clock || !start) return '';
  const ms = new Date(start).getTime() - new Date(clock).getTime();
  if (ms <= 0) return 'Sale 12.12 đang diễn ra';
  const min = Math.ceil(ms / 60000);
  if (min < 60) return `Sale 12.12 bắt đầu sau ${min} phút`;
  const h = Math.floor(min / 60);
  return h < 24 ? `Sale 12.12 bắt đầu sau ${h} giờ` : `Sale 12.12 bắt đầu sau ${Math.floor(h / 24)} ngày`;
}

export function AirlockCard({ student, demoClock, saleStart }: { student: StudentProfile; demoClock?: string; saleStart?: string }) {
  const pct = student.saleBudgetCap > 0 ? Math.min(100, (student.saleSpent / student.saleBudgetCap) * 100) : 100;
  const over = student.saleSpent > student.saleBudgetCap;
  return (
    <Card className="border-brand/10 bg-gradient-to-br from-brand-soft/70 to-white">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-brand">Ngân sách Sale 12.12</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            UniCalm đã tự khóa giúp bạn: <span className="text-brand">{formatVnd(student.saleBudgetCap)}</span>
          </p>
        </div>
        <span aria-hidden className="text-2xl">🔒</span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-brand/10">
        <div className={`h-full rounded-full ${over ? 'bg-danger' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-slate-600">
        <span>Đã dùng {formatVnd(student.saleSpent)}</span>
        <span>{untilSale(demoClock, saleStart)}</span>
      </div>
      <p className="mt-2 text-xs text-slate-500">Mức này UniCalm tự tính từ trợ cấp và chi phí cố định của bạn, không cần cài đặt.</p>
    </Card>
  );
}
