import type { ReactNode } from 'react';

type Tone = 'neutral' | 'brand' | 'danger' | 'warning' | 'safe';
const TONE: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/70',
  brand: 'bg-brand-soft text-brand ring-brand/15',
  danger: 'bg-red-50 text-red-700 ring-red-200/80',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200/80',
  safe: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
};

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${TONE[tone]} ${className}`}>
      {children}
    </span>
  );
}
