'use client';
import { useEffect } from 'react';
import { useDemo } from '@/components/providers/DemoProvider';

export function ToastHost() {
  const { state, dispatch } = useDemo();
  useEffect(() => {
    const timers = state.toasts.map((t) => setTimeout(() => dispatch({ type: 'DISMISS_TOAST', id: t.id }), 6000));
    return () => timers.forEach(clearTimeout);
  }, [state.toasts, dispatch]);
  return (
    <div className="pointer-events-none fixed right-4 top-16 z-50 flex w-80 flex-col gap-2" aria-live="polite">
      {state.toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto rounded-lg border border-pink-200 bg-white p-3 shadow-lg">
          <p className="font-semibold text-pink-700">{t.titleVi}</p>
          <p className="text-sm text-slate-600">{t.bodyVi}</p>
        </div>
      ))}
    </div>
  );
}
