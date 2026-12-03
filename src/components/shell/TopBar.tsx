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
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur sm:gap-3 sm:px-4">
      <span className="hidden font-bold text-pink-700 sm:inline">UniCalm</span>
      <ViewSwitcher />
      <div className="ml-auto flex min-w-0 items-center gap-2 text-sm sm:gap-3">
        <StudentPicker />
        <label className="inline-flex cursor-pointer items-center gap-1.5" title="Chế độ giám khảo: bật để xem đủ kịch bản demo">
          <input
            type="checkbox"
            checked={state.judgeMode}
            onChange={toggleJudgeMode}
            aria-label="Chế độ giám khảo"
          />
          <span className="hidden md:inline">Chế độ giám khảo</span>
        </label>
        <button
          type="button"
          onClick={() => void resetDemo()}
          className="shrink-0 rounded-md bg-slate-900 px-2.5 py-1 text-white hover:bg-slate-700"
          aria-label="Nạp lại hồ sơ mẫu"
        >
          <span className="md:hidden">Nạp lại</span>
          <span className="hidden md:inline">Nạp lại hồ sơ mẫu</span>
        </button>
        <ConnectionDot status={state.connection} />
        {USE_MOCKS && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Mock</span>}
      </div>
    </header>
  );
}
