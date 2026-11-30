'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Trang gốc: ≥ 1280px → /split, nhỏ hơn → /student (Blueprint A6). */
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(window.matchMedia('(min-width: 1280px)').matches ? '/split' : '/student');
  }, [router]);
  return <p className="p-6 text-center text-slate-500">Đang mở UniCalm…</p>;
}
