'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Trang gốc: mở thẳng ứng dụng Sinh viên (chế độ người dùng) trên mọi khổ màn hình.
 * Góc nhìn Quản trị nằm ở /workspace, bản 2 cột ở /split — chuyển bằng thanh trên cùng.
 */
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/student');
  }, [router]);
  return <p className="p-6 text-center text-slate-500">Đang mở UniCalm…</p>;
}
