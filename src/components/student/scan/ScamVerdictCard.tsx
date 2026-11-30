'use client';
import Link from 'next/link';
import type { ApiMeta, ScanScamResponse } from '@/types';
import { AiSourceTag } from '@/components/ui/AiSourceTag';
import { RedFlagHighlighter } from './RedFlagHighlighter';

const VERDICT = {
  SCAM: { label: 'Lừa đảo', cls: 'bg-red-600', icon: '⛔' },
  SUSPICIOUS: { label: 'Đáng ngờ', cls: 'bg-amber-500', icon: '⚠️' },
  LIKELY_SAFE: { label: 'Có vẻ an toàn', cls: 'bg-emerald-600', icon: '✅' },
} as const;

const SCAM_TYPE: Record<ScanScamResponse['scamType'], string> = {
  FAKE_SHIPPER: 'Giả mạo shop / shipper',
  ZERO_DONG_VOUCHER: 'Voucher 0đ giả',
  BNPL_CASHOUT: 'Rút tiền / đáo hạn Ví trả sau',
  PHISHING_LINK: 'Link giả mạo',
  OTHER: 'Kiểu lừa khác',
  NONE: 'Không phát hiện',
};

export function ScamVerdictCard({ result, meta, sourceText }: { result: ScanScamResponse; meta: ApiMeta; sourceText: string }) {
  const v = VERDICT[result.verdict];
  return (
    <div className="space-y-3">
      <div className={`rounded-2xl p-4 text-white shadow ${v.cls}`}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide opacity-90">Kết luận</p>
          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-800"><AiSourceTag source={meta.source} /></span>
        </div>
        <p className="mt-1 text-2xl font-extrabold">{v.icon} {v.label}</p>
        <p className="text-sm opacity-95">{SCAM_TYPE[result.scamType]} · Mức rủi ro {result.riskScore}/100</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/30">
          <div className="h-full rounded-full bg-white" style={{ width: `${result.riskScore}%` }} />
        </div>
      </div>

      {sourceText && result.redFlags.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-sm font-semibold">Câu thao túng được tô sáng</p>
          <RedFlagHighlighter text={sourceText} flags={result.redFlags} />
        </section>
      )}

      {result.redFlags.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-sm font-semibold">Dấu hiệu nguy hiểm</p>
          <ul className="space-y-2">
            {result.redFlags.map((f) => (
              <li key={f.quoteVi} className="text-xs">
                <p className="font-semibold text-slate-800">“{f.quoteVi}”</p>
                <p className="text-slate-600">{f.tacticVi}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.nextMovesVi.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-sm font-semibold">Bước tiếp theo của kẻ lừa nếu bạn làm theo</p>
          <ol className="relative ml-2 space-y-3 border-l-2 border-red-200 pl-4">
            {result.nextMovesVi.map((m, i) => (
              <li key={m} className="relative text-xs text-slate-700">
                <span className="absolute -left-[25px] flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">{i + 1}</span>
                {m}
              </li>
            ))}
          </ol>
        </section>
      )}

      {result.safeActionsVi.length > 0 && (
        <section className="rounded-2xl bg-emerald-50 p-3">
          <p className="mb-1 text-sm font-semibold text-emerald-900">Bạn nên làm ngay</p>
          <ul className="list-inside list-disc text-xs text-emerald-900">
            {result.safeActionsVi.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-brand/20 bg-brand-soft/60 p-3">
        <p className="text-sm font-semibold text-brand">{result.safeExit.titleVi}</p>
        <ul className="mt-1 list-inside list-disc text-xs text-slate-700">
          {result.safeExit.stepsVi.map((s) => <li key={s}>{s}</li>)}
        </ul>
        {result.safeExit.ctaRoute && (
          <Link
            href={result.safeExit.ctaRoute}
            className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90"
          >
            Xem lối thoát nợ an toàn →
          </Link>
        )}
      </section>
    </div>
  );
}
