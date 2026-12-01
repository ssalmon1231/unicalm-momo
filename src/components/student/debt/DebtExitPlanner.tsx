'use client';
import { useEffect, useState } from 'react';
import type { AsyncState, DebtExitResponse } from '@/types';
import { apiClient } from '@/lib/apiClient';
import { useDemo } from '@/components/providers/DemoProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiSourceTag } from '@/components/ui/AiSourceTag';
import { CATEGORY_LABEL_VI, formatDateVi, formatVnd } from '@/lib/format';
import { InterventionBanner } from '../home/InterventionBanner';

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
    <>
      <InterventionBanner />
      <section className="space-y-3 p-4">
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">Thoát nợ</p>
          <h1 className="text-lg font-bold">Kế hoạch hạ cánh mềm</h1>
        </header>
        {res.status === 'loading' && (
          <div className="space-y-2"><Skeleton className="h-24" /><Skeleton className="h-32" /><Skeleton className="h-24" /></div>
        )}
        {res.status === 'error' && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{res.error.messageVi}</div>}
        {res.status === 'success' && (() => {
          const { plan, ai } = res.data;
          const tip = (c: string) => ai.microCutTipsVi.find((t) => t.category === c)?.tipVi;
          return (
            <>
              <Card className="bg-sky-50">
                <p className="text-xs text-sky-800">Mỗi ngày bạn có thể tiêu an toàn</p>
                <p className="text-3xl font-extrabold text-sky-900 tabular-nums">{formatVnd(plan.dailySafeToSpend)}</p>
                <p className="text-xs text-sky-800">trong {plan.daysRemaining} ngày tới · dự kiến thoát nợ {formatDateVi(plan.exitDateEstimate, true)}</p>
                <div className="mt-2 flex items-start gap-2 text-xs text-sky-900">
                  <AiSourceTag source={res.meta.source} />
                  <span>{ai.coachingMessageVi}</span>
                </div>
              </Card>

              <Card>
                <p className="mb-2 text-sm font-semibold">Cắt giảm nhỏ mỗi ngày</p>
                <ul className="space-y-2">
                  {plan.microCuts.map((m) => (
                    <li key={m.category} className="text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium">{CATEGORY_LABEL_VI[m.category]}</span>
                        <span className="tabular-nums">{formatVnd(m.currentDaily)} → <b>{formatVnd(m.targetDaily)}</b>/ngày</span>
                      </div>
                      {tip(m.category) && <p className="text-slate-500">{tip(m.category)}</p>}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card>
                <p className="mb-2 text-sm font-semibold">Tạm khóa để giữ kế hoạch</p>
                <div className="flex flex-wrap gap-1.5">
                  {plan.lockedCategories.map((c) => (
                    <span key={c} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">🔒 {CATEGORY_LABEL_VI[c]}</span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  Hạn mức Ví trả sau: {formatVnd(plan.nextLimit.fromLimit)} → <b>{formatVnd(plan.nextLimit.toLimit)}</b>
                </p>
              </Card>

              <Card>
                <p className="mb-2 text-sm font-semibold">Chia khoản nợ, miễn phí</p>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Số kỳ góp">
                  {plan.installmentOptions.map((o) => (
                    <button
                      key={o.months}
                      type="button"
                      role="radio"
                      aria-checked={months === o.months}
                      onClick={() => setMonths(o.months)}
                      className={`rounded-xl border p-2.5 text-left text-xs ${months === o.months ? 'border-brand bg-brand-soft' : 'border-slate-200'}`}
                    >
                      <p className="font-semibold">{o.months} kỳ</p>
                      <p className="tabular-nums">{formatVnd(o.monthlyAmount)}/tháng</p>
                    </button>
                  ))}
                </div>
              </Card>

              {accepted ? (
                <p className="rounded-xl bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-800">Đã kích hoạt kế hoạch Thoát nợ. Cố lên nhé!</p>
              ) : (
                <Button block onClick={() => void accept()} disabled={accepting}>
                  {accepting ? 'Đang kích hoạt…' : 'Đồng ý kế hoạch này'}
                </Button>
              )}
            </>
          );
        })()}
      </section>
    </>
  );
}
