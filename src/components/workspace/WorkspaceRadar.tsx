'use client';
import Link from 'next/link';
import { useDemo } from '@/components/providers/DemoProvider';

// Chủ file: Người 3 — D2-07. Placeholder: bảng tài khoản bị gắn cờ xếp theo điểm.
export function WorkspaceRadar() {
  const { state } = useDemo();
  const rows = [...state.alerts].sort((a, b) => b.chronicScore - a.chronicScore);
  const nameOf = (id: string) => state.profiles.find((p) => p.id === id)?.fullName ?? id;
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-bold">Radar bão Sale 0h00</h1>
      <table className="w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
        <thead className="bg-slate-100 text-left">
          <tr><th className="p-2">Tài khoản</th><th className="p-2">Loại cảnh báo</th><th className="p-2">Mức</th><th className="p-2">Điểm</th></tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className="border-t border-slate-100">
              <td className="p-2"><Link className="text-pink-700 underline" href={`/workspace/alerts/${a.id}`}>{nameOf(a.studentId)}</Link></td>
              <td className="p-2">{a.alertType}</td>
              <td className="p-2">{a.severity}</td>
              <td className="p-2 font-semibold">{a.chronicScore}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-400">TODO Người 3: KpiTiles, VelocityChart 23:50–00:10 (D2-07)</p>
    </section>
  );
}
