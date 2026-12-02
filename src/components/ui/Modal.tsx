'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Modal có focus trap. dismissible = false: không đóng bằng Esc hay bấm nền (dùng cho Smart Friction).
 * Hiển thị tuyệt đối trong vùng cha gần nhất có `relative` (khung điện thoại), fallback toàn màn hình.
 */
export function Modal({
  open, onClose, dismissible = true, labelledBy, children,
}: { open: boolean; onClose?: () => void; dismissible?: boolean; labelledBy?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Giữ onClose mới nhất trong ref: cha thường truyền hàm inline, nếu đưa vào deps
  // thì effect chạy lại mỗi lần render và focus bị kéo về phần tử đầu tiên.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    const prev = document.activeElement as HTMLElement | null;
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])',
    ) ?? []);
    (focusables()[0] ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (dismissible) onCloseRef.current?.();
      }
      if (e.key === 'Tab') {
        const f = focusables();
        if (f.length === 0) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, dismissible]);

  if (!open) return null;
  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-slate-900/45 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="calm-sheet-up calm-scroll max-h-[95%] w-full overflow-x-hidden overflow-y-auto rounded-t-[2rem] bg-white shadow-[0_-16px_48px_-12px_rgb(33_29_41/0.32)] outline-none"
      >
        <div aria-hidden className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-slate-200" />
        </div>
        {children}
      </div>
    </div>
  );
}
