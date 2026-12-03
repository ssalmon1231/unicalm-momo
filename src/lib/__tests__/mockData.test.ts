import { describe, expect, it } from 'vitest';
import { mockAnalyzeSale, mockAnalyzeSaleUpload, mockDomino, mockOrder, mockSaveProfile, mockSnapshot } from '@/lib/mockData';
import { seedBundle } from '@/lib/seedData';
import type { ProfileInput } from '@/types';

// Kiểm chứng mock khớp bảng A1 của Blueprint. Khi dominoEngine.ts xong, thêm test engine cho cùng các số.
describe('mockData khớp bảng kiểm chứng A1', () => {
  it('giỏ mặc định = 950.000đ', () => {
    expect(mockOrder.items.reduce((s, i) => s + i.price * i.qty, 0)).toBe(950_000);
    expect(mockOrder.total).toBe(950_000);
  });
  it('D = 1.000.000đ, Cap = 350.000đ, vượt 600.000đ', () => {
    expect(mockSnapshot.disposableAllowance).toBe(1_000_000);
    expect(mockSnapshot.saleBudgetCap).toBe(350_000);
    expect(mockAnalyzeSale.overBy).toBe(600_000);
  });
  it('domino T / T+1 / T+2', () => {
    const [t, t1, t2] = mockDomino.withPurchase.months;
    expect(t.closing).toBe(70_000);
    expect(t1.closing).toBe(-530_000);
    expect(t1.bnplDue).toBe(1_250_000);
    expect(t2.closing).toBe(-206_500);
    expect(t2.bnplDue).toBe(856_500);
    expect(mockDomino.firstZeroBalance?.date).toBe('2027-01-20');
  });
  it('quy đổi 27 bữa, 13 ngày ăn', () => {
    expect(mockAnalyzeSale.meal.meals).toBe(27);
    expect(mockAnalyzeSale.meal.days).toBe(13);
  });
  it('seed có 3 hồ sơ, 4 món sale, 2 mẫu lừa đảo, 3 alert, 21 điểm vận tốc', () => {
    expect(seedBundle.profiles).toHaveLength(3);
    expect(seedBundle.flashSaleItems).toHaveLength(4);
    expect(seedBundle.scamSamples).toHaveLength(2);
    expect(seedBundle.alerts).toHaveLength(3);
    expect(seedBundle.velocitySeries).toHaveLength(21);
  });
  it('3 tháng giao dịch của Linh suy ra F = 2.500.000đ mỗi tháng', () => {
    const linh = seedBundle.profiles.find((p) => p.seedKey === 'linh')!;
    const fixed = seedBundle.transactions.filter(
      (t) => t.studentId === linh.id && ['RENT', 'UTILITIES', 'FOOD_ESSENTIAL'].includes(t.category),
    );
    expect(fixed.reduce((s, t) => s + t.amount, 0)).toBe(2_500_000 * 3);
  });
  it('mock ảnh giỏ UPLOAD đọc được 3 món, tổng 950.000đ', () => {
    expect(mockAnalyzeSaleUpload.extraction?.imageKind).toBe('cart');
    expect(mockAnalyzeSaleUpload.extraction?.items).toHaveLength(3);
    expect(mockAnalyzeSaleUpload.extraction?.totalDetected).toBe(950_000);
    expect(mockAnalyzeSaleUpload.extraction?.totalSource).toBe('screen');
    expect(mockAnalyzeSaleUpload.orderTotal).toBe(950_000);
  });
  it('mockSaveProfile trả hồ sơ self, tên đã trim, cap nhỏ hơn khả dụng', () => {
    const input: ProfileInput = {
      fullName: '  Minh An  ', schoolLabel: 'Sinh viên năm 2 · Thủ Đức',
      monthlyAllowance: 3_500_000, allowanceDay: 5,
      rentPerMonth: 1_500_000, utilitiesPerMonth: 300_000, foodPerMonth: 1_000_000,
      mealPrice: 35_000, creditLimit: 1_500_000, outstandingBalance: 580_000, bnplDueDay: 10,
    };
    const { profile, snapshot } = mockSaveProfile('00000000-0000-4000-8000-000000000001', input);
    expect(profile.seedKey).toBe('self');
    expect(profile.fullName).toBe('Minh An');
    expect(snapshot.recurringFixedCosts).toBe(2_800_000);
    expect(snapshot.saleBudgetCap).toBe(245_000);
    expect(snapshot.saleBudgetCap).toBeLessThan(input.monthlyAllowance - input.rentPerMonth - input.foodPerMonth);
  });
});
