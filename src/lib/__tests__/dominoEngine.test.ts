import { describe, expect, it } from 'vitest';
import {
  buildFinance, computeAirlockCap, computeChronicScore, computeDisposable, computeSteppedLimit, dominoForOrder,
  findZeroBalanceDay, inferRecurringFixedCosts, simulateDomino, splitInstallments, toMealEquivalent, buildMicroCuts,
  computeSafeToSpend, fallbackPackageIndex, buildInterventionCandidates,
} from '@/lib/dominoEngine';
import { seedBills, seedProfiles, seedTransactions } from '@/lib/seedData';
import { mockOrder } from '@/lib/mockData';

const NOW = '2026-12-12T00:01:00+07:00';
const linh = seedProfiles.find((p) => p.seedKey === 'linh')!;
const linhTx = seedTransactions.filter((t) => t.studentId === linh.id);
const linhBills = seedBills.filter((b) => b.studentId === linh.id);

describe('Bảng A1 — test vàng từ dữ liệu seed của Linh', () => {
  const fin = buildFinance(linh, linhTx, linhBills, NOW);
  const domino = dominoForOrder(linh, fin, NOW, mockOrder);
  const [t, t1, t2] = domino.withPurchase.months;

  it('F = 2.500.000đ, D = 1.000.000đ, V = 350.000đ, H = 300.000đ', () => {
    expect(fin.disp.fixedCosts).toBe(2_500_000);
    expect(fin.disp.disposable).toBe(1_000_000);
    expect(fin.disp.variableEssentials).toBe(350_000);
    expect(fin.disp.habitualBnpl).toBe(300_000);
    expect(fin.dueThisMonth).toBe(580_000);
  });
  it('Cap (α 0,35) = 350.000đ, giỏ 950.000đ vượt 600.000đ', () => {
    expect(fin.snapshot.saleBudgetCap).toBe(350_000);
    expect(mockOrder.total - fin.snapshot.saleBudgetCap).toBe(600_000);
  });
  it('cuối T +70.000đ', () => expect(t.closing).toBe(70_000));
  it('cuối T+1 −530.000đ, Due 1.250.000đ', () => {
    expect(t1.bnplDue).toBe(1_250_000);
    expect(t1.closing).toBe(-530_000);
    expect(t1.deficit).toBe(530_000);
  });
  it('cuối T+2 −206.500đ, Due 856.500đ gồm phí 26.500đ', () => {
    expect(t2.bnplDue).toBe(856_500);
    expect(t2.rolloverFee).toBe(26_500);
    expect(t2.closing).toBe(-206_500);
    expect(domino.withPurchase.totalRolloverCost).toBe(26_500);
  });
  it('chạm 0đ ngày 20/01/2027', () => {
    expect(t1.zeroBalanceDay).toBe(20);
    expect(domino.firstZeroBalance).toEqual({ label: 'T+1', date: '2027-01-20' });
  });
  it('không mua: T+1 và T+2 dương', () => {
    const [, w1, w2] = domino.withoutPurchase.months;
    expect(w1.closing).toBe(420_000);
    expect(w2.closing).toBe(770_000);
    expect(domino.withoutPurchase.totalRolloverCost).toBe(0);
  });
  it('27 bữa, 13 ngày ăn', () => {
    expect(toMealEquivalent(950_000)).toEqual({ amount: 950_000, mealPrice: 35_000, meals: 27, days: 13 });
  });
});

describe('inferRecurringFixedCosts', () => {
  it('phòng, điện nước có ngày cố định; ăn cơ bản chia đều theo ngày', () => {
    const r = inferRecurringFixedCosts(linhTx, NOW);
    expect(r.find((x) => x.category === 'RENT')).toMatchObject({ monthlyAmount: 1_200_000, usualDay: 2 });
    expect(r.find((x) => x.category === 'UTILITIES')).toMatchObject({ monthlyAmount: 250_000, usualDay: 5 });
    expect(r.find((x) => x.category === 'FOOD_ESSENTIAL')).toMatchObject({ monthlyAmount: 1_050_000, usualDay: null });
  });
  it('bỏ khoản chỉ xuất hiện 1/3 tháng hoặc lệch > 15%', () => {
    const base = linhTx[0];
    const txns = [
      { ...base, merchant: 'Một lần', occurredAt: '2026-10-03T12:00:00+07:00' },
      { ...base, merchant: 'Lệch', amount: 100_000, occurredAt: '2026-09-03T12:00:00+07:00' },
      { ...base, merchant: 'Lệch', amount: 200_000, occurredAt: '2026-10-03T12:00:00+07:00' },
      { ...base, merchant: 'Lệch', amount: 100_000, occurredAt: '2026-11-03T12:00:00+07:00' },
    ];
    expect(inferRecurringFixedCosts(txns, NOW)).toEqual([]);
  });
});

describe('trường hợp biên', () => {
  it('D = 0 → Cap = 0', () => {
    const d = computeDisposable({ monthlyAllowance: 2_000_000 }, linhTx, NOW);
    expect(d.disposable).toBe(0);
    expect(computeAirlockCap(d.disposable, 'HEALTHY', 0)).toBe(0);
  });
  it('Cap trừ phần âm của tháng T, làm tròn xuống bội 10.000đ', () => {
    expect(computeAirlockCap(1_000_000, 'HEALTHY', -100_000)).toBe(250_000);
    expect(computeAirlockCap(999_999, 'AIRLOCK_WARNING', 0)).toBe(240_000);
    expect(computeAirlockCap(1_000_000, 'SOFT_LOCKED', 0)).toBe(0);
  });
  it('giỏ 0đ → hai kịch bản giống nhau', () => {
    const fin = buildFinance(linh, linhTx, linhBills, NOW);
    const d = dominoForOrder(linh, fin, NOW, { total: 0, installmentMonths: 1 });
    expect(d.withPurchase).toEqual(d.withoutPurchase);
    expect(d.firstZeroBalance).toBeNull();
    expect(toMealEquivalent(0).meals).toBe(0);
  });
  it('trả góp 3 kỳ: phần dư cộng kỳ cuối, Due T+1 = P/3 + H', () => {
    expect(splitInstallments(950_000, 3)).toEqual([316_666, 316_666, 316_668]);
    const fin = buildFinance(linh, linhTx, linhBills, NOW);
    const d = dominoForOrder(linh, fin, NOW, { total: 950_000, installmentMonths: 3 });
    expect(d.withPurchase.months[1].bnplDue).toBe(616_666);
    expect(d.withPurchase.months[2].bnplDue).toBe(616_666);
    expect(d.withPurchase.totalRolloverCost).toBe(0);
  });
  it('tháng 28/30/31 ngày: chi hằng ngày chia đều, phần dư dồn ngày cuối', () => {
    const base = { opening: 0, allowance: 1_000_000, allowanceDay: 1, recurring: [], bnplDue: 0, dueDay: 10 };
    // chi đúng bằng thu → không âm trong tháng nào
    for (const ym of ['2027-02', '2026-11', '2026-12']) {
      expect(findZeroBalanceDay({ ...base, ym, variableEssentials: 1_000_000 })).toBeNull();
      expect(findZeroBalanceDay({ ...base, ym, variableEssentials: 1_000_001 })).not.toBeNull();
    }
    // 28 ngày: 1.400.000đ/ngày 50.000đ; Due 856.500đ ngày 10 → âm ngày 24
    expect(findZeroBalanceDay({ ...base, ym: '2027-02', allowance: 3_500_000, variableEssentials: 1_400_000,
      recurring: [{ merchant: 'p', category: 'RENT', monthlyAmount: 1_200_000, usualDay: 2 },
        { merchant: 'e', category: 'UTILITIES', monthlyAmount: 250_000, usualDay: 5 }], bnplDue: 856_500 })).toBe(24);
  });
  it('domino không có chi cố định, không bill', () => {
    const d = simulateDomino({ now: NOW, allowance: 1_000_000, recurring: [], variableEssentials: 0, habitualBnpl: 0, dueThisMonth: 0, purchase: 0 });
    expect(d.withPurchase.months.map((m) => m.closing)).toEqual([1_000_000, 2_000_000, 3_000_000]);
  });
});

describe('hạn mức, điểm chronic, micro-cuts', () => {
  it('giảm hạn mức 15% / 20%, sàn 300.000đ', () => {
    expect(computeSteppedLimit(1_500_000, 45, 0)).toEqual({ fromLimit: 1_500_000, toLimit: 1_250_000, stepPct: 0.15 });
    expect(computeSteppedLimit(2_000_000, 82, 3)).toEqual({ fromLimit: 2_000_000, toLimit: 1_600_000, stepPct: 0.2 });
    expect(computeSteppedLimit(300_000, 10, 0).toLimit).toBe(300_000);
  });
  it('điểm chronic và cờ cứng R72 > 0,7', () => {
    const khoa = computeChronicScore({ respend72hRatio: 0.86, consecutiveRolloverMonths: 3, dti: 0.62, utilization: 0.86, velocityPerHour: 3, velocityBaseline: 1 });
    expect(khoa.chronicFlag).toBe(true);
    expect(khoa.chronicScore).toBe(87);
    expect(khoa.severity).toBe('CRITICAL');
    const ok = computeChronicScore({ respend72hRatio: 0, consecutiveRolloverMonths: 0, dti: 0, utilization: 0, velocityPerHour: 0, velocityBaseline: 1 });
    expect(ok).toMatchObject({ chronicScore: 0, chronicFlag: false, severity: 'LOW', levelVi: 'Thấp' });
  });
  it('micro-cuts theo thứ tự ưu tiên, không đụng thiết yếu', () => {
    const cuts = buildMicroCuts(18_000, { ENTERTAINMENT: 3_000, SHOPPING: 10_000, FOOD_DELIVERY: 3_000, FOOD_ESSENTIAL: 30_000 });
    expect(cuts.map((c) => c.category)).toEqual(['ENTERTAINMENT', 'SHOPPING', 'FOOD_DELIVERY']);
    expect(cuts.reduce((s, c) => s + c.savingPerDay, 0)).toBe(16_000);
  });
  it('safe-to-spend làm tròn 1.000đ, cắt mỗi ngày = ceil(R / số ngày đến hạn)', () => {
    const p = computeSafeToSpend({ now: NOW, balance: 2_000_000, remainingFixed: 0, bnplDueBeforeMonthEnd: 0, mealPrice: 35_000,
      projectedDeficit: 530_000, txns: linhTx });
    expect(p.daysRemaining).toBe(20);
    expect(p.dailySafeToSpend).toBe(89_000);
    expect(p.requiredCutPerDay).toBe(Math.ceil(530_000 / 29));
  });
  it('gói can thiệp: 3 gói khi có khoản góp, fallback chọn đúng', () => {
    const m = { respend72hRatio: 0.04, consecutiveRolloverMonths: 0, dti: 1.25, utilization: 1, velocityPerHour: 0, velocityBaseline: 1, chronicScore: 58, chronicFlag: false, projectedDeficitT1: 530_000 };
    const c = buildInterventionCandidates(linh, m, 1_000_000, 950_000);
    expect(c).toHaveLength(3);
    expect(c[2].installmentSplit).toMatchObject({ principal: 950_000, monthlyAmount: 316_666 });
    expect(fallbackPackageIndex(m, 3)).toBe(2);
    expect(fallbackPackageIndex({ ...m, projectedDeficitT1: 0, chronicScore: 75 }, 3)).toBe(1);
    expect(fallbackPackageIndex({ ...m, projectedDeficitT1: 0 }, 3)).toBe(0);
  });
});
