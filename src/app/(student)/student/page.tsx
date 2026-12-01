'use client';
import Link from 'next/link';
import { useDemo } from '@/components/providers/DemoProvider';
import { StateBadge } from '@/components/student/home/StateBadge';
import { AirlockCard } from '@/components/student/home/AirlockCard';
import { InterventionBanner } from '@/components/student/home/InterventionBanner';
import { WalletCard } from '@/components/student/home/WalletCard';

// Chủ file: Hào — D1-08 StudentHome.
export default function StudentHomePage() {
  const { state, primaryStudent: s } = useDemo();
  if (!s) return null;
  const nextBill = state.bills
    .filter((b) => b.studentId === s.id && b.status === 'OPEN')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  return (
    <>
    <InterventionBanner />
    <section className="space-y-3 p-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500">Chào bạn, hôm nay mình đi chậm thôi 🌿</p>
          <h1 className="text-lg font-semibold text-slate-900">{s.fullName}</h1>
          <p className="text-xs text-slate-500">{s.schoolLabel}</p>
        </div>
        <StateBadge state={s.accountState} />
      </header>

      <AirlockCard student={s} demoClock={state.session?.demoClock} saleStart={state.session?.saleStart} />
      <WalletCard student={s} nextBill={nextBill} />

      <div className="grid grid-cols-2 gap-3">
        <Link href="/student/sale" className="rounded-3xl bg-gradient-to-br from-orange-400 to-pink-500 p-4 text-white shadow-sm">
          <span className="text-xl" aria-hidden>⚡</span>
          <p className="mt-1 text-sm font-semibold">Vào Sàn Sale 12.12</p>
          <p className="text-[11px] opacity-90">UniCalm đi cùng bạn lúc thanh toán</p>
        </Link>
        <Link href="/student/scan" className="rounded-3xl border border-violet-100 bg-violet-50 p-4 text-violet-900 shadow-sm">
          <span className="text-xl" aria-hidden>🛡</span>
          <p className="mt-1 text-sm font-semibold">Khiên chống lừa đảo</p>
          <p className="text-[11px] text-violet-800/80">Dán tin nhắn đáng ngờ để kiểm tra</p>
        </Link>
      </div>
    </section>
    </>
  );
}
