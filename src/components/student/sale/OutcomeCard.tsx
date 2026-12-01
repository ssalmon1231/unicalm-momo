'use client';
import Link from 'next/link';
import type { CheckoutOutcome } from '../friction/useCheckoutInterceptor';
import { Button } from '@/components/ui/Button';
import { STATE_LABEL_VI, formatVnd } from '@/lib/format';

export function OutcomeCard({ outcome, onClose }: { outcome: CheckoutOutcome; onClose: () => void }) {
  if (outcome.kind === 'CANCEL') {
    return (
      <div className="rounded-2xl bg-emerald-600 p-4 text-white shadow">
        <p className="text-2xl" aria-hidden>🎉</p>
        <p className="mt-1 text-base font-bold">
          Bạn vừa giữ lại {formatVnd(outcome.savedAmount)}
          {outcome.meals != null && <> = {outcome.meals} bữa cơm</>}
        </p>
        <p className="mt-1 text-xs opacity-90">Giỏ hàng vẫn ở đây nếu tuần sau bạn vẫn thấy cần.</p>
        <Button variant="secondary" className="mt-3" onClick={onClose}>Đóng</Button>
      </div>
    );
  }
  if (outcome.kind === 'REDUCE') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="font-bold">Đã giảm giỏ về mức an toàn: {formatVnd(outcome.order.total)}</p>
        <p className="mt-1 text-xs">
          {outcome.order.items.length > 0
            ? `Giữ lại: ${outcome.order.items.map((i) => i.nameVi).join(', ')}. Các món khác đã được bỏ ra khỏi giỏ.`
            : 'Không món nào vừa ngân sách còn lại, giỏ đã được làm trống.'}
        </p>
        <Button variant="ghost" className="mt-2 px-0" onClick={onClose}>Đã hiểu</Button>
      </div>
    );
  }
  if (outcome.kind === 'PROCEED') {
    const p = outcome.response.profile;
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
        <p className="font-bold">Đã thanh toán {formatVnd(outcome.order.total)} bằng Ví trả sau</p>
        <p className="mt-1 text-xs">
          Trạng thái tài khoản: <b>{STATE_LABEL_VI[p.accountState]}</b> · Dư nợ mới {formatVnd(p.outstandingBalance)}
        </p>
        <p className="mt-1 text-xs">UniCalm sẽ theo dõi và báo bạn nếu có cách trả nhẹ nhàng hơn.</p>
        <div className="mt-2 flex gap-2">
          <Link href="/student" className="inline-flex min-h-11 items-center text-xs font-semibold text-red-800 underline">Về trang chủ</Link>
          <button type="button" onClick={onClose} className="min-h-11 px-3 text-xs text-red-700">Đóng</button>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
      {outcome.messageVi}
      <Button variant="ghost" className="ml-2" onClick={onClose}>Đóng</Button>
    </div>
  );
}
