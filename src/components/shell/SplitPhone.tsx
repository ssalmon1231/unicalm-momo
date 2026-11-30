'use client';
import type { ReactNode } from 'react';
import { useDemo } from '@/components/providers/DemoProvider';
import { PhoneFrame } from './PhoneFrame';

/**
 * Khung điện thoại bên phải của /split (Tuấn).
 * - Chế độ thật: nhúng /student?session=<id> bằng iframe → đủ mọi tab, điều hướng và modal của Hào chạy
 *   nguyên vẹn bên trong điện thoại; đồng bộ với Workspace qua Supabase Realtime (cùng phiên).
 * - Chế độ mock: không có Realtime giữa 2 trang, nên render tại chỗ (dùng chung state) với `fallback`.
 */
export function SplitPhone({ fallback }: { fallback: ReactNode }) {
  const { isLive, state } = useDemo();
  if (!isLive) return <PhoneFrame>{fallback}</PhoneFrame>;
  if (!state.sessionId) {
    return <PhoneFrame><p className="p-6 text-center text-sm text-slate-500">Đang mở phiên demo…</p></PhoneFrame>;
  }
  return (
    <iframe
      key={state.sessionId}
      src={`/student?session=${state.sessionId}`}
      title="Tab Sinh viên"
      className="mx-auto block h-[836px] w-[395px] max-w-full border-0"
    />
  );
}
