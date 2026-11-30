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
    const cls = r.severity === 'CRITICAL' ? 'bg-red-200 text-red-900' : 'bg-amber-200 text-amber-900';
    parts.push(<mark key={i} className={`rounded px-0.5 ${cls}`}>{text.slice(r.start, r.end)}</mark>);
    pos = r.end;
  });
  if (pos < text.length) parts.push(text.slice(pos));
  return <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{parts}</p>;
}
