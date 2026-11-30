// Ghép số liệu engine cho các route (thuần, không I/O).
import type { BnplBill, RiskMetrics, StudentProfile, Transaction, VND } from '@/types';
import { buildFinance, computeChronicScore, dominoForOrder, vnDate } from '@/lib/dominoEngine';

/** Đơn sale đã chốt bằng Ví trả sau trong tháng hiện tại (sẽ vào bill tháng sau). */
export function saleBnplThisMonth(txns: Transaction[], now: string): VND {
  const ym = vnDate(now).slice(0, 7);
  return txns.filter((t) => t.isSale && t.paymentMethod === 'BNPL' && vnDate(t.occurredAt).slice(0, 7) === ym).reduce((s, t) => s + t.amount, 0);
}

/** Chỉ số rủi ro sau khi (giả định) mua thêm `extra` bằng Ví trả sau. DTI = Due_{T+1} / D. */
export function riskMetrics(profile: StudentProfile, txns: Transaction[], bills: BnplBill[], now: string, extra: VND): RiskMetrics {
  const fin = buildFinance(profile, txns, bills, now);
  const pending = saleBnplThisMonth(txns, now) + extra;
  const domino = dominoForOrder(profile, fin, now, { total: pending, installmentMonths: 1 });
  const t1 = domino.withPurchase.months[1];
  const paid = bills.filter((b) => b.amountPaid > 0);
  const respend = paid.length ? paid.reduce((s, b) => s + b.respend72h, 0) / Math.max(1, paid.reduce((s, b) => s + b.amountPaid, 0)) : 0;
  const base = {
    respend72hRatio: Math.round(respend * 100) / 100,
    consecutiveRolloverMonths: profile.consecutiveRolloverMonths,
    dti: fin.disp.disposable > 0 ? Math.round((t1.bnplDue / fin.disp.disposable) * 100) / 100 : 1,
    utilization: profile.creditLimit > 0 ? Math.round(((profile.outstandingBalance + extra) / profile.creditLimit) * 100) / 100 : 1,
    velocityPerHour: 0, velocityBaseline: 1,
  };
  const score = computeChronicScore(base);
  return { ...base, chronicScore: Math.max(score.chronicScore, profile.chronicScore), chronicFlag: score.chronicFlag, projectedDeficitT1: t1.deficit };
}
