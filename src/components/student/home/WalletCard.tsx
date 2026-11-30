'use client';
import type { BnplBill, StudentProfile } from '@/types';
import { Card } from '@/components/ui/Card';
import { formatDateVi, formatVnd } from '@/lib/format';

export function WalletCard({ student, nextBill }: { student: StudentProfile; nextBill?: BnplBill }) {
  return (
    <Card>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ví trả sau</p>
      <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Dư nợ hiện tại</dt>
          <dd className="font-semibold tabular-nums">{formatVnd(student.outstandingBalance)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Hạn mức</dt>
          <dd className="font-semibold tabular-nums">{formatVnd(student.creditLimit)}</dd>
        </div>
        {nextBill && (
          <div className="col-span-2 rounded-xl bg-slate-50 p-2.5">
            <dt className="text-xs text-slate-500">Hóa đơn đến hạn {formatDateVi(nextBill.dueDate)}</dt>
            <dd className="font-semibold tabular-nums">{formatVnd(nextBill.amountDue)}</dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
