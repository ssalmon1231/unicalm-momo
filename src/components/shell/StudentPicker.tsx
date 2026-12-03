'use client';
import { useDemo } from '@/components/providers/DemoProvider';
import { useHydrated } from './useHydrated';

/**
 * Chọn sinh viên hiển thị trên điện thoại (Tuấn). Đổi ở đây = đổi cho cả phiên demo:
 * Workspace mở đúng cảnh báo, điện thoại trong /split và máy khác mở cùng ?session= đổi theo.
 */
export function StudentPicker() {
  const { state, primaryStudent, selectStudent } = useDemo();
  const hydrated = useHydrated();
  // Trước khi có phiên thật, state.profiles còn là dữ liệu mẫu → không hiện tên ai cả.
  if (!hydrated || state.sessionId === null || state.profiles.length < 2) return null;
  const profiles = [...state.profiles].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="hidden md:inline text-slate-600">Điện thoại:</span>
      <select
        value={primaryStudent?.id ?? ''}
        onChange={(e) => selectStudent(e.target.value || null)}
        className="max-w-24 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-ellipsis sm:max-w-40"
        aria-label="Sinh viên hiển thị trên điện thoại"
      >
        {profiles.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
      </select>
    </label>
  );
}
