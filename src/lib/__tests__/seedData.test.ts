import { describe, expect, it } from 'vitest';
import { buildFinance, computeDisposable } from '@/lib/dominoEngine';
import { seedBills, seedProfiles, seedTransactions } from '@/lib/seedData';

const NOW = '2026-12-12T00:01:00+07:00';
const MONTHS = ['2026-09', '2026-10', '2026-11'];
const byKey = (key: string) => {
  const profile = seedProfiles.find((p) => p.seedKey === key)!;
  return {
    profile,
    txns: seedTransactions.filter((t) => t.studentId === profile.id),
    bills: seedBills.filter((b) => b.studentId === profile.id),
  };
};

describe('Seed P0 — cả 3 hồ sơ mẫu đều có 3 tháng giao dịch', () => {
  for (const key of ['linh', 'khoa', 'thu']) {
    it(`${key}: đủ 3 tháng, không trùng id, đúng session`, () => {
      const { profile, txns } = byKey(key);
      const months = new Set(txns.map((t) => t.occurredAt.slice(0, 7)));
      expect([...months].sort()).toEqual(MONTHS);
      for (const ym of MONTHS) expect(txns.filter((t) => t.occurredAt.startsWith(ym)).length).toBeGreaterThanOrEqual(10);
      expect(new Set(txns.map((t) => t.id)).size).toBe(txns.length);
      expect(new Set(seedTransactions.map((t) => t.id)).size).toBe(seedTransactions.length);
      for (const t of txns) expect(t.sessionId).toBe(profile.sessionId);
    });
  }

  it('Khoa: F = 3.000.000đ, D = 1.000.000đ, dư nợ = bill kỳ 11 đang mở', () => {
    const { profile, txns, bills } = byKey('khoa');
    const disp = computeDisposable(profile, txns, NOW);
    expect(disp.fixedCosts).toBe(3_000_000);
    expect(disp.disposable).toBe(1_000_000);
    const open = bills.filter((b) => b.status === 'OPEN');
    expect(open).toHaveLength(1);
    expect(open[0].amountDue).toBe(profile.outstandingBalance);
  });

  it('Thư: F = 2.200.000đ, D = 800.000đ, dư nợ = bill kỳ 11 đang mở', () => {
    const { profile, txns, bills } = byKey('thu');
    const disp = computeDisposable(profile, txns, NOW);
    expect(disp.fixedCosts).toBe(2_200_000);
    expect(disp.disposable).toBe(800_000);
    const open = bills.filter((b) => b.status === 'OPEN');
    expect(open).toHaveLength(1);
    expect(open[0].amountDue).toBe(profile.outstandingBalance);
  });

  it('ngân sách sale engine tính khớp saleBudgetCap trong seed', () => {
    for (const key of ['linh', 'khoa', 'thu']) {
      const { profile, txns, bills } = byKey(key);
      const fin = buildFinance(profile, txns, bills, NOW);
      expect(fin.snapshot.saleBudgetCap).toBe(profile.saleBudgetCap);
    }
  });

  it('Linh không đổi: bảng A1 vẫn F = 2.500.000đ, cap 350.000đ', () => {
    const { profile, txns, bills } = byKey('linh');
    const fin = buildFinance(profile, txns, bills, NOW);
    expect(fin.disp.fixedCosts).toBe(2_500_000);
    expect(fin.snapshot.saleBudgetCap).toBe(350_000);
  });
});
