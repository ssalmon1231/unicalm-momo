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

const TACTIC_META: Record<string, { icon: string; badge: string }> = {
  COUNTDOWN: { icon: '⏱', badge: 'Giục bạn gấp' },
  SCARCITY: { icon: '📦', badge: 'Bảo sắp hết' },
  FAKE_ANCHOR_PRICE: { icon: '🏷', badge: 'Giá gạch cho oai' },
  SOCIAL_PROOF: { icon: '👥', badge: 'Khoe đã bán 2,1k' },
  KOL_PRESSURE: { icon: '📣', badge: 'KOL đang review' },
  BNPL_FRAMING: { icon: '💳', badge: 'Trả sau 0đ hôm nay' },
  OTHER: { icon: '✦', badge: 'Chiêu chốt đơn' },
};

/** Icon cho câu quy đổi (chữ do API trả về, mình chỉ chọn icon theo từ khóa). */
function reframeIcon(text: string) {
  const t = text.toLowerCase();
  if (t.includes('bữa')) return '🍚';
  if (t.includes('ngày ăn')) return '📅';
  if (t.includes('0đ') || t.includes('chạm')) return '⏳';
  return '🌿';
}

function StepHeading({ n, subtitle, children }: { n: number; subtitle?: string; children: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center gap-2.5">
      <span
        aria-hidden
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand ring-1 ring-brand/15"
      >
        0{n}
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-slate-900">{children}</h3>
        {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

type StepState = 'done' | 'active' | 'todo';
function Stepper({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="inline-flex items-center rounded-full border border-slate-200/80 bg-white/90 px-2 py-1 shadow-xs" aria-label="Các bước">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center">
          {i > 0 && (
            <span
              aria-hidden
              className={`mx-1 h-px w-4 ${s.state === 'todo' ? 'bg-slate-200' : 'bg-brand/40'}`}
            />
          )}
          <span
            aria-current={s.state === 'active' ? 'step' : undefined}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
              s.state === 'active'
                ? 'bg-brand text-white shadow-xs'
                : s.state === 'done'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-400'
            }`}
          >
            {s.state === 'done' && <span aria-hidden>✓</span>}
            {s.label}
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
    <p className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3 text-xs text-slate-500">
      Chưa tải được phần này. Bấm “Thử lại” ở trên, hoặc chọn Hủy / Giảm giỏ ngay.
    </p>
  );

  let proceedHint = '';
  if (counting) proceedHint = `Mở sau ${modal.secondsLeft} giây`;
  else if (answered === 0) proceedHint = 'trả lời một câu đã';
  else if (failed) proceedHint = 'chờ mình tính xong, hoặc bấm Thử lại';
  else if (!data) proceedHint = 'đang tính…';

  // Nhịp thở theo đồng hồ sẵn có: đổi chữ mỗi 2 giây, không cần thêm bộ đếm.
  const breath = counting ? (Math.floor(modal.secondsLeft / 2) % 2 === 0 ? 'Thở ra chậm rãi…' : 'Hít vào nhẹ nhàng…') : 'Bình tĩnh rồi đấy';
  const steps: { label: string; state: StepState }[] = [
    { label: 'Thở', state: counting ? 'active' : 'done' },
    { label: 'Hiểu', state: data ? 'done' : counting ? 'todo' : 'active' },
    { label: 'Chọn', state: modal.phase === 'decide' || submitting ? 'active' : 'todo' },
  ];

  return (
    <Modal open={open} dismissible={false} labelledBy="friction-title">
      {/* Khoảng lặng đầu modal: chuyển đột ngột từ sàn sale cam chói sang không gian sứ ấm & xô thơm dịu mắt */}
      <div className="relative overflow-hidden bg-gradient-to-b from-calm-blush via-calm-paper to-white px-5 pb-5 pt-3 text-center">
        {/* Họa tiết lá và sóng thở mờ phía sau */}
        <svg viewBox="0 0 360 150" className="pointer-events-none absolute inset-x-0 top-0 h-36 w-full opacity-55" fill="none" aria-hidden="true">
          <circle cx="38" cy="24" r="64" fill="#d8ece1" fillOpacity="0.5" />
          <circle cx="326" cy="36" r="56" fill="#fcebf4" fillOpacity="0.85" />
          <path d="M0 128 C90 104 270 148 360 118 L360 150 L0 150 Z" fill="#ffffff" />
        </svg>

        <div className="relative flex flex-col items-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-brand shadow-xs ring-1 ring-brand/15">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 3C8.5 3 4.5 5.8 3.5 11.5c5.7-1 8.5-5 9.5-8.5z" />
              <path d="M3.5 11.5L7.5 7.5" />
            </svg>
            UniCalm · Tạm dừng trước khi chốt
          </span>

          <div className="mt-5">
            <CountdownRing secondsLeft={modal.secondsLeft} total={totalSeconds} size="lg" />
          </div>

          <p
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50/90 px-3 py-1 text-xs font-semibold text-emerald-800"
            aria-live="off"
          >
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${counting ? 'bg-brand' : 'bg-emerald-500'}`} />
            {breath}
          </p>

          <h2 id="friction-title" className="mt-3 text-[17px] font-bold leading-snug tracking-tight text-slate-900">
            {data ? data.ai.headlineVi : <>Khoan đã. Giỏ {order ? formatVnd(order.total) : ''} này vượt mức bạn tự giữ hôm nay.</>}
          </h2>

          {analysis.status === 'success' && (
            <div className="mt-2">
              <AiSourceTag source={analysis.meta.source} />
            </div>
          )}

          <div className="mt-4">
            <Stepper steps={steps} />
          </div>
        </div>
      </div>

      <div className="space-y-5 bg-white px-4 pt-2">
        {!judgeMode && counting && (
          <p className="rounded-2xl bg-calm-paper px-3 py-2 text-[11px] leading-relaxed text-slate-500">
            Đang đếm đủ 30 giây như người dùng thật. Bật “Chế độ giám khảo” ở thanh trên để còn 5 giây và
            hiện đủ 3 câu hỏi.
          </p>
        )}

        {judgeMode && counting && (
          <button
            type="button"
            onClick={onSkip}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-400 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span aria-hidden>⏭</span>
            <span>Bỏ qua đếm ngược (giám khảo)</span>
          </button>
        )}

        {failed && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            <span className="flex-1 text-xs leading-relaxed">{analysis.error.messageVi}</span>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-11 items-center rounded-xl bg-white px-3 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-brand"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* 1. Con số thật */}
        <section aria-label="Con số thật" className="calm-fade-in">
          <StepHeading n={1} subtitle="Giỏ này so với mức bạn tự giữ">Nhìn con số trước đã</StepHeading>
          {data ? (
            <div className="space-y-2.5">
              <div className="overflow-hidden rounded-[1.5rem] border border-red-200/70 bg-gradient-to-br from-red-50 via-calm-blush to-white">
                <div className="px-4 pb-3.5 pt-4 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-red-700">Vượt mức 12.12 bạn tự giữ</p>
                  <p className="mt-1 text-[34px] font-bold leading-none tracking-tight text-red-700 tabular-nums">
                    {formatVnd(data.overBy)}
                  </p>
                </div>
                <div className="grid grid-cols-2 divide-x divide-red-200/60 border-t border-dashed border-red-200/80 bg-white/75 text-center">
                  <div className="px-2 py-2.5">
                    <p className="text-[10px] font-medium text-slate-500">Giỏ này</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-900 tabular-nums">
                      {order ? formatVnd(order.total) : formatVnd(data.orderTotal)}
                    </p>
                  </div>
                  <div className="px-2 py-2.5">
                    <p className="text-[10px] font-medium text-slate-500">Mức bạn giữ</p>
                    <p className="mt-0.5 text-xs font-bold text-brand tabular-nums">
                      {formatVnd(data.snapshot.saleBudgetCap)}
                    </p>
                  </div>
                </div>
              </div>

              <ul className="space-y-2">
                {data.reframesVi.map((r) => (
                  <li
                    key={r}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-calm-paper px-3 py-2.5 text-xs font-medium leading-relaxed text-slate-800"
                  >
                    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-base shadow-xs ring-1 ring-slate-200/60">
                      {reframeIcon(r)}
                    </span>
                    <span className="min-w-0 flex-1">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : failed ? failedNote : (
            <div className="space-y-2"><Skeleton className="h-28" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
          )}
        </section>

        {/* 2. Hiệu ứng Domino 3 tháng */}
        <section aria-label="Domino 3 tháng" className="calm-fade-in">
          <StepHeading n={2} subtitle="Mua hôm nay thì 3 tháng tới tiền đi đâu về đâu">Tháng sau sẽ ra sao</StepHeading>
          <div className="rounded-[1.5rem] border border-slate-200/80 bg-white p-3.5 shadow-[0_6px_20px_-14px_rgb(33_29_41/0.14)]">
            {data ? <DominoChart domino={data.domino} /> : failed ? failedNote : <Skeleton className="h-56" />}
          </div>
        </section>

        {/* 3. Chiêu FOMO */}
        <section aria-label="Chiêu FOMO" className="calm-fade-in">
          <StepHeading n={3} subtitle="Mấy chiêu quen thuộc trên trang bán hàng">Sàn đang giục bạn thế nào</StepHeading>
          {data ? (
            <ul className="space-y-2.5">
              {data.ai.fomoTactics.map((t) => {
                const meta = TACTIC_META[t.tactic] ?? TACTIC_META.OTHER;
                return (
                  <li
                    key={t.tactic + t.evidenceVi}
                    className="relative overflow-hidden rounded-2xl border border-amber-200/70 bg-amber-50/45 p-3 pl-4"
                  >
                    <span aria-hidden className="absolute inset-y-2.5 left-1.5 w-1 rounded-full bg-amber-400" />
                    <div className="flex items-start gap-2.5">
                      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-sm shadow-xs ring-1 ring-amber-200/70">
                        {meta.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                          {meta.badge}
                        </span>
                        <p className="mt-1 text-xs font-bold text-slate-900">“{t.evidenceVi}”</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{t.explanationVi}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : failed ? failedNote : (
            <div className="space-y-2"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>
          )}
        </section>

        {/* 4. Câu hỏi hạ nhiệt */}
        <section aria-label="Câu hỏi hạ nhiệt" className="calm-fade-in">
          <StepHeading n={4} subtitle="Trả lời thật thì bạn tự biết câu trả lời">Mình hỏi một câu</StepHeading>
          <ol className="space-y-2.5">
            {questions.slice(0, modal.revealedQuestions).map((q, idx) => (
              <li
                key={q.id}
                className="calm-fade-in rounded-[1.35rem] border border-slate-200/80 bg-calm-paper p-3.5"
              >
                <p className="text-[13px] font-semibold leading-snug text-slate-900">
                  <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-brand ring-1 ring-brand/15">
                    {idx + 1}
                  </span>
                  {q.questionVi}
                </p>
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
                        className={`flex min-h-11 min-w-[44%] flex-1 items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          chosen
                            ? 'border-brand bg-brand text-white shadow-[0_6px_14px_-8px_rgb(165_0_100/0.6)]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-brand/45 hover:bg-brand-soft/40'
                        }`}
                      >
                        {chosen && (
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3.5 8.5L6.5 11.5L12.5 5" />
                          </svg>
                        )}
                        <span>{o}</span>
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
            {modal.revealedQuestions < 3 && (
              <li className="flex items-center justify-center gap-1.5 py-1 text-[11px] text-slate-500">
                <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand/60" />
                Câu hỏi tiếp theo hiện sau ít giây…
              </li>
            )}
          </ol>
        </section>

        {data && (
          <div className="flex items-start gap-3 rounded-[1.35rem] border border-emerald-200/80 bg-emerald-50 p-3.5 text-xs text-emerald-900">
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 3a5 5 0 0 1 3.2 8.8c-.6.5-1 1.2-1.1 2H7.9c-.1-.8-.5-1.5-1.1-2A5 5 0 0 1 10 3z" />
                <path d="M8 16.5h4" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-emerald-800">Mình gợi ý thế này</p>
              <p className="mt-0.5 leading-relaxed text-emerald-900/90">{data.ai.gentleSuggestionVi}</p>
            </div>
          </div>
        )}

        {/* Thanh quyết định cố định ở đáy */}
        <div className="sticky bottom-0 -mx-4 space-y-2 border-t border-slate-200/80 bg-white/95 px-4 pb-5 pt-3 shadow-[0_-10px_24px_-16px_rgb(33_29_41/0.16)] backdrop-blur">
          <div className="grid grid-cols-[0.95fr_1.35fr] gap-2">
            <Button variant="primary" className="px-3 text-xs sm:text-sm" onClick={() => onDecide('CANCEL')} disabled={submitting}>
              Thôi, không mua
            </Button>
            <Button
              variant="secondary"
              className="border-emerald-200 bg-emerald-50/70 px-2.5 text-xs leading-tight text-emerald-800 hover:border-emerald-300 hover:bg-emerald-50"
              onClick={() => onDecide('REDUCE')}
              disabled={submitting}
            >
              Bớt món cho vừa mức
            </Button>
          </div>
          <Button
            variant="ghost"
            block
            className="text-xs font-medium text-slate-500"
            onClick={() => onDecide('PROCEED')}
            disabled={!canProceed || submitting}
          >
            {submitting ? 'Đang xử lý…' : canProceed ? 'Vẫn mua' : `Vẫn mua · ${proceedHint}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
