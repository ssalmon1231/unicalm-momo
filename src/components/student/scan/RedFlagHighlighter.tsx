import type { ReactNode } from 'react';
import type { ScamRedFlag } from '@/types';

/** Tô sáng các câu thao túng (redFlags[].quoteVi) trong văn bản gốc, không phân biệt hoa thường. */
export function RedFlagHighlighter({ text, flags }: { text: string; flags: ScamRedFlag[] }) {
  const lower = text.toLowerCase();
  const ranges: { start: number; end: number; severity: ScamRedFlag['severity'] }[] = [];
  for (const f of flags) {
    const q = f.quoteVi.toLowerCase();
    const start = q ? lower.indexOf(q) : -1;
    if (start >= 0 && !ranges.some((r) => start < r.end && start + q.length > r.start)) {
      ranges.push({ start, end: start + q.length, severity: f.severity });
    }
  }
  ranges.sort((a, b) => a.start - b.start);
  const parts: ReactNode[] = [];
  let pos = 0;
  ranges.forEach((r, i) => {
    if (r.start > pos) parts.push(text.slice(pos, r.start));
    const cls =
      r.severity === 'CRITICAL'
        ? 'bg-red-100 text-red-900 underline decoration-red-500 decoration-2 underline-offset-2'
        : 'bg-amber-100 text-amber-900 underline decoration-amber-500 decoration-2 underline-offset-2';
    parts.push(<mark key={i} className={`rounded-md px-1 py-0.5 font-medium ${cls}`}>{text.slice(r.start, r.end)}</mark>);
    pos = r.end;
  });
  if (pos < text.length) parts.push(text.slice(pos));

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-calm-paper p-3">
      <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-800">{parts}</p>
    </div>
  );
}
