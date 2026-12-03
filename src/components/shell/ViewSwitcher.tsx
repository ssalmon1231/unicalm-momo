'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Thứ tự có chủ đích: chế độ người dùng trước, góc nhìn quản trị sau.
const VIEWS = [
  { href: '/student', label: 'Sinh viên', match: '/student', className: '' },
  { href: '/workspace', label: 'Quản trị', match: '/workspace', className: '' },
  // Demo 2 cột chỉ hiện trên màn hình ≥ 1280px (Blueprint A6)
  { href: '/split', label: 'Demo 2 cột', match: '/split', className: 'hidden xl:inline-flex' },
] as const;

export function ViewSwitcher() {
  const pathname = usePathname();
  return (
    <nav aria-label="Chuyển chế độ xem" className="inline-flex rounded-lg bg-slate-100 p-1 text-sm">
      {VIEWS.map((v) => {
        const active = pathname.startsWith(v.match);
        return (
          <Link
            key={v.href}
            href={v.href}
            aria-current={active ? 'page' : undefined}
            className={`${v.className || 'inline-flex'} items-center rounded-md px-3 py-1.5 font-medium transition ${
              active ? 'bg-white text-pink-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {v.label}
          </Link>
        );
      })}
    </nav>
  );
}
