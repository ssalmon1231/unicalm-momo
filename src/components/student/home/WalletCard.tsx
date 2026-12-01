'use client';
import type { BnplBill, StudentProfile } from '@/types';
import { Card } from '@/components/ui/Card';
import { formatDateVi, formatVnd } from '@/lib/format';

export function WalletCard({ student, nextBill }: { student: StudentProfile; nextBill?: BnplBill }) {
  return (
    <Card>
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-soft text-base">💳</span>
        <p className="text-sm font-semibold text-slate-800">Ví trả sau MoMo</p>
      </div>
      <dl className="mt-3 grid grid-cols-2 divide-x divide-slate-100 text-sm">
        <div className="pr-3">
          <dt className="text-xs text-slate-500">Dư nợ hiện tại</dt>
          <dd className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">{formatVnd(student.outstandingBalance)}</dd>
        </div>
        <div className="pl-4">
          <dt className="text-xs text-slate-500">Hạn mức</dt>
          <dd className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">{formatVnd(student.creditLimit)}</dd>
        </div>
      </dl>
      {nextBill && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-base shadow-sm">📅</span>
          <p className="min-w-0 flex-1 text-xs text-slate-500">
            Hóa đơn đến hạn
            <span className="block font-medium text-slate-700">{formatDateVi(nextBill.dueDate, true)}</span>
          </p>
          <p className="text-sm font-semibold text-slate-900 tabular-nums">{formatVnd(nextBill.amountDue)}</p>
        </div>
      )}
    </Card>
  );
}
