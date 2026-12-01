'use client';
import type { ReactNode } from 'react';
import type { AnalyzeSaleResponse, AsyncState, FrictionModalState, Order } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiSourceTag } from '@/components/ui/AiSourceTag';
import { formatVnd } from '@/lib/format';
import { CountdownRing } from './CountdownRing';
import { DominoChart } from './DominoChart';
import { FALLBACK_QUESTIONS } from './fallbackQuestions';
import type { Decision } from './useCheckoutInterceptor';

const TACTIC_ICON: Record<string, string> = {
  COUNTDOWN: '⏱', SCARCITY: '📦', FAKE_ANCHOR_PRICE: '🏷', SOCIAL_PROOF: '👥', KOL_PRESSURE: '📣', BNPL_FRAMING: '💳', OTHER: '•',
};

/** Icon cho câu quy đổi (chữ do API trả về, mình chỉ chọn icon theo từ khóa). */
function reframeIcon(text: string) {
  const t = text.toLowerCase();
  if (t.includes('bữa')) return '🍚';
  if (t.includes('ngày ăn')) return '📅';
  if (t.includes('0đ') || t.includes('chạm')) return '⏳';
  return '💭';
}

function StepHeading({ n, children }: { n: number; children: ReactNode }) {
  return (
    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
      <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{n}</span>
      {children}
    </h3>
  );
}

type StepState = 'done' | 'active' | 'todo';
function Stepper({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="flex items-center justify-center gap-1.5" aria-label="Các bước">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden className={`h-px w-5 ${s.state === 'todo' ? 'bg-slate-200' : 'bg-brand/40'}`} />}
          <span
            aria-current={s.state === 'active' ? 'step' : undefined}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
              s.state === 'active' ? 'bg-brand text-white' : s.state === 'done' ? 'bg-brand-soft text-brand' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {s.state === 'done' ? '✓ ' : ''}{s.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function SmartFrictionModal({
  modal, analysis, order, judgeMode, totalSeconds, onAnswer, onSkip, onDecide, onRetry,
}: {
  modal: FrictionModalState; analysis: AsyncState<AnalyzeSaleResponse>; order: Order | null; judgeMode: boolean;
  totalSeconds: number; onAnswer: (qid: string, option: string) => void; onSkip: () => void;
  onDecide: (d: Decision) => void; onRetry: () => void;
}) {
  const open = modal.phase !== 'closed';
  const data = analysis.status === 'success' ? analysis.data : null;
  const questions = data?.ai.coolingQuestions ?? FALLBACK_QUESTIONS;
  const answered = Object.keys(modal.answers).length;
  const submitting = modal.phase === 'submitting';
  const canProceed = modal.phase === 'decide' && !!data;
  const failed = analysis.status === 'error';
  const counting = modal.phase === 'countdown' && modal.secondsLeft > 0;
  // Khi phân tích lỗi: các mục số liệu báo rõ thay vì để trống hoặc nháy Skeleton mãi.
  const failedNote = (
    <p className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-500">Chưa tải được phần này. Bấm “Thử lại” ở trên, hoặc chọn Hủy / Giảm giỏ ngay.</p>
  );

  let proceedHint = '';
  if (counting) proceedHint = `Mở sau ${modal.secondsLeft} giây`;
  else if (answered === 0) proceedHint = 'Trả lời ít nhất 1 câu hỏi để mở khóa';
  else if (failed) proceedHint = 'Cần phân tích xong, bấm Thử lại';
  else if (!data) proceedHint = 'Đang chờ phân tích';

  // Nhịp thở theo đồng hồ sẵn có: đổi chữ mỗi 2 giây, không cần thêm bộ đếm.
  const breath = counting ? (Math.floor(modal.secondsLeft / 2) % 2 === 0 ? 'Thở ra…' : 'Hít vào…') : 'Bạn đã bình tĩnh hơn rồi';
  const steps: { label: string; state: StepState }[] = [
    { label: 'Thở', state: counting ? 'active' : 'done' },
    { label: 'Hiểu', state: data ? 'done' : counting ? 'todo' : 'active' },
    { label: 'Chọn', state: modal.phase === 'decide' || submitting ? 'active' : 'todo' },
  ];

  return (
    <Modal open={open} dismissible={false} labelledBy="friction-title">
      {/* Đầu modal: vòng thở lớn ở giữa */}
      <div className="relative overflow-hidden bg-gradient-to-b from-brand-soft via-brand-soft/40 to-white px-5 pb-4 pt-6 text-center">
        <span aria-hidden className="pointer-events-none absolute -left-12 -top-10 h-36 w-36 rounded-full bg-violet-200/40 blur-2xl" />
        <span aria-hidden className="pointer-events-none absolute -right-10 top-6 h-32 w-32 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex flex-col items-center">
          <p className="text-xs font-medium text-brand">UniCalm · Hít một hơi đã nhé</p>
          <div className="mt-4"><CountdownRing secondsLeft={modal.secondsLeft} total={totalSeconds} size="lg" /></div>
          <p className="mt-3 text-sm font-medium text-slate-600" aria-live="off">{breath}</p>
          <h2 id="friction-title" className="mt-2 text-lg font-bold leading-snug text-slate-900">
            {data ? data.ai.headlineVi : <>Khoan đã, giỏ {order ? formatVnd(order.total) : ''} này vượt Ngân sách Sale bạn đã tự khóa.</>}
          </h2>
          {analysis.status === 'success' && <div className="mt-1.5"><AiSourceTag source={analysis.meta.source} /></div>}
          <div className="mt-4"><Stepper steps={steps} /></div>
        </div>
      </div>

      <div className="space-y-5 px-5 pt-2">
        {judgeMode && counting && (
          <button
            type="button"
            onClick={onSkip}
            className="min-h-11 w-full rounded-2xl border border-dashed border-amber-400 bg-amber-50 py-1.5 text-xs font-semibold text-amber-800"
          >
            ⏭ Bỏ qua đếm ngược (chế độ giám khảo)
          </button>
        )}

        {failed && (
          <div className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">
            {analysis.error.messageVi}{' '}
            <button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center px-1 font-semibold underline">Thử lại</button>
          </div>
        )}

        {/* 1. Con số thật */}
        <section aria-label="Con số thật">
          <StepHeading n={1}>Con số thật</StepHeading>
          {data ? (
            <div className="space-y-2">
              <div className="rounded-3xl bg-red-50 p-4 text-center">
                <p className="text-xs font-medium text-red-700">Giỏ này vượt ngân sách sale</p>
                <p className="mt-0.5 text-4xl font-bold tracking-tight text-red-700 tabular-nums">{formatVnd(data.overBy)}</p>
                <p className="mt-1 text-xs text-red-700/80">
                  {order && <>Giỏ {formatVnd(order.total)} · </>}Ngân sách đã khóa {formatVnd(data.snapshot.saleBudgetCap)}
                </p>
              </div>
              <ul className="grid grid-cols-1 gap-2">
                {data.reframesVi.map((r) => (
                  <li key={r} className="flex items-center gap-3 rounded-2xl border border-brand/10 bg-white p-3 text-sm font-medium text-slate-800">
                    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-base">{reframeIcon(r)}</span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          ) : failed ? failedNote : (
            <div className="space-y-2"><Skeleton className="h-24" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
          )}
        </section>

        {/* 2. Domino */}
        <section aria-label="Domino 3 tháng">
          <StepHeading n={2}>Hiệu ứng Domino 3 tháng</StepHeading>
          <div className="rounded-3xl border border-slate-100 bg-slate-50/60 p-3">
            {data ? <DominoChart domino={data.domino} /> : failed ? failedNote : <Skeleton className="h-52" />}
          </div>
        </section>

        {/* 3. FOMO */}
        <section aria-label="Chiêu FOMO">
          <StepHeading n={3}>Chiêu FOMO trong giỏ này</StepHeading>
          {data ? (
            <ul className="space-y-2">
              {data.ai.fomoTactics.map((t) => (
                <li key={t.tactic + t.evidenceVi} className="flex gap-3 rounded-2xl bg-slate-50 p-3 text-xs">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-base shadow-sm">{TACTIC_ICON[t.tactic] ?? '•'}</span>
                  <div>
                    <p className="font-semibold text-slate-800">{t.evidenceVi}</p>
                    <p className="mt-0.5 leading-relaxed text-slate-600">{t.explanationVi}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : failed ? failedNote : (
            <div className="space-y-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
          )}
        </section>

        {/* 4. Câu hỏi hạ nhiệt */}
        <section aria-label="Câu hỏi hạ nhiệt">
          <StepHeading n={4}>Hỏi lại chính mình</StepHeading>
          <ol className="space-y-3">
            {questions.slice(0, modal.revealedQuestions).map((q, idx) => (
              <li key={q.id} className="rounded-3xl border border-slate-100 bg-white p-3.5 shadow-[0_1px_2px_rgb(36_33_47/0.04)]">
                <p className="text-sm font-medium text-slate-800"><span className="text-brand">{idx + 1}.</span> {q.questionVi}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {q.optionsVi.map((o) => {
                    const chosen = modal.answers[q.id] === o;
                    return (
                      <button
                        key={o}
                        type="button"
                        aria-pressed={chosen}
                        onClick={() => onAnswer(q.id, o)}
                        disabled={submitting}
                        className={`min-h-11 min-w-[40%] flex-1 rounded-2xl border px-3 py-2 text-xs font-medium transition ${
                          chosen ? 'border-brand bg-brand text-white shadow-[0_6px_14px_-8px_rgb(165_0_100/0.6)]' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand/50'
                        }`}
                      >
                        {chosen ? '✓ ' : ''}{o}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
            {modal.revealedQuestions < 3 && (
              <li className="text-center text-[11px] text-slate-500">Câu hỏi tiếp theo hiện sau ít giây…</li>
            )}
          </ol>
        </section>

        {data && (
          <div className="rounded-3xl bg-emerald-50 p-4 text-xs text-emerald-800">
            <p className="font-semibold">💡 Gợi ý nhẹ nhàng</p>
            <p className="mt-1 leading-relaxed">{data.ai.gentleSuggestionVi}</p>
          </div>
        )}

        {/* Thanh quyết định */}
        <div className="sticky bottom-0 -mx-5 space-y-2 border-t border-slate-100 bg-white/95 px-5 pb-5 pt-3 backdrop-blur">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="primary" onClick={() => onDecide('CANCEL')} disabled={submitting}>Hủy đơn</Button>
            <Button variant="secondary" onClick={() => onDecide('REDUCE')} disabled={submitting}>Giảm giỏ về mức an toàn</Button>
          </div>
          <Button variant="ghost" block onClick={() => onDecide('PROCEED')} disabled={!canProceed || submitting}>
            {submitting ? 'Đang xử lý…' : canProceed ? 'Tiếp tục mua' : `Tiếp tục mua · ${proceedHint}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
