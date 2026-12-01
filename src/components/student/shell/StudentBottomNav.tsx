'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/student', label: 'Trang chủ', icon: '⌂' },
  { href: '/student/sale', label: 'Sale 12.12', icon: '⚡' },
  { href: '/student/scan', label: 'Quét lừa', icon: '🛡' },
  { href: '/student/debt-exit', label: 'Thoát nợ', icon: '↗' },
];

export function StudentBottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng Tab Sinh viên" className="grid shrink-0 grid-cols-4 border-t border-slate-100 bg-white/95 text-center text-[11px] backdrop-blur">
      {NAV.map((n) => {
        const active = n.href === '/student' ? pathname === '/student' : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 ${active ? 'font-semibold text-brand' : 'text-slate-500 hover:text-brand'}`}
          >
            <span aria-hidden className="text-base leading-none">{n.icon}</span>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
