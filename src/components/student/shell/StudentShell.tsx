import type { ReactNode } from 'react';
import { StudentBottomNav } from './StudentBottomNav';

/**
 * Nội dung Tab Sinh viên trong khung 740px: vùng cuộn + thanh điều hướng dưới.
 * Khung `relative` để Modal (absolute) phủ đúng màn hình điện thoại.
 * Tuấn có thể dùng component này trong /split để có đủ các tab.
 */
export function StudentShell({ children }: { children: ReactNode }) {
  return (
    <div className="theme-calm relative flex h-[740px] flex-col overflow-hidden bg-slate-50 text-slate-800">
      <div className="calm-scroll flex-1 overflow-x-hidden overflow-y-auto">
        {children}
      </div>
      <StudentBottomNav />
    </div>
  );
}
