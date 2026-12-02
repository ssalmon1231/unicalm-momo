// POST /api/checkout/commit — Người 2. Chốt quyết định sau Modal ma sát; ghi qua RPC commit_checkout.
import type { CheckoutCommitResponse, Severity } from '@/types';
import { checkoutCommitRequestSchema } from '@/lib/schemas';
import { buildFinance, dominoForOrder, orderTotal } from '@/lib/dominoEngine';
import { transition } from '@/lib/stateMachine';
import { handle, nowFor } from '../../_lib/http';
import { commitCheckout, getStudentBundle } from '../../_lib/store';import { analysisTotal } from '../../_lib/analyses';
import { riskMetrics, saleBnplThisMonth } from '../../_lib/finance';

export const runtime = 'nodejs';
export const maxDuration = 15;

const SEVERITY_RANK: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export async function POST(req: Request) {
  return handle(req, checkoutCommitRequestSchema, async (body) => {
    const { profile, transactions, bills } = await getStudentBundle(body.sessionId, body.studentId);
    const now = nowFor(profile);
    const fin = buildFinance(profile, transactions, bills, now);
    const total = orderTotal(body.order.items);
    const cap = fin.snapshot.saleBudgetCap;
    const original = analysisTotal(body.analysisId);

    const cancel = body.decision === 'CANCEL' || total === 0;
    const reducedUnderCap = body.decision === 'REDUCE' && profile.saleSpent + total <= cap;

    if (cancel) {
      const res = await commitCheckout({
        sessionId: body.sessionId, studentId: body.studentId, tx: null, saleSpentDelta: 0, nextState: profile.accountState,
        profilePatch: {}, alert: null, event: 'FRICTION_RESOLVED', reason: 'CHECKOUT_CANCELLED', now,
      });
      const data: CheckoutCommitResponse = { transaction: null, profile: res.profile, newAlert: null, savedAmount: original ?? total };
      return { data };
    }

    const metrics = riskMetrics(profile, transactions, bills, now, total);
    const domino = dominoForOrder(profile, fin, now, { total: saleBnplThisMonth(transactions, now) + total, installmentMonths: body.order.installmentMonths });
    const closingT1 = domino.withPurchase.months[1].closing;

    let next = profile.accountState;
    let reason = 'CHECKOUT_WITHIN_BUDGET';
    let event: 'CHECKOUT_COMMITTED' | 'FRICTION_RESOLVED' = 'CHECKOUT_COMMITTED';
    if (reducedUnderCap) {
      event = 'FRICTION_RESOLVED'; reason = 'REDUCED_UNDER_CAP';
    } else {
      const attempt = transition(profile.accountState, 'CHECKOUT_ATTEMPT', { saleSpent: profile.saleSpent, orderTotal: total, cap, dti: metrics.dti });
      const committed = transition(attempt.next, 'CHECKOUT_COMMITTED', { closingT1, chronicScore: metrics.chronicScore });
      next = committed.next;
      reason = committed.reason === 'NO_TRANSITION' ? attempt.reason : committed.reason;
    }

    const raiseAlert = next === 'ROLLOVER_RISK' && profile.accountState !== 'ROLLOVER_RISK';
    const scoreSeverity: Severity = metrics.chronicScore >= 85 ? 'CRITICAL' : metrics.chronicScore >= 70 ? 'HIGH' : metrics.chronicScore >= 40 ? 'MEDIUM' : 'LOW';
    const severity = metrics.projectedDeficitT1 > 0 && SEVERITY_RANK.indexOf(scoreSeverity) < 2 ? 'HIGH' : scoreSeverity;

    // Nguồn giao dịch theo sku: giỏ tải ảnh / nhập tay là dữ liệu người dùng đưa vào.
    const uploaded = body.order.items.some((i) => i.sku.startsWith('UPLOAD-'));
    const manual = body.order.items.some((i) => i.sku.startsWith('MANUAL-'));
    const merchant = uploaded ? 'Giỏ hàng tải lên' : manual ? 'Giỏ hàng nhập tay' : 'Sàn Flash Sale 12.12';
    const txSource = uploaded || manual ? 'UPLOAD' : 'STOREFRONT';

    const res = await commitCheckout({
      sessionId: body.sessionId, studentId: body.studentId,
      tx: {
        occurredAt: now, merchant, category: 'SHOPPING', amount: total, paymentMethod: 'BNPL',
        isSale: true, source: txSource, note: body.decision === 'REDUCE' ? 'Đã bớt món sau Modal ma sát' : null,
      },
      saleSpentDelta: total, nextState: next,
      profilePatch: { outstandingBalance: profile.outstandingBalance + total, chronicScore: metrics.chronicScore },
      alert: raiseAlert ? { alertType: 'CHRONIC_ROLLOVER', severity, chronicScore: metrics.chronicScore, metrics } : null,
      event, reason, now,
    });
    const data: CheckoutCommitResponse = {
      transaction: res.transaction, profile: res.profile, newAlert: res.alert,
      savedAmount: original !== undefined ? Math.max(0, original - total) : 0,
    };
    return { data };
  });
}
