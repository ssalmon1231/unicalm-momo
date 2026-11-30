import type { ReactNode } from 'react';

/** Khung điện thoại 375px cho Tab Sinh viên (Người 3 sở hữu, Người 1 dùng). */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-[375px] max-w-full overflow-hidden rounded-[2.5rem] border-[10px] border-slate-900 bg-white shadow-xl">
      <div className="h-[740px] overflow-y-auto">{children}</div>
    </div>
  );
}
