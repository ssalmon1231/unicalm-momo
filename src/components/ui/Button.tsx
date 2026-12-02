import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const VARIANT: Record<Variant, string> = {
  primary:
    'bg-brand text-white shadow-[0_8px_20px_-8px_rgb(165_0_100/0.55)] hover:bg-brand/92 active:scale-[0.99] disabled:bg-slate-300 disabled:text-white/90 disabled:shadow-none',
  secondary:
    'border border-slate-200/90 bg-white text-slate-800 shadow-[0_1px_2px_rgb(33_29_41/0.04)] hover:border-brand/30 hover:bg-brand-soft/40 active:scale-[0.99] disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400',
  ghost:
    'text-slate-600 hover:bg-slate-100/90 hover:text-slate-800 disabled:text-slate-400 disabled:hover:bg-transparent',
  danger:
    'bg-danger text-white shadow-[0_6px_16px_-8px_rgb(220_38_38/0.5)] hover:bg-danger/90 active:scale-[0.99] disabled:bg-slate-300 disabled:shadow-none',
};

export function Button({
  variant = 'primary', block, className = '', ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed ${VARIANT[variant]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  );
}
