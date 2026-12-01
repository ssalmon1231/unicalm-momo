'use client';
import { useDemo } from '@/components/providers/DemoProvider';
import { USE_MOCKS } from '@/lib/apiClient';
import { ConnectionDot } from './ConnectionDot';
import { StudentPicker } from './StudentPicker';
import { ViewSwitcher } from './ViewSwitcher';
import { useEmbedded } from './useEmbedded';

function formatClock(iso: string | undefined): string {
  if (!iso) return '--:--';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit',
  }).format(new Date(iso));
}

export function TopBar() {
  const { state, resetDemo, jumpToSaleStart, toggleJudgeMode } = useDemo();
  const embedded = useEmbedded();
  if (embedded) return null; // trong khung điện thoại của /split
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur">
      <span className="font-bold text-pink-700">UniCalm</span>
      <ViewSwitcher />
      <div className="ml-auto flex items-center gap-3 text-sm">
        <StudentPicker />
        <span className="hidden sm:inline text-slate-600">Đồng hồ demo: <b>{formatClock(state.session?.demoClock)}</b></span>
        <button type="button" onClick={jumpToSaleStart} className="rounded-md border border-slate-300 px-2.5 py-1 hover:bg-slate-50">
          Nhảy tới 00:00
        </button>
        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={state.judgeMode} onChange={toggleJudgeMode} />
          <span>Chế độ giám khảo</span>
        </label>
        <button type="button" onClick={() => void resetDemo()} className="rounded-md bg-slate-900 px-2.5 py-1 text-white hover:bg-slate-700">
          Reset Demo Data
        </button>
        <ConnectionDot status={state.connection} />
        {USE_MOCKS && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Mock</span>}
      </div>
    </header>
  );
}
