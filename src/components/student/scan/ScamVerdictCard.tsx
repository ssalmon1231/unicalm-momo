'use client';
import Link from 'next/link';
import type { ApiMeta, ScanScamResponse } from '@/types';
import { AiSourceTag } from '@/components/ui/AiSourceTag';
import { RedFlagHighlighter } from './RedFlagHighlighter';

const VERDICT = {
  SCAM: {
    label: 'Lừa đảo',
    cardCls: 'from-red-600 via-red-700 to-red-800',
    trackStroke: 'rgba(255,255,255,0.22)',
    icon: '⛔',
  },
  SUSPICIOUS: {
    label: 'Đáng ngờ',
    cardCls: 'from-amber-500 via-[#b77e20] to-amber-800',
    trackStroke: 'rgba(255,255,255,0.24)',
    icon: '⚠️',
  },
  LIKELY_SAFE: {
    label: 'Có vẻ an toàn',
    cardCls: 'from-emerald-600 via-emerald-700 to-emerald-800',
    trackStroke: 'rgba(255,255,255,0.24)',
    icon: '✅',
  },
} as const;

const SCAM_TYPE: Record<ScanScamResponse['scamType'], string> = {
  FAKE_SHIPPER: 'Giả mạo shop / shipper',
  ZERO_DONG_VOUCHER: 'Voucher 0đ giả',
  BNPL_CASHOUT: 'Rút tiền / đáo hạn Ví trả sau',
  PHISHING_LINK: 'Link giả mạo',
  OTHER: 'Kiểu lừa khác',
  NONE: 'Không phát hiện',
};

function RiskGauge({ score, trackStroke }: { score: number; trackStroke: string }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 24;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 60 60" className="h-16 w-16 -rotate-90">
        <circle cx="30" cy="30" r={r} fill="none" stroke={trackStroke} strokeWidth="5" />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-sm font-bold leading-none tabular-nums">{clamped}</span>
        <span className="mt-0.5 text-[9px] font-medium opacity-80">/100</span>
      </div>
    </div>
  );
}

export function ScamVerdictCard({ result, meta, sourceText }: { result: ScanScamResponse; meta: ApiMeta; sourceText: string }) {
  const v = VERDICT[result.verdict];
  return (
    <div className="calm-fade-in space-y-3">
      {/* Thẻ kết luận kèm đồng hồ điểm rủi ro */}
      <div className={`relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br p-4 text-white shadow-[0_14px_30px_-14px_rgb(33_29_41/0.4)] ${v.cardCls}`}>
        <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-xl" />
        <div className="relative flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">Kết luận từ Khiên</p>
          <span className="rounded-full bg-white/95 px-1 py-0.5 text-slate-800 shadow-xs">
            <AiSourceTag source={meta.source} />
          </span>
        </div>

        <div className="relative mt-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-bold leading-tight tracking-tight">{v.icon} {v.label}</p>
            <p className="mt-1 text-xs font-medium text-white/90">{SCAM_TYPE[result.scamType]}</p>
            <p className="mt-0.5 text-[11px] text-white/80 tabular-nums">Mức rủi ro {result.riskScore}/100</p>
          </div>
          <RiskGauge score={result.riskScore} trackStroke={v.trackStroke} />
        </div>
      </div>

      {sourceText && result.redFlags.length > 0 && (
        <section className="rounded-[1.5rem] border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Câu thao túng được tô sáng</h2>
            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
              {result.redFlags.length} điểm nghi vấn
            </span>
          </div>
          <RedFlagHighlighter text={sourceText} flags={result.redFlags} />
        </section>
      )}

      {result.redFlags.length > 0 && (
        <section className="rounded-[1.5rem] border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <h2 className="mb-2.5 text-sm font-bold text-slate-900">Dấu hiệu nguy hiểm</h2>
          <ul className="space-y-2">
            {result.redFlags.map((f) => (
              <li
                key={f.quoteVi}
                className={`rounded-2xl border p-3 text-xs ${
                  f.severity === 'CRITICAL'
                    ? 'border-red-200/80 bg-red-50/55'
                    : 'border-amber-200/80 bg-amber-50/55'
                }`}
              >
                <p className="font-bold text-slate-900">“{f.quoteVi}”</p>
                <p className="mt-1 leading-relaxed text-slate-700">{f.tacticVi}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.nextMovesVi.length > 0 && (
        <section className="rounded-[1.5rem] border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <h2 className="mb-1 text-sm font-bold text-slate-900">Kịch bản kẻ gian nếu bạn làm theo</h2>
          <p className="mb-3 text-[11px] text-slate-500">Hiểu trước bước tiếp theo để bình tĩnh dừng lại</p>
          <ol className="relative ml-2.5 space-y-3 border-l-2 border-red-200 pl-4">
            {result.nextMovesVi.map((m, i) => (
              <li key={m} className="relative rounded-xl bg-calm-paper px-3 py-2 text-xs leading-relaxed text-slate-800">
                <span className="absolute -left-[27px] top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white ring-2 ring-white">
                  {i + 1}
                </span>
                {m}
              </li>
            ))}
          </ol>
        </section>
      )}

      {result.safeActionsVi.length > 0 && (
        <section className="rounded-[1.5rem] border border-emerald-200/80 bg-emerald-50 p-3.5">
          <h2 className="mb-2 text-sm font-bold text-emerald-900">Bạn nên làm ngay</h2>
          <ul className="space-y-1.5 text-xs text-emerald-900">
            {result.safeActionsVi.map((a) => (
              <li key={a} className="flex items-start gap-2 leading-relaxed">
                <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 8.5L6.5 11.5L12.5 5" />
                </svg>
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-[1.5rem] border border-brand/20 bg-gradient-to-br from-brand-soft/80 via-white to-calm-blush p-4">
        <p className="text-sm font-bold text-brand">{result.safeExit.titleVi}</p>
        <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
          {result.safeExit.stepsVi.map((s) => (
            <li key={s} className="flex items-start gap-2 leading-relaxed">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              <span>{s}</span>
            </li>
          ))}
        </ul>
        {result.safeExit.ctaRoute && (
          <Link
            href={result.safeExit.ctaRoute}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_-8px_rgb(165_0_100/0.6)] transition hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span>Xem lối thoát nợ an toàn</span>
            <span aria-hidden>→</span>
          </Link>
        )}
      </section>
    </div>
  );
}
