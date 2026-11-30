import { formatVnd, formatVndSigned } from '@/lib/format';

export function MoneyText({ value, signed, className = '' }: { value: number; signed?: boolean; className?: string }) {
  const color = signed ? (value < 0 ? 'text-red-600' : value > 0 ? 'text-emerald-600' : '') : '';
  return <span className={`tabular-nums ${color} ${className}`}>{signed ? formatVndSigned(value) : formatVnd(value)}</span>;
}
