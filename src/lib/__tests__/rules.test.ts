import { describe, expect, it } from 'vitest';
import { transition, stateAfterIntervention } from '@/lib/stateMachine';
import { allowedNumbers, extractNumbers, findStrayNumbers, guardNumbers } from '@/lib/numberGuard';
import { runScamRules, verdictFor } from '@/lib/scamRules';
import { buildReframes, formatVnd } from '@/lib/reframeTemplates';
import { scamSamples } from '@/lib/seedData';
import { mockCandidates, mockDomino } from '@/lib/mockData';

describe('stateMachine — mỗi dòng bảng một test', () => {
  it('HEALTHY → AIRLOCK_WARNING khi vượt Cap', () => expect(transition('HEALTHY', 'CHECKOUT_ATTEMPT', { saleSpent: 0, orderTotal: 950_000, cap: 350_000 }).next).toBe('AIRLOCK_WARNING'));
  it('HEALTHY → AIRLOCK_WARNING khi DTI ≥ 0,3', () => expect(transition('HEALTHY', 'CHECKOUT_ATTEMPT', { orderTotal: 100_000, cap: 350_000, dti: 0.3 }).reason).toBe('DTI_HIGH'));
  it('AIRLOCK_WARNING → HEALTHY khi bớt về dưới Cap và DTI < 0,3', () => expect(transition('AIRLOCK_WARNING', 'FRICTION_RESOLVED', { resolvedTotal: 200_000, cap: 350_000, dti: 0.1 }).next).toBe('HEALTHY'));
  it('AIRLOCK_WARNING → ROLLOVER_RISK khi C_{T+1} < 0', () => expect(transition('AIRLOCK_WARNING', 'CHECKOUT_COMMITTED', { closingT1: -530_000 }).next).toBe('ROLLOVER_RISK'));
  it('AIRLOCK_WARNING → ROLLOVER_RISK khi score ≥ 40', () => expect(transition('AIRLOCK_WARNING', 'CHECKOUT_COMMITTED', { closingT1: 10, chronicScore: 40 }).next).toBe('ROLLOVER_RISK'));
  it('ROLLOVER_RISK → SOFT_LOCKED khi k ≥ 2', () => expect(transition('ROLLOVER_RISK', 'BILL_CYCLE_CLOSED', { rolloverMonths: 2 }).next).toBe('SOFT_LOCKED'));
  it('ROLLOVER_RISK → SOFT_LOCKED khi gói chỉ soft-lock', () => expect(transition('ROLLOVER_RISK', 'INTERVENTION_DEPLOYED', { pkg: mockCandidates[0] }).next).toBe('SOFT_LOCKED'));
  it('ROLLOVER_RISK → DEBT_EXIT_MODE khi gói có góp', () => expect(transition('ROLLOVER_RISK', 'INTERVENTION_DEPLOYED', { pkg: mockCandidates[2] }).next).toBe('DEBT_EXIT_MODE'));
  it('ROLLOVER_RISK → AIRLOCK_WARNING khi R72 < 0,3', () => expect(transition('ROLLOVER_RISK', 'BILL_CYCLE_CLOSED', { rolloverMonths: 0, respend72hRatio: 0.1 }).next).toBe('AIRLOCK_WARNING'));
  it('SOFT_LOCKED → DEBT_EXIT_MODE', () => {
    expect(transition('SOFT_LOCKED', 'DEBT_EXIT_ACCEPTED').next).toBe('DEBT_EXIT_MODE');
    expect(transition('SOFT_LOCKED', 'INTERVENTION_DEPLOYED', { pkg: mockCandidates[2] }).next).toBe('DEBT_EXIT_MODE');
  });
  it('DEBT_EXIT_MODE → SOFT_LOCKED khi lỡ kỳ', () => expect(transition('DEBT_EXIT_MODE', 'PLAN_PAYMENT_MISSED').next).toBe('SOFT_LOCKED'));
  it('DEBT_EXIT_MODE → HEALTHY khi hết nợ, 2 kỳ sạch', () => expect(transition('DEBT_EXIT_MODE', 'BILL_CYCLE_CLOSED', { outstanding: 0, cleanCycles: 2 }).next).toBe('HEALTHY'));
  it('DEMO_RESET → trạng thái seed', () => expect(transition('SOFT_LOCKED', 'DEMO_RESET', { seedState: 'HEALTHY' }).next).toBe('HEALTHY'));
  it('cặp không hợp lệ → NO_TRANSITION', () => {
    const bad: [Parameters<typeof transition>[0], Parameters<typeof transition>[1]][] = [
      ['HEALTHY', 'PLAN_PAYMENT_MISSED'], ['HEALTHY', 'DEBT_EXIT_ACCEPTED'], ['SOFT_LOCKED', 'CHECKOUT_ATTEMPT'],
      ['DEBT_EXIT_MODE', 'CHECKOUT_COMMITTED'], ['AIRLOCK_WARNING', 'BILL_CYCLE_CLOSED'], ['HEALTHY', 'CHECKOUT_ATTEMPT'],
    ];
    for (const [s, e] of bad) expect(transition(s, e, { orderTotal: 0, cap: 100 })).toEqual({ next: s, reason: 'NO_TRANSITION' });
  });
  it('stateAfterIntervention luôn có tác dụng', () => {
    expect(stateAfterIntervention('HEALTHY', mockCandidates[2]).next).toBe('DEBT_EXIT_MODE');
    expect(stateAfterIntervention('AIRLOCK_WARNING', mockCandidates[1]).next).toBe('SOFT_LOCKED');
  });
});

describe('numberGuard', () => {
  it('chuẩn hóa 950k, 950.000đ, 1,25 triệu, 26,5k', () => {
    expect(extractNumbers('950k và 950.000đ, 1,25 triệu, 26,5k, 70%')).toEqual([950_000, 950_000, 1_250_000, 26_500, 70]);
  });
  it('cho phép số trong facts và số ≤ 31, chặn số lạ', () => {
    const allowed = allowedNumbers({ overBy: 600_000, alpha: 0.35 });
    expect(findStrayNumbers('Vượt 600.000đ, ngày 20, 35%', allowed)).toEqual([]);
    expect(findStrayNumbers('Vượt 700.000đ', allowed)).toEqual([700_000]);
  });
  it('thay trường có số lạ bằng fallback', () => {
    const r = guardNumbers({ a: 'Vượt 999.000đ', b: ['ok', 'tốn 123.456đ'] }, { a: 'FB', b: ['x', 'FB2'] }, { n: 1 });
    expect(r).toEqual({ value: { a: 'FB', b: ['ok', 'FB2'] }, tripped: true });
  });
});

describe('scamRules — 2 mẫu seed ra SCAM đúng loại', () => {
  for (const s of scamSamples) {
    it(s.id, () => {
      const r = runScamRules(s.text);
      expect(verdictFor(r.score)).toBe('SCAM');
      expect(r.scamType).toBe(s.expectedScamType);
    });
  }
  it('tin nhắn bình thường → LIKELY_SAFE', () => {
    const r = runScamRules('Tối nay nhóm mình học ở thư viện nhé, nhớ mang laptop.');
    expect(r.scamType).toBe('NONE');
    expect(verdictFor(r.score)).toBe('LIKELY_SAFE');
  });
  it('tên miền nhái', () => expect(runScamRules('Đăng nhập tại https://momo-hotro.com để nhận quà').scamType).toBe('PHISHING_LINK'));
});

describe('reframeTemplates', () => {
  it('950.000đ = 27 bữa cơm sinh viên', () => {
    expect(formatVnd(-530_000)).toBe('−530.000đ');
    expect(buildReframes({ amount: 950_000, mealPrice: 35_000, meals: 27, days: 13 }, mockDomino)).toEqual([
      '950.000đ = 27 bữa cơm sinh viên', '950.000đ = 13 ngày ăn', 'Chạm mốc 0đ từ ngày 20/01', 'Phí gối đầu dự kiến 26.500đ',
    ]);
  });
});
