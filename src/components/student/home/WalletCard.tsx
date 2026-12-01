'use client';
import type { BnplBill, StudentProfile } from '@/types';
import { Card } from '@/components/ui/Card';
import { formatDateVi, formatVnd } from '@/lib/format';

export function WalletCard({ student, nextBill }: { student: StudentProfile; nextBill?: BnplBill }) {
  return (
    <Card className="overflow-hidden p-0">
      {/* Dải đầu thẻ gợi nhắc Ví trả sau MoMo nhẹ nhàng */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-calm-blush/80 via-white to-calm-lavender/70 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand text-white shadow-[0_6px_14px_-6px_rgb(165_0_100/0.6)]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="6" width="18" height="12" rx="3" />
              <path d="M3 10.5h18" />
              <circle cx="16.5" cy="14" r="1" fill="currentColor" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Ví trả sau MoMo</p>
            <p className="text-[11px] text-slate-500">Theo dõi kỳ thanh toán</p>
          </div>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-brand ring-1 ring-brand/15">
          0đ hôm nay
        </span>
      </div>

      <div className="p-4">
        <dl className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-calm-paper p-3">
            <dt className="text-[11px] font-medium text-slate-500">Dư nợ hiện tại</dt>
            <dd className="mt-1 text-base font-bold text-slate-900 tabular-nums">{formatVnd(student.outstandingBalance)}</dd>
          </div>
          <div className="rounded-2xl bg-calm-paper p-3">
            <dt className="text-[11px] font-medium text-slate-500">Hạn mức</dt>
            <dd className="mt-1 text-base font-bold text-slate-900 tabular-nums">{formatVnd(student.creditLimit)}</dd>
          </div>
        </dl>

        {nextBill && (
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200/75 bg-white px-3 py-2.5">
            <div aria-hidden className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-soft text-brand">
              <span className="text-[9px] font-semibold uppercase leading-none">Hạn</span>
              <span className="mt-0.5 text-xs font-bold leading-none tabular-nums">{formatDateVi(nextBill.dueDate)}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800">Hóa đơn đến hạn</p>
              <p className="text-[11px] text-slate-500">Ngày {formatDateVi(nextBill.dueDate, true)}</p>
            </div>
            <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums">{formatVnd(nextBill.amountDue)}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
