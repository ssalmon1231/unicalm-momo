'use client';
import { useEffect, useState } from 'react';
import type { AsyncState, DebtExitResponse, SpendCategory } from '@/types';
import { apiClient } from '@/lib/apiClient';
import { useDemo } from '@/components/providers/DemoProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiSourceTag } from '@/components/ui/AiSourceTag';
import { CATEGORY_LABEL_VI, formatDateVi, formatVnd } from '@/lib/format';
import { InterventionBanner } from '../home/InterventionBanner';

const CATEGORY_ICON: Partial<Record<SpendCategory, string>> = {
  SHOPPING: '🛍️',
  FOOD_DELIVERY: '🧋',
  ENTERTAINMENT: '🎬',
  FOOD_ESSENTIAL: '🍚',
  TRANSPORT: '🚌',
  EDUCATION: '📚',
  OTHER: '✨',
};

export function DebtExitPlanner() {
  const { state, dispatch, primaryStudent } = useDemo();
  const sessionId = state.sessionId ?? '';
  const studentId = primaryStudent?.id ?? '';
  const [res, setRes] = useState<AsyncState<DebtExitResponse>>({ status: 'loading', startedAt: 0 });
  const [months, setMonths] = useState<number | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  // Đổi sinh viên: hiện Skeleton thay vì kế hoạch (và trạng thái "Đã kích hoạt") của người trước.
  const [shownStudentId, setShownStudentId] = useState(studentId);
  if (studentId !== shownStudentId) {
    setShownStudentId(studentId);
    setRes({ status: 'loading', startedAt: 0 });
    setMonths(null);
    setAccepting(false);
    setAccepted(false);
  }

  useEffect(() => {
    if (!sessionId) return;
    let alive = true;
    void apiClient.debtExit({ sessionId, studentId, accept: false }).then((r) => {
      if (!alive) return;
      setRes(r.ok ? { status: 'success', data: r.data, meta: r.meta } : { status: 'error', error: r.error });
    });
    return () => { alive = false; };
  }, [sessionId, studentId]);

  const accept = async () => {
    if (!sessionId) return;
    setAccepting(true);
    const r = await apiClient.debtExit({ sessionId, studentId, accept: true });
    setAccepting(false);
    if (r.ok) {
      dispatch({ type: 'UPSERT_PROFILE', profile: r.data.profile });
      setRes({ status: 'success', data: r.data, meta: r.meta });
      setAccepted(true);
    } else {
      setRes({ status: 'error', error: r.error });
    }
  };

  return (
    <div className="pb-5">
      <InterventionBanner />

      {/* Khối đầu trang: chân trời hạ cánh mềm dịu mắt */}
      <header className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-calm-mist via-sky-50/75 to-calm-paper px-4 pb-5 pt-4">
        <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-200/45 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Thoát nợ nhẹ nhàng
            </span>
            <h1 className="mt-2 text-lg font-bold leading-snug tracking-tight text-slate-900">
              Kế hoạch hạ cánh mềm
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Không ép trả gấp — chia nhỏ từng ngày để bạn sớm về trạng thái an toàn.
            </p>
          </div>
          <div aria-hidden className="calm-float flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_8px_20px_-10px_rgb(41_101_80/0.35)] ring-1 ring-emerald-200/80">
            <svg viewBox="0 0 36 36" className="h-9 w-9 text-emerald-700" fill="none">
              <path d="M5 24c5.5-2 10-2 15.5 0S29 26 31 24.5" stroke="#b9dcc9" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M7 17.5L28 9l-6.2 16.5-4.3-5.2-6.5-2.8z" fill="#edf6f1" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
              <path d="M28 9l-10.5 11.3" stroke="#a50064" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </header>

      <section className="space-y-3.5 px-4 pt-4">
        {res.status === 'loading' && (
          <div className="space-y-3">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
            <Skeleton className="h-28" />
          </div>
        )}

        {res.status === 'error' && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            {res.error.messageVi}
          </div>
        )}

        {res.status === 'success' && (() => {
          const { plan, ai } = res.data;
          const tip = (c: string) => ai.microCutTipsVi.find((t) => t.category === c)?.tipVi;
          return (
            <div className="calm-fade-in space-y-3.5">
              {/* Thẻ định mức tiêu an toàn mỗi ngày */}
              <div className="overflow-hidden rounded-[1.75rem] border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-sky-50/75 shadow-[0_12px_28px_-16px_rgb(41_101_80/0.3)]">
                <div className="p-4 text-center">
                  <p className="text-xs font-semibold text-emerald-800">Mỗi ngày bạn có thể tiêu an toàn</p>
                  <p className="mt-1.5 text-[34px] font-bold leading-none tracking-tight text-emerald-900 tabular-nums">
                    {formatVnd(plan.dailySafeToSpend)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-full bg-white px-2.5 py-1 text-emerald-800 ring-1 ring-emerald-200/80">
                      Trong {plan.daysRemaining} ngày tới
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-sky-800 ring-1 ring-sky-200/80">
                      Thoát nợ {formatDateVi(plan.exitDateEstimate, true)}
                    </span>
                  </div>
                </div>
                <div className="border-t border-dashed border-emerald-200/80 bg-white/80 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <AiSourceTag source={res.meta.source} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{ai.coachingMessageVi}</p>
                </div>
              </div>

              {/* Cắt giảm nhỏ mỗi ngày */}
              <Card>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Cắt giảm nhỏ mỗi ngày</h2>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Dễ duy trì
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {plan.microCuts.map((m) => (
                    <li key={m.category} className="rounded-2xl bg-calm-paper p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <div className="flex min-w-0 items-center gap-2">
                          <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white text-sm shadow-xs">
                            {CATEGORY_ICON[m.category] ?? '🌿'}
                          </span>
                          <span className="font-bold text-slate-800">{CATEGORY_LABEL_VI[m.category]}</span>
                        </div>
                        <div className="ml-auto shrink-0 text-right tabular-nums">
                          <span className="text-slate-400 line-through">{formatVnd(m.currentDaily)}</span>
                          <span aria-hidden className="mx-1 text-slate-400">→</span>
                          <span className="font-bold text-emerald-700">{formatVnd(m.targetDaily)}/ngày</span>
                        </div>
                      </div>
                      {tip(m.category) && (
                        <p className="mt-1.5 pl-9 leading-relaxed text-slate-600">{tip(m.category)}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>

              {/* Tạm khóa danh mục + hạ hạn mức êm */}
              <Card>
                <h2 className="mb-2.5 text-sm font-bold text-slate-900">Tạm khóa để giữ kế hoạch</h2>
                <div className="flex flex-wrap gap-1.5">
                  {plan.lockedCategories.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-calm-paper px-3 py-1 text-xs font-semibold text-slate-700"
                    >
                      <svg viewBox="0 0 16 16" className="h-3 w-3 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3.5" y="7" width="9" height="6.5" rx="2" />
                        <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                      </svg>
                      {CATEGORY_LABEL_VI[c]}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-calm-paper px-3 py-2.5 text-xs">
                  <span className="font-medium text-slate-600">Hạn mức Ví trả sau</span>
                  <span className="tabular-nums text-slate-800">
                    <span className="text-slate-400">{formatVnd(plan.nextLimit.fromLimit)}</span>
                    <span aria-hidden className="mx-1.5 text-slate-400">→</span>
                    <b className="text-brand">{formatVnd(plan.nextLimit.toLimit)}</b>
                  </span>
                </div>
              </Card>

              {/* Chia kỳ miễn phí */}
              <Card>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Chia khoản nợ, miễn phí</h2>
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand">0đ phí</span>
                </div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Số kỳ góp">
                  {plan.installmentOptions.map((o) => {
                    const active = months === o.months;
                    return (
                      <button
                        key={o.months}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setMonths(o.months)}
                        className={`flex min-h-11 flex-col items-start justify-center rounded-2xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          active
                            ? 'border-brand bg-brand-soft/80 text-brand shadow-xs'
                            : 'border-slate-200 bg-calm-paper/50 text-slate-800 hover:border-brand/40 hover:bg-white'
                        }`}
                      >
                        <span className="flex w-full items-center justify-between text-xs font-bold">
                          <span>{o.months} kỳ</span>
                          <span aria-hidden className={`h-3.5 w-3.5 rounded-full border ${active ? 'border-brand bg-brand' : 'border-slate-300 bg-white'}`} />
                        </span>
                        <span className="mt-1 text-xs font-semibold tabular-nums text-slate-700">
                          {formatVnd(o.monthlyAmount)}/tháng
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Card>

              {accepted ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-center text-sm font-bold text-emerald-800 shadow-xs">
                  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4.5 10.5l3.5 3.5 7.5-7.5" />
                  </svg>
                  <span>Đã kích hoạt kế hoạch Thoát nợ. Cố lên nhé!</span>
                </div>
              ) : (
                <Button block onClick={() => void accept()} disabled={accepting}>
                  {accepting ? 'Đang kích hoạt…' : 'Đồng ý kế hoạch này'}
                </Button>
              )}
            </div>
          );
        })()}
      </section>
    </div>
  );
}
