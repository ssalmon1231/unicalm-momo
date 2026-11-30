'use client';
import type { AccountState } from '@/types';
import { STATE_LABEL_VI } from '@/lib/format';

const TONE: Record<AccountState, string> = {
  HEALTHY: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  AIRLOCK_WARNING: 'bg-amber-50 text-amber-800 ring-amber-200',
  ROLLOVER_RISK: 'bg-red-50 text-red-700 ring-red-200',
  SOFT_LOCKED: 'bg-violet-50 text-violet-700 ring-violet-200',
  DEBT_EXIT_MODE: 'bg-sky-50 text-sky-700 ring-sky-200',
};
const DOT: Record<AccountState, string> = {
  HEALTHY: 'bg-emerald-500', AIRLOCK_WARNING: 'bg-amber-500', ROLLOVER_RISK: 'bg-red-500',
  SOFT_LOCKED: 'bg-violet-500', DEBT_EXIT_MODE: 'bg-sky-500',
};

/** key={state} để mỗi lần đổi trạng thái chạy lại hiệu ứng nhấp nháy. */
export function StateBadge({ state }: { state: AccountState }) {
  return (
    <span
      key={state}
      className={`inline-flex animate-[pulse_1s_ease-in-out_2] items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${TONE[state]}`}
    >
      <span className={`h-2 w-2 rounded-full ${DOT[state]}`} aria-hidden />
      {STATE_LABEL_VI[state]}
    </span>
  );
}
