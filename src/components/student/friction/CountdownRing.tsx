export function CountdownRing({ secondsLeft, total }: { secondsLeft: number; total: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? secondsLeft / total : 0;
  return (
    <div className="relative h-14 w-14 shrink-0" role="timer" aria-label={`Còn ${secondsLeft} giây`}>
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#fce7f3" strokeWidth="5" />
        <circle
          cx="28" cy="28" r={r} fill="none" stroke="#a50064" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-brand">{secondsLeft}s</span>
    </div>
  );
}
