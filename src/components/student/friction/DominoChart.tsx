'use client';
import { useState } from 'react';
import {
  Bar, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { DominoMonth, DominoResult } from '@/types';
import { formatDateVi, formatVnd, formatVndShort } from '@/lib/format';

/** Khớp bảng màu .theme-calm trong globals.css (emerald-600 / red-600). */
const POS = '#3f8a6f';
const NEG = '#c24d66';

function monthName(m: DominoMonth) {
  return `Th${Number(m.monthStart.slice(5, 7))}`;
}

/** Biểu đồ Domino 3 tháng: số dư cuối tháng T, T+1, T+2; tháng âm tô đỏ. Mọi số lấy từ DominoResult (engine). */
export function DominoChart({ domino }: { domino: DominoResult }) {
  const [scenario, setScenario] = useState<'withPurchase' | 'withoutPurchase'>('withPurchase');
  const months = domino[scenario].months;
  const data = months.map((m) => ({ name: `${m.label} · ${monthName(m)}`, closing: m.closing, month: m }));
  const zero = scenario === 'withPurchase' ? domino.firstZeroBalance : null;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="whitespace-nowrap text-xs font-semibold text-slate-700">Số dư cuối tháng</p>
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]" role="tablist" aria-label="Kịch bản">
          {([['withPurchase', 'Nếu mua'], ['withoutPurchase', 'Nếu không mua']] as const).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={scenario === k}
              onClick={() => setScenario(k)}
              className={`min-h-11 whitespace-nowrap rounded-md px-2 py-1 font-medium ${scenario === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 18, right: 4, bottom: 14, left: -8 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#575268' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatVndShort} tick={{ fontSize: 10, fill: '#9f9aaf' }} axisLine={false} tickLine={false} width={48} />
            <ReferenceLine y={0} stroke="#cdc9d8" strokeWidth={1} />
            <Tooltip
              cursor={{ fill: '#f7f6fa' }}
              formatter={(v) => [formatVnd(Number(v)), 'Số dư cuối tháng']}
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
            />
            <Bar dataKey="closing" radius={[8, 8, 8, 8]} maxBarSize={40} isAnimationActive={false}>
              {data.map((d) => <Cell key={d.name} fill={d.closing < 0 ? NEG : POS} />)}
              <LabelList
                dataKey="closing"
                content={(props) => {
                  const x = Number(props.x ?? 0), y = Number(props.y ?? 0);
                  const w = Number(props.width ?? 0), h = Number(props.height ?? 0);
                  const v = Number(props.value ?? 0);
                  // Cột âm: y là đường 0, h âm hoặc dương tùy phiên bản → đặt nhãn dưới đáy cột.
                  const bottom = Math.max(y, y + h);
                  const ty = v < 0 ? bottom + 13 : Math.min(y, y + h) - 5;
                  return (
                    <text x={x + w / 2} y={ty} textAnchor="middle" fontSize={11} fontWeight={600} fill={v < 0 ? NEG : '#2f2c3b'}>
                      {formatVndShort(v)}
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="mt-1 w-full text-[11px] text-slate-600">
        <caption className="sr-only">Chi tiết dòng tiền 3 tháng</caption>
        <thead>
          <tr className="text-slate-400">
            <th className="text-left font-normal" scope="col">Tháng</th>
            <th className="text-right font-normal" scope="col">Phải trả Ví trả sau</th>
            <th className="text-right font-normal" scope="col">Cuối tháng</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.label}>
              <th scope="row" className="text-left font-medium">{m.label}</th>
              <td className="text-right tabular-nums">
                {formatVnd(m.bnplDue)}
                {m.rolloverFee > 0 && <span className="text-red-600"> (phí gối đầu {formatVnd(m.rolloverFee)})</span>}
              </td>
              <td className={`text-right font-semibold tabular-nums ${m.closing < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                {m.closing > 0 ? '+' : ''}{formatVnd(m.closing)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {zero && (
        <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700">
          ⚠ Chạm mốc 0đ từ ngày {formatDateVi(zero.date)}
        </p>
      )}
    </div>
  );
}
