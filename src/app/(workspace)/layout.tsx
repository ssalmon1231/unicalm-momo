import Link from 'next/link';

// Chủ file: Người 3.
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-4 text-sm md:block">
        <p className="mb-3 font-semibold text-slate-500">Fintech Risk Workspace</p>
        <Link href="/workspace" className="block rounded px-2 py-1.5 hover:bg-slate-100">Radar Sale 0h00</Link>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
