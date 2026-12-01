'use client';
import Link from 'next/link';
import type { CheckoutOutcome } from '../friction/useCheckoutInterceptor';
import { Button } from '@/components/ui/Button';
import { STATE_LABEL_VI, formatVnd } from '@/lib/format';

export function OutcomeCard({ outcome, onClose }: { outcome: CheckoutOutcome; onClose: () => void }) {
  if (outcome.kind === 'CANCEL') {
    return (
      <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-emerald-600 to-emerald-800 p-4 text-white shadow-[0_14px_28px_-14px_rgb(41_101_80/0.65)]">
        <span aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl" />
        <div className="relative flex items-start gap-3">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/25">
            🌿
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">Quyết định bình tĩnh</p>
            <p className="mt-1 text-base font-bold leading-snug">
              Bạn vừa giữ lại <span className="tabular-nums">{formatVnd(outcome.savedAmount)}</span>
            </p>
            {outcome.meals != null && (
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                <span aria-hidden>🍚</span> = {outcome.meals} bữa cơm sinh viên
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-emerald-50">
              Giỏ hàng vẫn ở đây nếu tuần sau bạn vẫn thấy cần.
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          className="relative mt-3.5 border-white/25 bg-white text-emerald-800 hover:bg-emerald-50"
          onClick={onClose}
        >
          Đóng
        </Button>
      </div>
    );
  }

  if (outcome.kind === 'REDUCE') {
    return (
      <div className="rounded-[1.5rem] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 shadow-xs">
        <div className="flex items-start gap-2.5">
          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 10.5l3.5 3.5 7.5-7.5" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-snug">
              Đã giảm giỏ về mức an toàn: <span className="tabular-nums">{formatVnd(outcome.order.total)}</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
              {outcome.order.items.length > 0
                ? `Giữ lại: ${outcome.order.items.map((i) => i.nameVi).join(', ')}. Các món khác đã được bỏ ra khỏi giỏ.`
                : 'Không món nào vừa ngân sách còn lại, giỏ đã được làm trống.'}
            </p>
          </div>
        </div>
        <Button variant="ghost" className="mt-2 px-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/70" onClick={onClose}>
          Đã hiểu
        </Button>
      </div>
    );
  }

  if (outcome.kind === 'PROCEED') {
    const p = outcome.response.profile;
    return (
      <div className="rounded-[1.5rem] border border-red-200 bg-red-50 p-4 text-sm text-red-900 shadow-xs">
        <p className="font-bold leading-snug">
          Đã thanh toán <span className="tabular-nums">{formatVnd(outcome.order.total)}</span> bằng Ví trả sau
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-red-800 ring-1 ring-red-200">
            {STATE_LABEL_VI[p.accountState]}
          </span>
          <span className="text-red-800 tabular-nums">
            Dư nợ mới: <b>{formatVnd(p.outstandingBalance)}</b>
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-red-800/90">
          UniCalm sẽ theo dõi và báo bạn nếu có cách trả nhẹ nhàng hơn.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Link
            href="/student"
            className="inline-flex min-h-11 items-center rounded-xl bg-white px-3.5 text-xs font-bold text-red-800 ring-1 ring-red-200 transition hover:bg-red-100/40 focus-visible:outline-2 focus-visible:outline-brand"
          >
            Về trang chủ
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl px-3 text-xs font-semibold text-red-700 hover:bg-red-100/60 focus-visible:outline-2 focus-visible:outline-brand"
          >
            Đóng
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[1.5rem] border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <span className="flex-1 text-xs leading-relaxed">{outcome.messageVi}</span>
      <Button variant="ghost" className="text-xs text-red-700" onClick={onClose}>Đóng</Button>
    </div>
  );
}
