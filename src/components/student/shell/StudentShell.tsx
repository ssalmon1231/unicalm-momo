import type { ReactNode } from 'react';
import { StudentBottomNav } from './StudentBottomNav';

/**
 * Nội dung Tab Sinh viên: vùng cuộn + thanh điều hướng dưới. Cao theo khung cha
 * ((student)/layout.tsx quyết định: 100dvh trên điện thoại, 740px trong khung desktop).
 * Khung `relative` để Modal (absolute) phủ đúng màn hình điện thoại.
 * Tuấn có thể dùng component này trong /split để có đủ các tab.
 */
export function StudentShell({ children }: { children: ReactNode }) {
  return (
    <div className="theme-calm relative flex h-full min-h-0 flex-col overflow-hidden bg-slate-50 text-slate-800">
      <div className="calm-scroll flex-1 overflow-x-hidden overflow-y-auto">
        {children}
      </div>
      <StudentBottomNav />
    </div>
  );
}
