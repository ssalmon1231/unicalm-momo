/**
 * Màn chờ trung tính: chỉ có tên app, không lộ hồ sơ nào.
 * Hiện trong khoảnh khắc đầu (trước khi biết đã có hồ sơ hay chưa) để không bị nháy.
 */
export function BootSplash() {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-calm-blush via-calm-paper to-calm-mist px-6 text-center">
      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-brand calm-breathe" />
      <p className="text-sm font-bold tracking-tight text-slate-800">UniCalm</p>
      <p className="text-[11px] text-slate-500">Một chút thôi…</p>
    </div>
  );
}
