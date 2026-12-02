import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  // Nền trắng mặc định chỉ khi nơi dùng không tự đặt bg-* (hai lớp nền cùng lúc thì không đoán được lớp nào thắng).
  const bg = /(^|\s)bg-(?!gradient|linear)/.test(className) ? '' : 'bg-white';
  // Tương tự cho padding: nơi dùng đặt p-0 / p-5… thì bỏ p-4 mặc định.
  const pad = /(^|\s)p-\S+/.test(className) ? '' : 'p-4';
  return (
    <div
      className={`rounded-[1.5rem] border border-slate-200/75 ${bg} ${pad} shadow-[0_1px_2px_rgb(33_29_41/0.03),0_10px_28px_-16px_rgb(33_29_41/0.12)] ${className}`}
      {...rest}
    />
  );
}
