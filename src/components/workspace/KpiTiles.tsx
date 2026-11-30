'use client';
import type { RiskAlert, VelocityPoint } from '@/types';
import { vnd } from './labels';

// Chủ file: Tuấn — D2-07.
export function KpiTiles({ alerts, velocity }: { alerts: RiskAlert[]; velocity: VelocityPoint[] }) {
  const before = velocity.filter((p) => p.minute >= '23:00');
  const baseline = before.length ? before.reduce((s, p) => s + p.bnplOrders, 0) / before.length : 1;
  const peak = velocity.reduce((m, p) => (p.bnplOrders > m.bnplOrders ? p : m), velocity[0] ?? { minute: '--', bnplOrders: 0, gmv: 0 });
  const open = alerts.filter((a) => a.status === 'OPEN' || a.status === 'DRAFTED').length;
  const resolved = alerts.filter((a) => a.status === 'RESOLVED').length;
  const tiles = [
    { label: 'Đỉnh đơn/phút', value: `${peak.bnplOrders}`, hint: `lúc ${peak.minute}` },
    { label: 'So với nền 23:50–23:59', value: `×${(peak.bnplOrders / baseline).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}`, hint: `nền ${Math.round(baseline)} đơn/phút` },
    { label: 'GMV phút đỉnh', value: vnd(peak.gmv), hint: 'Ví trả sau' },
    { label: 'Tài khoản cần xử lý', value: `${open}`, hint: `${resolved} đã triển khai gói` },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl bg-white p-4 shadow-sm">
          <dt className="text-xs text-slate-500">{t.label}</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{t.value}</dd>
          <dd className="text-xs text-slate-500">{t.hint}</dd>
        </div>
      ))}
    </dl>
  );
}
