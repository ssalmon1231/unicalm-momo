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
    <div className="m-3 mb-0 rounded-2xl bg-gradient-to-r from-brand to-pink-500 p-3 text-white shadow">
      <p className="text-xs font-semibold uppercase tracking-wide opacity-90">MoMo vừa kích hoạt gói Hạ cánh mềm</p>
      <p className="mt-1 text-sm">{deployed.studentMessage}</p>
      {locked.length > 0 && (
        <p className="mt-1 text-xs opacity-90">Đang tạm khóa: {locked.map((c) => CATEGORY_LABEL_VI[c]).join(', ')}</p>
      )}
      <Link href="/student/debt-exit" className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-white/20 px-3 py-1 text-xs font-semibold hover:bg-white/30">
        Xem kế hoạch Thoát nợ →
      </Link>
    </div>
  );
}
