'use client';
import Link from 'next/link';
import { useDemo } from '@/components/providers/DemoProvider';
import { StateBadge } from '@/components/student/home/StateBadge';
import { AirlockCard } from '@/components/student/home/AirlockCard';
import { InterventionBanner } from '@/components/student/home/InterventionBanner';
import { WalletCard } from '@/components/student/home/WalletCard';

const SHORTCUTS = [
  { href: '/student/sale', icon: '⚡', tone: 'bg-orange-100 text-orange-600', title: 'Vào Sàn Sale 12.12', desc: 'UniCalm đi cùng bạn lúc thanh toán' },
  { href: '/student/scan', icon: '🛡', tone: 'bg-violet-100 text-violet-700', title: 'Khiên chống lừa đảo', desc: 'Dán tin nhắn, link hoặc ảnh đáng ngờ' },
  { href: '/student/debt-exit', icon: '🧭', tone: 'bg-sky-100 text-sky-700', title: 'Kế hoạch Thoát nợ', desc: 'Mỗi ngày tiêu bao nhiêu là an toàn' },
] as const;

/** Tên gọi tiếng Việt là chữ cuối: "Nguyễn Thị Linh" → "Linh". */
function givenName(fullName: string) {
  return fullName.trim().split(/\s+/).pop() ?? fullName;
}

// Chủ file: Hào — D1-08 StudentHome.
export default function StudentHomePage() {
  const { state, primaryStudent: s } = useDemo();
  if (!s) return null;
  const nextBill = state.bills
    .filter((b) => b.studentId === s.id && b.status === 'OPEN')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const name = givenName(s.fullName);

  return (
    <>
      <InterventionBanner />

      {/* Khối đầu trang: chào hỏi + ngân sách sale đã tự khóa */}
      <section className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-brand-soft via-white to-violet-50 px-4 pb-5 pt-5">
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-brand/10 blur-2xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-violet-200/40 blur-2xl" />

        <header className="relative flex items-center gap-3">
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-semibold text-white shadow-[0_6px_16px_-6px_rgb(165_0_100/0.6)]">
            {name.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-slate-900">Chào {name} 👋</h1>
            <p className="truncate text-xs text-slate-500">{s.fullName} · {s.schoolLabel}</p>
          </div>
          <StateBadge state={s.accountState} />
        </header>

        <p className="relative mt-3 text-sm text-slate-600">Hôm nay mình đi chậm thôi, UniCalm canh giỏ hàng giúp bạn. 🌿</p>

        <div className="relative mt-4">
          <AirlockCard student={s} demoClock={state.session?.demoClock} saleStart={state.session?.saleStart} />
        </div>
      </section>

      <div className="space-y-4 p-4">
        <WalletCard student={s} nextBill={nextBill} />

        <nav aria-label="Lối tắt">
          <h2 className="mb-2 px-1 text-sm font-semibold text-slate-700">Lối tắt</h2>
          <ul className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-[0_1px_2px_rgb(36_33_47/0.04),0_6px_20px_-8px_rgb(36_33_47/0.08)]">
            {SHORTCUTS.map((x, i) => (
              <li key={x.href} className={i > 0 ? 'border-t border-slate-100' : ''}>
                <Link href={x.href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-slate-50 focus-visible:bg-slate-50">
                  <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg ${x.tone}`}>{x.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">{x.title}</span>
                    <span className="block text-xs text-slate-500">{x.desc}</span>
                  </span>
                  <span aria-hidden className="text-slate-300">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p className="rounded-3xl bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-800">
          <span className="font-semibold">🌿 Mẹo bình tĩnh:</span> thêm món vào giỏ rồi chờ 24 giờ. Nếu hôm sau vẫn muốn, đó mới là nhu cầu thật.
        </p>
      </div>
    </>
  );
}
