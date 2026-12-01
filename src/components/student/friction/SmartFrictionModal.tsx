'use client';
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
  // Khi phân tích lỗi: các mục số liệu báo rõ thay vì để trống hoặc nháy Skeleton mãi.
  const failedNote = (
    <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Chưa tải được phần này. Bấm “Thử lại” ở trên, hoặc chọn Hủy / Giảm giỏ ngay.</p>
  );

  let proceedHint = '';
  if (modal.phase === 'countdown' && modal.secondsLeft > 0) proceedHint = `Mở sau ${modal.secondsLeft} giây`;
  else if (answered === 0) proceedHint = 'Trả lời ít nhất 1 câu hỏi để mở khóa';
  else if (failed) proceedHint = 'Cần phân tích xong, bấm Thử lại';
  else if (!data) proceedHint = 'Đang chờ phân tích';

  return (
    <Modal open={open} dismissible={false} labelledBy="friction-title">
      <div className="space-y-4 p-5 pb-0">
        {/* Header */}
        <div className="-mx-5 -mt-5 flex items-start gap-3 bg-gradient-to-b from-brand-soft/70 to-white px-5 pb-1 pt-6">
          <CountdownRing secondsLeft={modal.secondsLeft} total={totalSeconds} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-brand">UniCalm · Hít một hơi đã nhé</p>
            {data ? (
              <h2 id="friction-title" className="text-base font-bold leading-snug">{data.ai.headlineVi}</h2>
            ) : (
              <h2 id="friction-title" className="text-base font-bold leading-snug">
                Khoan đã, giỏ {order ? formatVnd(order.total) : ''} này vượt Ngân sách Sale bạn đã tự khóa.
              </h2>
            )}
            {analysis.status === 'success' && <div className="mt-1"><AiSourceTag source={analysis.meta.source} /></div>}
          </div>
        </div>

        {judgeMode && modal.phase === 'countdown' && modal.secondsLeft > 0 && (
          <button
            type="button"
            onClick={onSkip}
            className="min-h-11 w-full rounded-lg border border-dashed border-amber-400 bg-amber-50 py-1.5 text-xs font-semibold text-amber-800"
          >
            ⏭ Bỏ qua đếm ngược (chế độ giám khảo)
          </button>
        )}

        {analysis.status === 'error' && (
          <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {analysis.error.messageVi}{' '}
            <button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center px-1 font-semibold underline">Thử lại</button>
          </div>
        )}

        {/* Reframe */}
        <section aria-label="Quy đổi">
          {data ? (
            <div className="grid grid-cols-1 gap-2">
              <div className="rounded-xl bg-red-50 p-3">
                <p className="text-xs text-red-700">Vượt ngân sách sale</p>
                <p className="text-lg font-bold text-red-700 tabular-nums">{formatVnd(data.overBy)}</p>
                <p className="text-[11px] text-red-700/80">Ngân sách bạn đã tự khóa: {formatVnd(data.snapshot.saleBudgetCap)}</p>
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {data.reframesVi.map((r) => (
                  <li key={r} className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{r}</li>
                ))}
              </ul>
            </div>
          ) : failed ? null : (
            <div className="space-y-2"><Skeleton className="h-16" /><Skeleton className="h-6 w-3/4" /></div>
          )}
        </section>

        {/* Domino */}
        <section aria-label="Domino 3 tháng" className="rounded-3xl border border-slate-100 bg-slate-50/60 p-3">
          <p className="mb-1 text-sm font-semibold">Hiệu ứng Domino 3 tháng</p>
          {data ? <DominoChart domino={data.domino} /> : failed ? failedNote : <Skeleton className="h-52" />}
        </section>

        {/* FOMO */}
        <section aria-label="Chiêu FOMO">
          <p className="mb-2 text-sm font-semibold">Chiêu FOMO trong giỏ này</p>
          {data ? (
            <ul className="space-y-2">
              {data.ai.fomoTactics.map((t) => (
                <li key={t.tactic + t.evidenceVi} className="flex gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                  <span aria-hidden className="text-base">{TACTIC_ICON[t.tactic] ?? '•'}</span>
                  <div>
                    <p className="font-semibold text-slate-800">{t.evidenceVi}</p>
                    <p className="text-slate-600">{t.explanationVi}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : failed ? failedNote : (
            <div className="space-y-2"><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
          )}
        </section>

        {/* Cooling questions */}
        <section aria-label="Câu hỏi hạ nhiệt">
          <p className="mb-2 text-sm font-semibold">Trả lời nhanh cho chính mình</p>
          <ol className="space-y-3">
            {questions.slice(0, modal.revealedQuestions).map((q, idx) => (
              <li key={q.id} className="rounded-xl border border-slate-200 p-3">
                <p className="text-sm font-medium">{idx + 1}. {q.questionVi}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {q.optionsVi.map((o) => {
                    const chosen = modal.answers[q.id] === o;
                    return (
                      <button
                        key={o}
                        type="button"
                        aria-pressed={chosen}
                        onClick={() => onAnswer(q.id, o)}
                        disabled={submitting}
                        className={`min-h-11 rounded-full border px-4 py-1 text-xs ${chosen ? 'border-brand bg-brand text-white' : 'border-slate-300 hover:border-brand'}`}
                      >
                        {o}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
            {modal.revealedQuestions < 3 && (
              <li className="text-center text-[11px] text-slate-400">Câu hỏi tiếp theo hiện sau ít giây…</li>
            )}
          </ol>
        </section>

        {data && (
          <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">💡 {data.ai.gentleSuggestionVi}</p>
        )}

        {/* Decision bar */}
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
