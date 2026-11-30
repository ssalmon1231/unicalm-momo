'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AnalyzeSaleResponse, AsyncState, CheckoutCommitResponse, FrictionModalState, Order,
} from '@/types';
import { apiClient } from '@/lib/apiClient';
import { useDemo } from '@/components/providers/DemoProvider';

export type Decision = NonNullable<FrictionModalState['decision']>;
export type CheckoutOutcome =
  | { kind: 'CANCEL'; savedAmount: number; meals: number | null }
  | { kind: 'REDUCE'; order: Order }
  | { kind: 'PROCEED'; response: CheckoutCommitResponse; order: Order }
  | { kind: 'ERROR'; messageVi: string };

const CLOSED: FrictionModalState = {
  phase: 'closed', secondsLeft: 30, fastForward: false, revealedQuestions: 0, answers: {}, decision: null,
};
const QUESTION_INTERVAL = 10;

/** countdown → decide khi đếm về 0 và đã trả lời ≥ 1 câu */
function advance(m: FrictionModalState): FrictionModalState {
  return m.phase === 'countdown' && m.secondsLeft === 0 && Object.keys(m.answers).length > 0
    ? { ...m, phase: 'decide' } : m;
}
const now = () => Date.now();

/**
 * Chặn thanh toán Ví trả sau: nếu saleSpent + total > saleBudgetCap thì mở Smart Friction Modal
 * (30 giây, 5 giây ở Chế độ giám khảo) và gọi analyzeSale song song. Ngược lại commit luôn.
 */
export function useCheckoutInterceptor() {
  const { state, dispatch, primaryStudent } = useDemo();
  const [modal, setModal] = useState<FrictionModalState>(CLOSED);
  const [analysis, setAnalysis] = useState<AsyncState<AnalyzeSaleResponse>>({ status: 'idle' });
  const [outcome, setOutcome] = useState<CheckoutOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const orderRef = useRef<Order | null>(null);
  const [totalSeconds, setTotalSeconds] = useState(30);

  const sessionId = state.sessionId ?? '';
  const studentId = primaryStudent?.id ?? '';

  const runAnalyze = useCallback(async (order: Order) => {
    setAnalysis({ status: 'loading', startedAt: now() });
    const res = await apiClient.analyzeSale({ sessionId, studentId, mode: 'CHECKOUT', order });
    setAnalysis(res.ok ? { status: 'success', data: res.data, meta: res.meta } : { status: 'error', error: res.error });
    return res;
  }, [sessionId, studentId]);

  const applyCommit = useCallback((res: CheckoutCommitResponse) => {
    dispatch({ type: 'UPSERT_PROFILE', profile: res.profile });
    if (res.transaction) dispatch({ type: 'ADD_TRANSACTION', transaction: res.transaction });
    if (res.newAlert) dispatch({ type: 'UPSERT_ALERT', alert: res.newAlert });
  }, [dispatch]);

  /** Bấm "Thanh toán bằng Ví trả sau MoMo" */
  const startCheckout = useCallback(async (order: Order) => {
    if (!primaryStudent || !sessionId) return;
    orderRef.current = order;
    setOutcome(null);
    const overBudget = primaryStudent.saleSpent + order.total > primaryStudent.saleBudgetCap;
    if (overBudget) {
      const secs = state.judgeMode ? 5 : 30;
      setTotalSeconds(secs);
      setModal({ ...CLOSED, phase: 'countdown', secondsLeft: secs, revealedQuestions: state.judgeMode ? 3 : 1 });
      void runAnalyze(order);
      return;
    }
    // Trong ngân sách: vẫn ghi phân tích để có analysisId, rồi thanh toán luôn.
    setBusy(true);
    const a = await runAnalyze(order);
    const commit = await apiClient.commitCheckout({
      sessionId, studentId, analysisId: a.ok ? a.data.analysisId : '', order, decision: 'PROCEED', answers: {},
    });
    setBusy(false);
    if (commit.ok) { applyCommit(commit.data); setOutcome({ kind: 'PROCEED', response: commit.data, order }); }
    else setOutcome({ kind: 'ERROR', messageVi: commit.error.messageVi });
  }, [primaryStudent, state.judgeMode, runAnalyze, applyCommit, sessionId, studentId]);

  // Đồng hồ đếm ngược
  const counting = modal.phase === 'countdown' && modal.secondsLeft > 0;
  useEffect(() => {
    if (!counting) return;
    const t = setInterval(() => {
      setModal((m) => {
        if (m.phase !== 'countdown' || m.secondsLeft <= 0) return m;
        const secondsLeft = m.secondsLeft - 1;
        const elapsed = totalSeconds - secondsLeft;
        const revealed = Math.max(m.revealedQuestions, Math.min(3, 1 + Math.floor(elapsed / QUESTION_INTERVAL)));
        return advance({ ...m, secondsLeft, revealedQuestions: revealed });
      });
    }, 1000);
    return () => clearInterval(t);
  }, [counting, totalSeconds]);

  const answer = useCallback((qid: string, option: string) => {
    setModal((m) => advance({ ...m, answers: { ...m.answers, [qid]: option } }));
  }, []);

  /** Nút "Bỏ qua 30s (chế độ giám khảo)" */
  const skip = useCallback(() => {
    setModal((m) => advance({ ...m, secondsLeft: 0, fastForward: true, revealedQuestions: 3 }));
  }, []);

  /** Gợi ý giảm giỏ: giữ các món rẻ nhất còn vừa phần ngân sách sale còn lại. */
  const reducedOrder = useCallback((order: Order): Order => {
    const room = primaryStudent ? primaryStudent.saleBudgetCap - primaryStudent.saleSpent : 0;
    let used = 0;
    const keep = [...order.items].sort((a, b) => a.price - b.price).filter((i) => {
      const line = i.price * i.qty;
      if (used + line > room) return false;
      used += line;
      return true;
    });
    return { ...order, items: keep, total: used };
  }, [primaryStudent]);

  const decide = useCallback(async (decision: Decision) => {
    const order = orderRef.current;
    if (!order) return;
    setModal((m) => ({ ...m, phase: 'submitting', decision }));
    const analysisId = analysis.status === 'success' ? analysis.data.analysisId : '';
    const sentOrder = decision === 'REDUCE' ? reducedOrder(order) : order;
    const res = await apiClient.commitCheckout({ sessionId, studentId, analysisId, order: sentOrder, decision, answers: modal.answers });
    setModal(CLOSED);
    if (!res.ok) { setOutcome({ kind: 'ERROR', messageVi: res.error.messageVi }); return; }
    if (decision === 'PROCEED') {
      applyCommit(res.data);
      setOutcome({ kind: 'PROCEED', response: res.data, order });
    } else if (decision === 'REDUCE') {
      setOutcome({ kind: 'REDUCE', order: sentOrder });
    } else {
      setOutcome({
        kind: 'CANCEL', savedAmount: res.data.savedAmount,
        meals: analysis.status === 'success' ? analysis.data.meal.meals : null,
      });
    }
  }, [analysis, modal.answers, reducedOrder, applyCommit, sessionId, studentId]);

  const retryAnalyze = useCallback(() => {
    if (orderRef.current) void runAnalyze(orderRef.current);
  }, [runAnalyze]);

  return {
    modal, analysis, outcome, busy: busy || !sessionId, totalSeconds, judgeMode: state.judgeMode,
    startCheckout, answer, skip, decide, retryAnalyze,
    clearOutcome: () => setOutcome(null),
  };
}
