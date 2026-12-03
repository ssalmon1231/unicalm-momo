'use client';
import Link from 'next/link';
import { useDemo } from '@/components/providers/DemoProvider';
import { CATEGORY_LABEL_VI } from '@/lib/format';

/** Hiện khi Workspace vừa Approve & Deploy gói Hạ cánh mềm cho sinh viên chính (đến qua useDemo / Realtime). */
export function InterventionBanner() {
  const { state, primaryStudent } = useDemo();
  if (!primaryStudent) return null;
  const deployed = state.interventions
    .filter((i) => i.studentId === primaryStudent.id && i.status === 'DEPLOYED')
    .sort((a, b) => (b.deployedAt ?? '').localeCompare(a.deployedAt ?? ''))[0];
  if (!deployed) return null;
  const locked = primaryStudent.lockedCategories;

  return (
    <div className="calm-fade-in mx-3 mt-3 overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand via-[#b81674] to-[#7e1959] p-4 text-white shadow-[0_12px_28px_-12px_rgb(165_0_100/0.6)]">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6l7-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-pink-100">
            MoMo vừa kích hoạt gói Hạ cánh mềm
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-white">{deployed.studentMessage}</p>
        </div>
      </div>

      {locked.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-pink-100">Đang khoá:</span>
          {locked.map((c) => (
            <span key={c} className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white ring-1 ring-white/20">
              {CATEGORY_LABEL_VI[c]}
            </span>
          ))}
        </div>
      )}

      <Link
        href="/student/debt-exit"
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-brand shadow-xs transition hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span>Xem kế hoạch Thoát nợ</span>
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 8h9" />
          <path d="M9 4.5L12.5 8 9 11.5" />
        </svg>
      </Link>
    </div>
  );
}
