import Link from 'next/link';
import { PhoneFrame } from '@/components/shell/PhoneFrame';

// Chủ file: Người 1. Khung điện thoại + thanh điều hướng dưới.
const NAV = [
  { href: '/student', label: 'Trang chủ' },
  { href: '/student/sale', label: 'Sale 12.12' },
  { href: '/student/scan', label: 'Quét lừa' },
  { href: '/student/debt-exit', label: 'Thoát nợ' },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="py-6">
      <PhoneFrame>
        <div className="flex min-h-full flex-col">
          <div className="flex-1">{children}</div>
          <nav className="sticky bottom-0 grid grid-cols-4 border-t border-slate-200 bg-white text-center text-xs">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="py-3 text-slate-600 hover:text-pink-700">{n.label}</Link>
            ))}
          </nav>
        </div>
      </PhoneFrame>
    </main>
  );
}
