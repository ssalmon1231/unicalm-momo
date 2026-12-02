'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type NavKey = 'home' | 'sale' | 'scan' | 'debt';

const NAV: { href: string; label: string; key: NavKey }[] = [
  { href: '/student', label: 'Trang chủ', key: 'home' },
  { href: '/student/sale', label: 'Sale 12.12', key: 'sale' },
  { href: '/student/scan', label: 'Quét lừa', key: 'scan' },
  { href: '/student/debt-exit', label: 'Thoát nợ', key: 'debt' },
];

function NavIcon({ id, active }: { id: NavKey; active: boolean }) {
  const fill = active ? 'currentColor' : 'none';
  const fillOpacity = active ? 0.14 : 0;

  if (id === 'home') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.8L12 4l8 6.8V19a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19v-8.2z" fill={fill} fillOpacity={fillOpacity} />
        <path d="M9.5 20.8v-5.5a2.5 2.5 0 0 1 5 0v5.5" />
      </svg>
    );
  }
  if (id === 'sale') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 2.5L4.5 13.5H12l-1 8 8.5-11H12l1-8z" fill={fill} fillOpacity={fillOpacity} />
      </svg>
    );
  }
  if (id === 'scan') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6l7-3z" fill={fill} fillOpacity={fillOpacity} />
        <path d="M9.5 12l1.8 1.8 3.7-3.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill={fill} fillOpacity={fillOpacity} />
      <path d="M14.8 9.2l-1.6 4.4-4.4 1.6 1.6-4.4 4.4-1.6z" />
    </svg>
  );
}

export function StudentBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Điều hướng Tab Sinh viên"
      className="grid shrink-0 grid-cols-4 border-t border-slate-200/80 bg-white/95 px-1.5 py-1.5 text-center text-[11px] shadow-[0_-6px_20px_-14px_rgb(33_29_41/0.16)] backdrop-blur"
    >
      {NAV.map((n) => {
        const active = n.href === '/student' ? pathname === '/student' : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? 'page' : undefined}
            className={`group flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${
              active ? 'font-bold text-brand' : 'font-medium text-slate-500 hover:text-slate-800'
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                active ? 'bg-brand-soft text-brand' : 'group-hover:bg-slate-100'
              }`}
            >
              <NavIcon id={n.key} active={active} />
            </span>
            <span className="leading-none">{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
