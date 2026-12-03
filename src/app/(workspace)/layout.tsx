import Link from 'next/link';

/**
 * Khung góc nhìn Quản trị (Fintech Risk Workspace) — Tuấn.
 * Đây là chế độ riêng, không trộn với ứng dụng Sinh viên: luôn có lối quay lại rõ ràng.
 */
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-4 text-sm md:block">
        <p className="mb-1 font-semibold text-slate-900">Fintech Risk Workspace</p>
        <p className="mb-3 text-xs leading-relaxed text-slate-500">Góc nhìn đội vận hành rủi ro, không phải người dùng.</p>
        <Link href="/workspace" className="block rounded px-2 py-1.5 font-medium hover:bg-slate-100">Radar Sale 0h00</Link>
        <Link href="/student" className="mt-4 block rounded px-2 py-1.5 text-pink-700 hover:bg-pink-50">← Ứng dụng sinh viên</Link>
      </aside>
      <main className="flex-1 p-4 md:p-6">
        <Link href="/student" className="mb-3 inline-block rounded-lg border border-pink-200 bg-pink-50 px-3 py-1.5 text-sm font-semibold text-pink-700 md:hidden">
          ← Ứng dụng sinh viên
        </Link>
        {children}
      </main>
    </div>
  );
}
