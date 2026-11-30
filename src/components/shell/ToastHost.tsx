'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useDemo } from '@/components/providers/DemoProvider';
import { useEmbedded } from './useEmbedded';

export function ToastHost() {
  const { state, dispatch, isLive } = useDemo();
  const embedded = useEmbedded();
  const pathname = usePathname();
  // /split chế độ thật: toast cho sinh viên đã hiện trong iframe điện thoại, không lặp lại ở trang ngoài.
  const toasts = isLive && pathname === '/split' ? state.toasts.filter((t) => t.kind !== 'intervention') : state.toasts;
  useEffect(() => {
    const timers = state.toasts.map((t) => setTimeout(() => dispatch({ type: 'DISMISS_TOAST', id: t.id }), 6000));
    return () => timers.forEach(clearTimeout);
  }, [state.toasts, dispatch]);
  return (
    <div className={`pointer-events-none fixed z-50 flex flex-col gap-2 ${embedded ? 'inset-x-3 top-3' : 'right-4 top-16 w-80'}`} aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto rounded-lg border border-pink-200 bg-white p-3 shadow-lg">
          <p className="font-semibold text-pink-700">{t.titleVi}</p>
          <p className="text-sm text-slate-600">{t.bodyVi}</p>
        </div>
      ))}
    </div>
  );
}
