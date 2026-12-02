'use client';
import type { AccountState } from '@/types';
import { STATE_LABEL_VI } from '@/lib/format';

const TONE: Record<AccountState, string> = {
  HEALTHY: 'bg-emerald-50 text-emerald-800 ring-emerald-200/90',
  AIRLOCK_WARNING: 'bg-amber-50 text-amber-800 ring-amber-200/90',
  ROLLOVER_RISK: 'bg-red-50 text-red-700 ring-red-200/90',
  SOFT_LOCKED: 'bg-violet-50 text-violet-800 ring-violet-200/90',
  DEBT_EXIT_MODE: 'bg-sky-50 text-sky-800 ring-sky-200/90',
};
const DOT: Record<AccountState, string> = {
  HEALTHY: 'bg-emerald-500',
  AIRLOCK_WARNING: 'bg-amber-500',
  ROLLOVER_RISK: 'bg-red-500',
  SOFT_LOCKED: 'bg-violet-500',
  DEBT_EXIT_MODE: 'bg-sky-500',
};

/** key={state} để mỗi lần đổi trạng thái chạy lại hiệu ứng nhấp nháy nhẹ. */
export function StateBadge({ state }: { state: AccountState }) {
  return (
    <span
      key={state}
      className={`inline-flex shrink-0 animate-[pulse_1s_ease-in-out_2] items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs ring-1 ring-inset ${TONE[state]}`}
    >
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className={`h-2 w-2 rounded-full ${DOT[state]}`} />
      </span>
      {STATE_LABEL_VI[state]}
    </span>
  );
}
