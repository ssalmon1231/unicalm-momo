'use client';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { isWelcomeSeen, setWelcomeSeen, subscribeWelcome } from '@/components/student/profile/profileStorage';

/** true = nên phủ màn chào: phiên đã nạp xong, chưa có hồ sơ self và chưa bấm "Xem hồ sơ mẫu". */
export function useShowWelcome(hasSelf: boolean, ready: boolean): boolean {
  // Server snapshot = đã xem để lần render đầu không nháy màn chào; sau hydrate đọc localStorage.
  const seen = useSyncExternalStore(subscribeWelcome, isWelcomeSeen, () => true);
  return ready && !hasSelf && !seen;
}

/** Màn chào lần đầu (H4): phủ toàn khung điện thoại, chọn tạo hồ sơ hoặc xem hồ sơ mẫu. */
export function Welcome({ sampleName }: { sampleName: string }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end overflow-hidden bg-gradient-to-b from-calm-blush via-calm-paper to-calm-mist px-5 pb-7 pt-10">
      <svg viewBox="0 0 360 220" className="pointer-events-none absolute inset-x-0 top-0 h-64 w-full opacity-80" fill="none" aria-hidden="true">
        <circle cx="312" cy="36" r="92" fill="#fcebf4" />
        <circle cx="40" cy="170" r="78" fill="#d8ece1" fillOpacity="0.7" />
      </svg>

      <div className="relative mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-xs ring-1 ring-slate-200/70">
          <span aria-hidden className="h-2 w-2 rounded-full bg-brand" />
          UniCalm
          <span className="font-normal text-slate-400">· MoMo</span>
        </span>
        <h1 className="mt-5 text-2xl font-bold leading-snug tracking-tight text-slate-900">
          Tiêu tiền chậm lại,<br />để tháng sau nhẹ hơn.
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-slate-600">
          UniCalm đọc giỏ hàng, báo trước khi bạn vượt ngân sách và cùng bạn lập kế hoạch thoát nợ — dựa trên đúng số tiền bạn khai.
        </p>
      </div>

      <div className="relative space-y-2.5">
        <Link
          href="/student/profile"
          className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgb(165_0_100/0.55)] transition hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Tạo hồ sơ của tôi (1 phút)
        </Link>
        <button
          type="button"
          onClick={() => setWelcomeSeen()}
          className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 text-center text-[13px] font-semibold text-slate-700 shadow-[0_1px_2px_rgb(33_29_41/0.04)] transition hover:border-brand/30 hover:bg-brand-soft/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Xem hồ sơ mẫu ({sampleName}, dữ liệu mô phỏng)
        </button>
        <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-400">
          Không cần tài khoản. Bạn có thể xóa hồ sơ bất cứ lúc nào.
        </p>
      </div>
    </div>
  );
}
