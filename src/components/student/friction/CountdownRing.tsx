/** Vòng đếm ngược có quầng "thở" nhiều lớp. size="lg" dùng ở đầu modal Smart Friction. */
export function CountdownRing({ secondsLeft, total, size = 'md' }: { secondsLeft: number; total: number; size?: 'md' | 'lg' }) {
  const isLg = size === 'lg';
  const box = isLg ? 112 : 56;
  const stroke = isLg ? 6.5 : 4;
  const r = box / 2 - stroke - 3;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.max(0, Math.min(1, secondsLeft / total)) : 0;
  const done = secondsLeft <= 0;
  const dim = isLg ? 'h-28 w-28' : 'h-14 w-14';
  const gradId = isLg ? 'unicalm-ring-lg' : 'unicalm-ring-md';

  return (
    <div className={`relative ${dim} shrink-0`} role="timer" aria-label={`Còn ${secondsLeft} giây`}>
      {isLg && !done && (
        <span aria-hidden className="calm-breathe-outer absolute -inset-4 rounded-full bg-emerald-200/45" />
      )}
      <span
        aria-hidden
        className={`calm-breathe absolute ${isLg ? '-inset-2' : '-inset-1.5'} rounded-full ${done ? 'bg-emerald-200/50' : 'bg-brand/15'}`}
      />
      <span
        aria-hidden
        className="absolute inset-0 rounded-full bg-white shadow-[0_12px_28px_-10px_rgb(165_0_100/0.35),inset_0_1px_0_rgb(255_255_255/0.9)]"
      />
      <svg viewBox={`0 0 ${box} ${box}`} className={`relative ${dim} -rotate-90`} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={done ? '#4c9a7d' : '#d63384'} />
            <stop offset="100%" stopColor={done ? '#296550' : '#a50064'} />
          </linearGradient>
        </defs>
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          stroke={done ? '#d8ece1' : '#f5e4ee'}
          strokeWidth={stroke}
        />
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={done ? 0 : c * (1 - frac)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {done ? (
          <>
            <svg viewBox="0 0 24 24" className={isLg ? 'h-8 w-8 text-emerald-600' : 'h-5 w-5 text-emerald-600'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            {isLg && <span className="mt-0.5 text-[10px] font-semibold text-emerald-700">Sẵn sàng</span>}
          </>
        ) : (
          <>
            <span className={`font-bold leading-none tabular-nums text-brand ${isLg ? 'text-[26px] tracking-tight' : 'text-sm'}`}>
              {secondsLeft}s
            </span>
            {isLg && <span className="mt-1 text-[10px] font-medium text-slate-500">tạm lắng</span>}
          </>
        )}
      </div>
    </div>
  );
}
