import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  // Nền trắng mặc định chỉ khi nơi dùng không tự đặt bg-* (hai lớp nền cùng lúc thì không đoán được lớp nào thắng).
  const bg = /(^|\s)bg-(?!gradient|linear)/.test(className) ? '' : 'bg-white';
  return <div className={`rounded-3xl border border-slate-100 ${bg} p-4 shadow-[0_1px_2px_rgb(36_33_47/0.04),0_6px_20px_-8px_rgb(36_33_47/0.08)] ${className}`} {...rest} />;
}
