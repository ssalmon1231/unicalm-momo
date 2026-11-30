'use client';
import Link from 'next/link';
import type { RiskAlert, StudentProfile, UUID } from '@/types';
import { ALERT_STATUS_VI, ALERT_TYPE_VI, SEVERITY_VI, pct } from './labels';

// Chủ file: Tuấn — D2-07. Danh sách tài khoản bị gắn cờ, xếp theo điểm.
interface Props {
  alerts: RiskAlert[];
  profiles: StudentProfile[];
  selectedId?: UUID | null;
  /** Có onSelect → chọn tại chỗ (Workspace/Split); không có → link sang trang chi tiết. */
  onSelect?: (alertId: UUID) => void;
}

export function FlaggedAccounts({ alerts, profiles, selectedId, onSelect }: Props) {
  const rows = [...alerts].sort((a, b) => b.chronicScore - a.chronicScore);
  const nameOf = (id: string) => profiles.find((p) => p.id === id)?.fullName ?? 'Tài khoản ẩn danh';
  return (
    <section className="rounded-xl bg-white shadow-sm">
      <h2 className="border-b border-slate-100 px-4 py-3 font-semibold">Tài khoản bị gắn cờ ({rows.length})</h2>
      {rows.length === 0 && <p className="p-4 text-sm text-slate-500">Chưa có tài khoản nào bị gắn cờ.</p>}
      <ul className="divide-y divide-slate-100">
        {rows.map((a) => {
          const sev = SEVERITY_VI[a.severity];
          const st = ALERT_STATUS_VI[a.status];
          const active = a.id === selectedId;
          const body = (
            <div className="flex items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums ${a.chronicScore >= 70 ? 'bg-red-50 text-red-700' : a.chronicScore >= 50 ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-700'}`}
                title="Điểm rủi ro mãn tính">{a.chronicScore}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{nameOf(a.studentId)}</p>
                <p className="truncate text-xs text-slate-500">
                  {ALERT_TYPE_VI[a.alertType]} · tái chi 72h {pct(a.metrics.respend72hRatio)} · dùng hạn mức {pct(a.metrics.utilization)}
                </p>
              </div>
              <span className={`rounded px-1.5 py-0.5 text-xs ${sev.className}`}>{sev.label}</span>
              <span className={`rounded px-1.5 py-0.5 text-xs ${st.className}`}>{st.label}</span>
            </div>
          );
          return (
            <li key={a.id}>
              {onSelect ? (
                <button type="button" onClick={() => onSelect(a.id)} aria-pressed={active}
                  className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${active ? 'bg-pink-50/60 ring-2 ring-inset ring-pink-300' : ''}`}>
                  {body}
                </button>
              ) : (
                <Link href={`/workspace/alerts/${a.id}`} className="block px-4 py-3 hover:bg-slate-50">{body}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
