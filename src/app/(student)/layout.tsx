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
      <p className="mx-auto mt-3 hidden max-w-[420px] px-2 text-center text-xs leading-relaxed text-slate-500 lg:block">
        Đang ở chế độ <b className="text-slate-700">Sinh viên</b> — đúng trải nghiệm trên điện thoại. Góc nhìn ngân hàng:
        <Link href="/workspace" className="mx-1 font-semibold text-pink-700 hover:underline">Quản trị</Link>
        ·
        <Link href="/split" className="mx-1 font-semibold text-pink-700 hover:underline">Demo 2 cột</Link>
      </p>
    </main>
  );
}
