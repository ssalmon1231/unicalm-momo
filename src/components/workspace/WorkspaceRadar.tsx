'use client';
import { useState } from 'react';
import type { UUID } from '@/types';
import { useDemo } from '@/components/providers/DemoProvider';
import { velocitySeries } from '@/lib/seedData';
import { CopilotPanel } from './CopilotPanel';
import { FlaggedAccounts } from './FlaggedAccounts';
import { KpiTiles } from './KpiTiles';
import { VelocityChart } from './VelocityChart';

// Chủ file: Tuấn — D2-07. Radar bão Sale 0h00: KPI, biểu đồ vận tốc, tài khoản bị gắn cờ, Copilot.
export function WorkspaceRadar({ compact = false }: { compact?: boolean }) {
  const { state } = useDemo();
  const [picked, setPicked] = useState<UUID | null>(null);
  const byScore = [...state.alerts].sort((a, b) => b.chronicScore - a.chronicScore);
  // Mặc định chọn cảnh báo chưa xử lý có điểm cao nhất; giữ lựa chọn nếu còn tồn tại (sau reset id đổi).
  const selectedId = (picked && state.alerts.some((a) => a.id === picked) ? picked : null)
    ?? byScore.find((a) => a.status === 'OPEN' || a.status === 'DRAFTED')?.id ?? byScore[0]?.id ?? null;

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-bold">Radar bão Sale 0h00</h1>
        <p className="text-xs text-slate-500">Dữ liệu đêm 11/12 → 12/12 · cập nhật realtime</p>
      </header>
      <KpiTiles alerts={state.alerts} velocity={velocitySeries} />
      <div className={`grid gap-4 ${compact ? '' : 'xl:grid-cols-[minmax(0,1fr)_400px]'}`}>
        <div className="space-y-4">
          <VelocityChart data={velocitySeries} />
          <FlaggedAccounts alerts={state.alerts} profiles={state.profiles} selectedId={selectedId} onSelect={setPicked} />
        </div>
        {selectedId && <CopilotPanel key={selectedId} alertId={selectedId} />}
      </div>
    </section>
  );
}
