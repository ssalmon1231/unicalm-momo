/**
 * STATE MACHINE trạng thái tài khoản (Blueprint). Chủ file: Người 2. Hàm thuần.
 * Cặp (trạng thái, sự kiện) không có trong bảng → giữ nguyên, reason 'NO_TRANSITION', không ném lỗi.
 */
import type { AccountEventType, AccountState, InterventionPackage } from '@/types';

export interface TransitionMetrics {
  saleSpent?: number; orderTotal?: number; cap?: number; dti?: number;
  closingT1?: number; chronicScore?: number; rolloverMonths?: number; respend72hRatio?: number;
  /** FRICTION_RESOLVED: tổng sau khi bớt (CANCEL = 0). */
  resolvedTotal?: number;
  pkg?: InterventionPackage | null;
  outstanding?: number; cleanCycles?: number;
  seedState?: AccountState;
}
export interface Transition { next: AccountState; reason: string }

const stay = (s: AccountState): Transition => ({ next: s, reason: 'NO_TRANSITION' });

export function transition(state: AccountState, event: AccountEventType, m: TransitionMetrics = {}): Transition {
  if (event === 'DEMO_RESET') return { next: m.seedState ?? 'HEALTHY', reason: 'DEMO_RESET' };
  const dti = m.dti ?? 0;
  switch (state) {
    case 'HEALTHY':
      if (event === 'CHECKOUT_ATTEMPT') {
        if ((m.saleSpent ?? 0) + (m.orderTotal ?? 0) > (m.cap ?? Infinity)) return { next: 'AIRLOCK_WARNING', reason: 'OVER_SALE_CAP' };
        if (dti >= 0.3) return { next: 'AIRLOCK_WARNING', reason: 'DTI_HIGH' };
      }
      return stay(state);
    case 'AIRLOCK_WARNING':
      if (event === 'FRICTION_RESOLVED' && (m.saleSpent ?? 0) + (m.resolvedTotal ?? 0) <= (m.cap ?? 0) && dti < 0.3) {
        return { next: 'HEALTHY', reason: 'FRICTION_RESOLVED_UNDER_CAP' };
      }
      if (event === 'CHECKOUT_COMMITTED' && ((m.closingT1 ?? 0) < 0 || (m.chronicScore ?? 0) >= 40)) {
        return { next: 'ROLLOVER_RISK', reason: (m.closingT1 ?? 0) < 0 ? 'PROJECTED_DEFICIT_T1' : 'CHRONIC_SCORE_GE_40' };
      }
      return stay(state);
    case 'ROLLOVER_RISK':
      if (event === 'BILL_CYCLE_CLOSED') {
        if ((m.rolloverMonths ?? 0) >= 2) return { next: 'SOFT_LOCKED', reason: 'ROLLOVER_2_CYCLES' };
        if ((m.respend72hRatio ?? 1) < 0.3) return { next: 'AIRLOCK_WARNING', reason: 'RESPEND_LOW' };
      }
      if (event === 'INTERVENTION_DEPLOYED' && m.pkg) {
        if (m.pkg.installmentSplit) return { next: 'DEBT_EXIT_MODE', reason: 'INSTALLMENT_PLAN' };
        if (m.pkg.categorySoftLock) return { next: 'SOFT_LOCKED', reason: 'CATEGORY_SOFT_LOCK' };
      }
      return stay(state);
    case 'SOFT_LOCKED':
      if (event === 'DEBT_EXIT_ACCEPTED') return { next: 'DEBT_EXIT_MODE', reason: 'DEBT_EXIT_ACCEPTED' };
      if (event === 'INTERVENTION_DEPLOYED' && m.pkg?.installmentSplit) return { next: 'DEBT_EXIT_MODE', reason: 'INSTALLMENT_PLAN' };
      return stay(state);
    case 'DEBT_EXIT_MODE':
      if (event === 'PLAN_PAYMENT_MISSED') return { next: 'SOFT_LOCKED', reason: 'PLAN_PAYMENT_MISSED' };
      if (event === 'BILL_CYCLE_CLOSED' && (m.outstanding ?? 1) === 0 && (m.cleanCycles ?? 0) >= 2) {
        return { next: 'HEALTHY', reason: 'DEBT_CLEARED' };
      }
      return stay(state);
  }
}

/**
 * Trạng thái sau khi analyst duyệt gói. Ngoài bảng gốc: gói chỉ siết Airlock/giảm hạn mức
 * từ trạng thái khác vẫn áp dụng (giữ trạng thái), để nút Approve luôn có tác dụng trong demo.
 */
export function stateAfterIntervention(state: AccountState, pkg: InterventionPackage): Transition {
  const t = transition(state, 'INTERVENTION_DEPLOYED', { pkg });
  if (t.reason !== 'NO_TRANSITION') return t;
  if (pkg.installmentSplit) return { next: 'DEBT_EXIT_MODE', reason: 'INSTALLMENT_PLAN' };
  if (pkg.categorySoftLock && state !== 'DEBT_EXIT_MODE') return { next: 'SOFT_LOCKED', reason: 'CATEGORY_SOFT_LOCK' };
  return { next: state, reason: 'PACKAGE_APPLIED' };
}
