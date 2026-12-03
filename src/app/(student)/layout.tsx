'use client';
import Link from 'next/link';
import { StudentShell } from '@/components/student/shell/StudentShell';
import { useEmbedded } from '@/components/shell/useEmbedded';

/**
 * Khung của ứng dụng Sinh viên (Hào dựng nội dung, Tuấn giữ khung hiển thị).
 * - Điện thoại/tablet (< lg): app chiếm trọn màn hình, KHÔNG viền, KHÔNG khung → không còn cảnh
 *   "điện thoại trong điện thoại" khi mở bằng máy thật.
 * - Desktop (≥ lg): giữ khung 395px ở giữa để đúng tỉ lệ màn hình điện thoại, kèm chú thích
 *   nói rõ đang ở chế độ Sinh viên và đường sang góc nhìn Quản trị.
 * - Trong iframe của /split (embedded) không có TopBar nên khung cao đúng 100dvh.
 */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const embedded = useEmbedded();
  return (
    <main className="lg:py-6">
      <div
        className={`relative mx-auto w-full overflow-hidden bg-white lg:h-[740px] lg:w-[395px] lg:max-w-full lg:rounded-[2.5rem] lg:border-[10px] lg:border-slate-900 lg:shadow-xl ${
          embedded ? 'h-[100dvh]' : 'h-[calc(100dvh-3.5rem)]'
        }`}
      >
        <StudentShell>{children}</StudentShell>
      </div>
      <div className="mx-auto mt-3 hidden max-w-[400px] px-2 text-center text-xs leading-relaxed text-slate-500 lg:block">
        <p>Bạn đang xem bản dành cho <b className="text-slate-700">sinh viên</b>.</p>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>Xem phía ngân hàng:</span>
          <Link href="/workspace" className="whitespace-nowrap font-semibold text-pink-700 hover:underline">
            Quản trị
          </Link>
          <span aria-hidden className="text-slate-300">·</span>
          <Link href="/split" className="whitespace-nowrap font-semibold text-pink-700 hover:underline">
            Demo 2 cột
          </Link>
        </p>
      </div>
    </main>
  );
}
