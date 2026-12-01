import type { ReactNode } from 'react';

type Tone = 'neutral' | 'brand' | 'danger' | 'warning' | 'safe';
const TONE: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-soft text-brand',
  danger: 'bg-red-50 text-red-700',
  warning: 'bg-amber-50 text-amber-800',
  safe: 'bg-emerald-50 text-emerald-700',
};

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ${TONE[tone]} ${className}`}>
      {children}
    </span>
  );
}
