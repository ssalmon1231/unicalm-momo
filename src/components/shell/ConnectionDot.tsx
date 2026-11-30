'use client';
import type { ConnectionStatus } from '@/types';

const MAP: Record<ConnectionStatus, { color: string; label: string }> = {
  connecting: { color: 'bg-slate-400', label: 'Đang kết nối' },
  live: { color: 'bg-emerald-500', label: 'Realtime' },
  polling: { color: 'bg-amber-400', label: 'Đang đồng bộ (polling)' },
  offline: { color: 'bg-red-500', label: 'Mất kết nối' },
};

export function ConnectionDot({ status }: { status: ConnectionStatus }) {
  const s = MAP[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600" title={s.label}>
      <span className={`h-2 w-2 rounded-full ${s.color}`} aria-hidden />
      <span className="hidden md:inline">{s.label}</span>
    </span>
  );
}
