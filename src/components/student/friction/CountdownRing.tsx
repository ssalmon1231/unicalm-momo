/** Vòng đếm ngược có quầng "thở". size="lg" dùng ở đầu modal Smart Friction. */
export function CountdownRing({ secondsLeft, total, size = 'md' }: { secondsLeft: number; total: number; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 96 : 56;
  const stroke = size === 'lg' ? 6 : 4;
  const r = box / 2 - stroke - 2;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? secondsLeft / total : 0;
  const dim = size === 'lg' ? 'h-24 w-24' : 'h-14 w-14';
  return (
    <div className={`relative ${dim} shrink-0`} role="timer" aria-label={`Còn ${secondsLeft} giây`}>
      <span aria-hidden className="calm-breathe absolute -inset-2 rounded-full bg-brand/15" />
      <span aria-hidden className="absolute inset-0 rounded-full bg-white shadow-[0_8px_24px_-10px_rgb(165_0_100/0.45)]" />
      <svg viewBox={`0 0 ${box} ${box}`} className={`relative ${dim} -rotate-90`}>
        <circle cx={box / 2} cy={box / 2} r={r} fill="none" stroke="#f6e3ee" strokeWidth={stroke} />
        <circle
          cx={box / 2} cy={box / 2} r={r} fill="none" stroke="#a50064" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center font-bold tabular-nums text-brand ${size === 'lg' ? 'text-2xl' : 'text-sm'}`}>
        {secondsLeft}s
      </span>
    </div>
  );
}
