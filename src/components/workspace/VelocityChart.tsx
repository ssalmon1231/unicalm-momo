'use client';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { VelocityPoint } from '@/types';
import { vnd } from './labels';

// Chủ file: Tuấn — D2-07. Số đơn Ví trả sau mỗi phút, 23:50–00:10.
export function VelocityChart({ data }: { data: VelocityPoint[] }) {
  return (
    <figure className="rounded-xl bg-white p-4 shadow-sm">
      <figcaption className="mb-2 flex items-baseline justify-between">
        <span className="font-semibold">Đơn Ví trả sau mỗi phút</span>
        <span className="text-xs text-slate-500">23:50–00:10 · đêm 11/12</span>
      </figcaption>
      <div className="h-56" role="img" aria-label="Biểu đồ số đơn Ví trả sau mỗi phút, tăng vọt sau 00:00">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 20, bottom: 0, left: -16 }}>
            <defs>
              <linearGradient id="vel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#db2777" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#db2777" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="minute" tick={{ fontSize: 11, fill: '#64748b' }} interval={4} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
            <ReferenceLine x="00:00" stroke="#475569" strokeDasharray="4 4"
              label={{ value: 'Mở sale 0h00', position: 'insideTopLeft', fontSize: 11, fill: '#334155' }} />
            <Tooltip
              cursor={{ stroke: '#94a3b8', strokeWidth: 1 }}
              formatter={(value, _name, item) => {
                const p = item?.payload as VelocityPoint | undefined;
                return [`${value} đơn${p ? ` · ${vnd(p.gmv)}` : ''}`, 'Ví trả sau'];
              }}
              labelFormatter={(l) => `Lúc ${l}`}
              contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0', fontSize: 12 }}
            />
            <Area type="monotone" dataKey="bnplOrders" stroke="#db2777" strokeWidth={2} fill="url(#vel)"
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
