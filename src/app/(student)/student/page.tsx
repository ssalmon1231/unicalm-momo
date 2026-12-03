'use client';
import Link from 'next/link';
import { useDemo } from '@/components/providers/DemoProvider';
import { StateBadge } from '@/components/student/home/StateBadge';
import { AirlockCard } from '@/components/student/home/AirlockCard';
import { InterventionBanner } from '@/components/student/home/InterventionBanner';
import { WalletCard } from '@/components/student/home/WalletCard';
import { Welcome, useShowWelcome } from '@/components/student/onboarding/Welcome';
import { BootSplash } from '@/components/student/onboarding/BootSplash';
import { useHydrated } from '@/components/shell/useHydrated';

/** Tên gọi tiếng Việt là chữ cuối: "Nguyễn Thị Linh" → "Linh". */
function givenName(fullName: string) {
  return fullName.trim().split(/\s+/).pop() ?? fullName;
}

// Chủ file: Hào — D1-08 StudentHome.
export default function StudentHomePage() {
  const { state, primaryStudent: s, selectStudent } = useDemo();
  const self = state.profiles.find((p) => p.seedKey === 'self') ?? null;
  // Hook phải gọi trước mọi return sớm (kể cả khi chưa có hồ sơ).
  // Chỉ hiện màn chào khi phiên đã nạp xong, tránh nháy với người đã có hồ sơ.
  const showWelcome = useShowWelcome(Boolean(self), state.sessionId !== null);
  // Chưa hydrate thì chỉ vẽ màn chờ: chưa biết người này có hồ sơ hay chưa, nên không
  // được để hồ sơ mẫu của Linh loé lên rồi mới nhảy sang màn chào.
  const hydrated = useHydrated();
  // Chưa hydrate, hoặc chưa có phiên thật: state.profiles lúc này vẫn là 3 hồ sơ mẫu (Linh/Khoa/Thư)
  // nên tuyệt đối không vẽ trang chủ — nếu không sẽ thấy hồ sơ của Linh loé lên rồi mới sang màn chào.
  if (!hydrated || state.sessionId === null || !s) {
    // Nếu nối phiên thất bại thì báo rõ, đừng để màn chờ treo mãi.
    if (state.connection === 'offline') {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm font-bold text-slate-800">Chưa nối được với UniCalm</p>
          <p className="text-xs leading-relaxed text-slate-500">
            Có thể mạng đang chập chờn. Bạn tải lại trang giúp mình nhé.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white"
          >
            Tải lại
          </button>
        </div>
      );
    }
    return <BootSplash />;
  }
  if (showWelcome) return <Welcome sampleName={givenName(s.fullName)} />;
  const viewingSample = s.seedKey !== 'self';
  const nextBill = state.bills
    .filter((b) => b.studentId === s.id && b.status === 'OPEN')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const name = givenName(s.fullName);

  return (
    <div className="pb-5">
      <InterventionBanner />

      {viewingSample ? (
        <div className="mx-4 mt-3 rounded-[1.25rem] border border-brand/20 bg-brand-soft/70 p-3">
          <p className="text-[12px] leading-relaxed text-slate-700">
            Đây là hồ sơ mẫu của {name}. Muốn mình tính theo số thật của bạn?
          </p>
          {self ? (
            <button
              type="button"
              onClick={() => selectStudent(self.id)}
              className="mt-2 flex min-h-11 w-full items-center justify-center rounded-xl bg-brand px-3 text-[13px] font-semibold text-white transition hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Về hồ sơ của mình
            </button>
          ) : (
            <Link
              href="/student/profile"
              className="mt-2 flex min-h-11 w-full items-center justify-center rounded-xl bg-brand px-3 text-[13px] font-semibold text-white transition hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Khai hồ sơ của mình
            </Link>
          )}
        </div>
      ) : null}

      {/* Khối đầu trang: không gian dịu mắt + ngân sách sale đã tự khóa */}
      <section className="relative overflow-hidden rounded-b-[2.25rem] bg-gradient-to-b from-calm-blush via-calm-paper to-calm-mist/70 px-4 pb-5 pt-4">
        {/* Họa tiết nền hữu cơ nhẹ */}
        <svg viewBox="0 0 360 180" className="pointer-events-none absolute inset-x-0 top-0 h-44 w-full opacity-75" fill="none" aria-hidden="true">
          <circle cx="328" cy="18" r="78" fill="#fcebf4" />
          <circle cx="24" cy="138" r="66" fill="#d8ece1" fillOpacity="0.65" />
        </svg>

        {/* Thanh nhận diện nhỏ UniCalm × MoMo + trạng thái */}
        <div className="relative mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-xs ring-1 ring-slate-200/70">
            <span aria-hidden className="h-2 w-2 rounded-full bg-brand" />
            UniCalm
            <span className="font-normal text-slate-400">· MoMo</span>
          </span>
          <StateBadge state={s.accountState} />
        </div>

        <header className="relative flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-[#d63384] text-lg font-bold text-white shadow-[0_8px_18px_-8px_rgb(165_0_100/0.65)] ring-2 ring-white"
          >
            {name.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">Chào {name}</h1>
            <p className="truncate text-xs text-slate-500">{s.fullName} · {s.schoolLabel}</p>
          </div>
          {s.seedKey === 'self' ? (
            <Link
              href="/student/profile"
              className="flex min-h-11 shrink-0 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-brand/30 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Sửa hồ sơ
            </Link>
          ) : null}
        </header>

        <p className="relative mt-3 text-[13px] leading-relaxed text-slate-600">
          Hôm nay mình đi chậm thôi, UniCalm canh giỏ hàng giúp bạn. 🌿
        </p>

        <div className="relative mt-4">
          <AirlockCard student={s} demoClock={state.session?.demoClock} saleStart={state.session?.saleStart} />
        </div>
      </section>

      <div className="space-y-4 px-4 pt-4">
        <WalletCard student={s} nextBill={nextBill} />

        {/* Lối tắt dạng Bento: thẻ nổi bật cho Sàn Sale + 2 ô song song cho Khiên & Thoát nợ */}
        <nav aria-label="Lối tắt">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Mùa sale, có mình đây</h2>
            <span className="text-[11px] text-slate-400">4 thứ giữ bạn khỏi tiêu quá</span>
          </div>

          <div className="space-y-2.5">
            <Link
              href="/student/upload"
              className="group relative flex min-h-16 items-center gap-3 overflow-hidden rounded-[1.5rem] border border-brand/20 bg-gradient-to-r from-brand-soft via-white to-white p-3.5 shadow-[0_6px_20px_-14px_rgb(165_0_100/0.4)] transition hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-[#d63384] text-white shadow-sm">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8z" />
                  <circle cx="12" cy="13" r="3.2" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-bold text-slate-900">Chụp giỏ hàng, mình xem giúp</span>
                  <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">AI</span>
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">5–12 giây là biết nên mua hay dừng</span>
              </span>
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-brand/60 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7.5 5l5 5-5 5" />
              </svg>
            </Link>

            <Link
              href="/student/sale"
              className="group relative flex min-h-16 items-center gap-3 overflow-hidden rounded-[1.5rem] border border-orange-200/80 bg-gradient-to-r from-orange-50 via-amber-50/60 to-white p-3.5 shadow-[0_6px_20px_-14px_rgb(234_88_12/0.35)] transition hover:border-orange-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 2L4.5 13H12l-1 9 8.5-11H12l1-9z" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-bold text-slate-900">Vào sàn Sale 12.12</span>
                  <span className="shrink-0 rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-bold text-orange-700">Live</span>
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">Mình đứng cạnh lúc bạn bấm trả sau</span>
              </span>
              <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-orange-400 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7.5 5l5 5-5 5" />
              </svg>
            </Link>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/student/scan"
                className="group flex min-h-[126px] flex-col justify-between rounded-[1.5rem] border border-violet-200/70 bg-gradient-to-b from-calm-lavender to-white p-3.5 shadow-[0_4px_16px_-12px_rgb(33_29_41/0.16)] transition hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-violet-700 shadow-xs ring-1 ring-violet-200/70">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6l7-3z" />
                    <path d="M9.5 12l1.8 1.8 3.7-3.8" />
                  </svg>
                </span>
                <span className="mt-3 block">
                  <span className="block text-[13px] font-bold leading-snug text-slate-900">Tin nhắn này có lừa không?</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">Dán vào, mình đọc giúp</span>
                </span>
              </Link>

              <Link
                href="/student/debt-exit"
                className="group flex min-h-[126px] flex-col justify-between rounded-[1.5rem] border border-emerald-200/75 bg-gradient-to-b from-calm-mist to-white p-3.5 shadow-[0_4px_16px_-12px_rgb(33_29_41/0.16)] transition hover:border-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-200/80">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M14.8 9.2l-1.6 4.4-4.4 1.6 1.6-4.4 4.4-1.6z" />
                  </svg>
                </span>
                <span className="mt-3 block">
                  <span className="block text-[13px] font-bold leading-snug text-slate-900">Lỡ vay rồi, gỡ thế nào?</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">Mỗi ngày tiêu bao nhiêu thì an toàn</span>
                </span>
              </Link>
            </div>
          </div>
        </nav>

        {/* Mẹo bình tĩnh */}
        <div className="flex items-start gap-3 rounded-[1.5rem] border border-emerald-200/75 bg-emerald-50/90 p-4 text-xs leading-relaxed text-emerald-900">
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-base shadow-xs">🌿</span>
          <p>
            <span className="font-bold text-emerald-800">Mẹo:</span> cứ cho vào giỏ rồi đi ngủ. Sáng mai vẫn muốn thì mua — lúc đó mới là cần thật.
          </p>
        </div>
      </div>
    </div>
  );
}
