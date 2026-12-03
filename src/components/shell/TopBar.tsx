'use client';
import { useDemo } from '@/components/providers/DemoProvider';
import { USE_MOCKS } from '@/lib/apiClient';
import { ConnectionDot } from './ConnectionDot';
import { StudentPicker } from './StudentPicker';
import { ViewSwitcher } from './ViewSwitcher';
import { useEmbedded } from './useEmbedded';

export function TopBar() {
  const { state, resetDemo, toggleJudgeMode } = useDemo();
  const embedded = useEmbedded();
  if (embedded) return null; // trong khung điện thoại của /split
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur">
      <span className="font-bold text-pink-700">UniCalm</span>
      <ViewSwitcher />
      <div className="ml-auto flex items-center gap-3 text-sm">
        <StudentPicker />
        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={state.judgeMode} onChange={toggleJudgeMode} />
          <span>Chế độ giám khảo</span>
        </label>
        <button type="button" onClick={() => void resetDemo()} className="rounded-md bg-slate-900 px-2.5 py-1 text-white hover:bg-slate-700">
          Nạp lại hồ sơ mẫu
        </button>
        <ConnectionDot status={state.connection} />
        {USE_MOCKS && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Mock</span>}
      </div>
    </header>
  );
}
