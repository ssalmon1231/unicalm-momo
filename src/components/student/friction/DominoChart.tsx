'use client';
import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { DominoMonth, DominoResult } from '@/types';
import { formatDateVi, formatVnd, formatVndShort } from '@/lib/format';

/** Khớp bảng màu .theme-calm trong globals.css (emerald-600 / red-600). */
const POS = '#377f65';
const NEG = '#b8425c';

function monthName(m: DominoMonth) {
  return `Th${Number(m.monthStart.slice(5, 7))}`;
}

/** Biểu đồ Domino 3 tháng: số dư cuối tháng T, T+1, T+2; tháng âm tô hồng đất. Mọi số lấy từ DominoResult (engine). */
export function DominoChart({ domino }: { domino: DominoResult }) {
  const [scenario, setScenario] = useState<'withPurchase' | 'withoutPurchase'>('withPurchase');
  const months = domino[scenario].months;
  const data = months.map((m) => ({ name: `${m.label} · ${monthName(m)}`, closing: m.closing, month: m }));
  const zero = scenario === 'withPurchase' ? domino.firstZeroBalance : null;
  const hasDeficit = months.some((m) => m.closing < 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-800">Số dư cuối tháng</p>
          <p className="text-[11px] text-slate-500">
            {scenario === 'withPurchase' ? 'Khi chốt giỏ này' : 'Khi giữ nguyên ví'}
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px]" role="tablist" aria-label="Kịch bản">
          {([['withPurchase', 'Nếu mua'], ['withoutPurchase', 'Nếu không mua']] as const).map(([k, label]) => {
            const active = scenario === k;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScenario(k)}
                className={`min-h-11 whitespace-nowrap rounded-[10px] px-2.5 py-1 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${
                  active
                    ? k === 'withPurchase' && hasDeficit
                      ? 'bg-white text-red-700 shadow-sm'
                      : 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-44 w-full rounded-2xl bg-slate-50/90 px-1 pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 8, bottom: 16, left: -8 }}>
            <CartesianGrid vertical={false} stroke="#e7e0d8" strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#554e61', fontWeight: 500 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatVndShort} tick={{ fontSize: 10, fill: '#9d94a6' }} axisLine={false} tickLine={false} width={48} />
            <ReferenceLine y={0} stroke="#b9b0a6" strokeWidth={1.25} />
            <Tooltip
              cursor={{ fill: 'rgba(165, 0, 100, 0.04)' }}
              formatter={(v) => [formatVnd(Number(v)), 'Số dư cuối tháng']}
              contentStyle={{
                fontSize: 12,
                borderRadius: 12,
                border: '1px solid #e5ded6',
                boxShadow: '0 8px 20px -8px rgba(33,29,41,0.18)',
              }}
            />
            <Bar dataKey="closing" radius={[10, 10, 10, 10]} maxBarSize={38} isAnimationActive={false}>
              {data.map((d) => <Cell key={d.name} fill={d.closing < 0 ? NEG : POS} />)}
              <LabelList
                dataKey="closing"
                content={(props) => {
                  const x = Number(props.x ?? 0), y = Number(props.y ?? 0);
                  const w = Number(props.width ?? 0), h = Number(props.height ?? 0);
                  const v = Number(props.value ?? 0);
                  // Cột âm: y là đường 0, h âm hoặc dương tùy phiên bản → đặt nhãn dưới đáy cột.
                  const bottom = Math.max(y, y + h);
                  const ty = v < 0 ? bottom + 13 : Math.min(y, y + h) - 6;
                  return (
                    <text x={x + w / 2} y={ty} textAnchor="middle" fontSize={11} fontWeight={700} fill={v < 0 ? NEG : '#296550'}>
                      {formatVndShort(v)}
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="w-full border-separate border-spacing-y-1 text-[11px] text-slate-600">
        <caption className="sr-only">Chi tiết dòng tiền 3 tháng</caption>
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-400">
            <th className="px-2 pb-0.5 text-left font-semibold" scope="col">Tháng</th>
            <th className="px-2 pb-0.5 text-right font-semibold" scope="col">Trả Ví trả sau</th>
            <th className="px-2 pb-0.5 text-right font-semibold" scope="col">Cuối tháng</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.label} className={m.closing < 0 ? 'bg-red-50/70' : 'bg-slate-50/75'}>
              <th scope="row" className="rounded-l-xl px-2 py-2 text-left font-semibold text-slate-800">
                <span>{m.label}</span>
                <span className="ml-1 font-normal text-slate-400">{monthName(m)}</span>
              </th>
              <td className="px-2 py-2 text-right tabular-nums text-slate-700">
                <span>{formatVnd(m.bnplDue)}</span>
                {m.rolloverFee > 0 && (
                  <span className="mt-0.5 block text-[10px] font-medium text-red-600">
                    + phí gối đầu {formatVnd(m.rolloverFee)}
                  </span>
                )}
              </td>
              <td className={`rounded-r-xl px-2 py-2 text-right font-bold tabular-nums ${m.closing < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                {m.closing > 0 ? '+' : ''}{formatVnd(m.closing)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {zero && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200/80 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-800">
          <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-red-600" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 3.2L17.8 16.5H2.2L10 3.2z" />
            <path d="M10 8v3.5" />
            <circle cx="10" cy="14" r="0.6" fill="currentColor" />
          </svg>
          <span>Chạm mốc 0đ từ ngày {formatDateVi(zero.date)}</span>
        </div>
      )}
    </div>
  );
}
