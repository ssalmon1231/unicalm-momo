'use client';
import { useState } from 'react';
import type { UUID } from '@/types';
import { useDemo } from '@/components/providers/DemoProvider';
import { useHydrated } from '@/components/shell/useHydrated';
import { velocitySeries } from '@/lib/seedData';
import { CopilotPanel } from './CopilotPanel';
import { FlaggedAccounts } from './FlaggedAccounts';
import { KpiTiles } from './KpiTiles';
import { VelocityChart } from './VelocityChart';

// Chủ file: Tuấn — D2-07. Radar bão Sale 0h00: KPI, biểu đồ vận tốc, tài khoản bị gắn cờ, Copilot.
export function WorkspaceRadar({ compact = false }: { compact?: boolean }) {
  const { state, primaryStudent, selectStudent } = useDemo();
  const [picked, setPicked] = useState<UUID | null>(null);
  const hydrated = useHydrated();
  const byScore = [...state.alerts].sort((a, b) => b.chronicScore - a.chronicScore);
  // Cảnh báo đang mở = cảnh báo của sinh viên đang hiện trên điện thoại (chọn ở đây, ở /student hoặc máy khác cùng phiên).
  // Giữ cảnh báo vừa bấm nếu đúng sinh viên đó; không thì lấy cảnh báo điểm cao nhất của sinh viên; cuối cùng là mặc định cũ.
  const pickedAlert = picked ? state.alerts.find((a) => a.id === picked) : undefined;
  const selectedId = (pickedAlert && pickedAlert.studentId === primaryStudent?.id ? pickedAlert.id : null)
    ?? byScore.find((a) => a.studentId === primaryStudent?.id)?.id
    ?? byScore.find((a) => a.status === 'OPEN' || a.status === 'DRAFTED')?.id ?? byScore[0]?.id ?? null;
  const onSelect = (alertId: UUID) => {
    setPicked(alertId);
    const alert = state.alerts.find((a) => a.id === alertId);
    if (alert) selectStudent(alert.studentId); // điện thoại đổi theo sinh viên được chọn
  };

  // Chưa có phiên thật thì chưa vẽ danh sách: state.alerts lúc này vẫn là dữ liệu mẫu.
  if (!hydrated || state.sessionId === null) {
    return (
      <section className="space-y-4">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl font-bold">Đêm sale 0h00: ai đang vay nhiều?</h1>
          <p className="text-xs text-slate-500">Số đơn trả sau từng phút, cập nhật realtime</p>
        </header>
        <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          Đang nạp dữ liệu phiên…
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-bold">Đêm sale 0h00: ai đang vay nhiều?</h1>
        <p className="text-xs text-slate-500">Số đơn trả sau từng phút, cập nhật realtime</p>
      </header>
      <KpiTiles alerts={state.alerts} velocity={velocitySeries} />
      <div className={`grid gap-4 ${compact ? '' : 'xl:grid-cols-[minmax(0,1fr)_400px]'}`}>
        <div className="space-y-4">
          <VelocityChart data={velocitySeries} />
          <FlaggedAccounts alerts={state.alerts} profiles={state.profiles} selectedId={selectedId} onSelect={onSelect} />
        </div>
        {selectedId && <CopilotPanel key={selectedId} alertId={selectedId} />}
      </div>
    </section>
  );
}
