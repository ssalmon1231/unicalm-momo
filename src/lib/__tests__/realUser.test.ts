// Hồ sơ người dùng thật: giờ thực, Domino hợp lệ, mua giỏ tải lên không dùng lời soạn sẵn.
import { beforeAll, describe, expect, it } from 'vitest';
import type {
  AnalyzeSaleResponse, ApiResponse, CheckoutCommitResponse, ProfileInput, SaveProfileResponse, StudentProfile,
} from '@/types';
import { POST as saveProfile } from '@/app/api/profile/route';
import { POST as analyzeSale } from '@/app/api/analyze-sale/route';
import { POST as commit } from '@/app/api/checkout/commit/route';
import { resetMemory, selfDeclaredBill, selfDeclaredTransactions } from '@/app/api/_lib/store';
import { buildFinance, dominoForOrder } from '@/lib/dominoEngine';
import { demoNow, nowFor } from '@/app/api/_lib/http';
import { saleCurated } from '@/lib/fallbacks/sale';
import { mockOrder } from '@/lib/mockData';

const SID = '44444444-4444-4444-8444-444444444444';

const input: ProfileInput = {
  fullName: 'Minh An', schoolLabel: 'Sinh viên năm 2 · Thủ Đức',
  monthlyAllowance: 3_500_000, allowanceDay: 5,
  rentPerMonth: 1_500_000, utilitiesPerMonth: 300_000, foodPerMonth: 1_000_000,
  mealPrice: 35_000, creditLimit: 1_500_000, outstandingBalance: 580_000, bnplDueDay: 10,
};

const req = (body: unknown) => new Request('http://x/api', {
  method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' },
});
async function call<T>(fn: (r: Request) => Promise<Response>, body: unknown): Promise<ApiResponse<T>> {
  return (await fn(req(body))).json() as Promise<ApiResponse<T>>;
}
function ok<T>(r: ApiResponse<T>): T {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.data;
}

beforeAll(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.GEMINI_API_KEY;
  resetMemory();
});

describe('nowFor', () => {
  it('hồ sơ self dùng giờ thực, hồ sơ mẫu giữ đồng hồ demo', () => {
    const now = Date.parse(nowFor({ seedKey: 'self' }));
    expect(Number.isFinite(now)).toBe(true);
    expect(Math.abs(Date.now() - now)).toBeLessThan(5_000);
    expect(nowFor({ seedKey: 'linh' })).toBe(demoNow());
  });
});

describe('Domino của hồ sơ self luôn hợp lệ', () => {
  it('số hữu hạn, bnplDue T+1 ≥ 950.000đ ở 3 mốc now', () => {
    for (const now of ['2026-12-02T10:00:00+07:00', '2026-12-30T10:00:00+07:00', '2027-01-15T10:00:00+07:00']) {
      const profile: StudentProfile = {
        id: 'p', sessionId: SID, seedKey: 'self', isPrimary: false, fullName: 'Minh An', schoolLabel: 'Thủ Đức',
        avatarUrl: null, monthlyAllowance: input.monthlyAllowance, allowanceDay: input.allowanceDay,
        mealPrice: input.mealPrice, bnplDueDay: input.bnplDueDay, creditLimit: input.creditLimit,
        baseCreditLimit: input.creditLimit, outstandingBalance: input.outstandingBalance, accountState: 'HEALTHY',
        saleBudgetCap: 0, saleSpent: 0, airlockArmedAt: null, lockedCategories: [], cooldownUntil: null,
        chronicScore: 0, consecutiveRolloverMonths: 0, updatedAt: now,
      };
      const transactions = selfDeclaredTransactions(input, now)
        .map((t, i) => ({ ...t, id: `tx-${i}`, sessionId: SID, studentId: 'p' }));
      const bill = selfDeclaredBill(input, now);
      const bills = bill ? [{ ...bill, id: 'bill-1', sessionId: SID, studentId: 'p' }] : [];

      const fin = buildFinance(profile, transactions, bills, now);
      const domino = dominoForOrder(profile, fin, now, { total: 950_000, installmentMonths: 1 });
      for (const m of domino.withPurchase.months) {
        for (const key of ['opening', 'inflow', 'fixedCosts', 'variableEssentials', 'bnplDue', 'rolloverFee', 'closing', 'deficit'] as const) {
          expect(Number.isFinite(m[key]), `${now} ${m.label} ${key}`).toBe(true);
        }
      }
      expect(domino.withPurchase.months[1].bnplDue).toBeGreaterThanOrEqual(950_000);
    }
  });
});

describe('luồng mua hàng của hồ sơ self', () => {
  let studentId = '';

  it('tạo hồ sơ self qua POST /api/profile', async () => {
    const d = ok(await call<SaveProfileResponse>(saveProfile, { sessionId: SID, input, consent: true }));
    studentId = d.profile.id;
    expect(d.profile.seedKey).toBe('self');
    expect(d.profile.saleSpent).toBe(0);
  });

  it('analyze-sale vượt ngân sách → không dùng câu soạn sẵn cho hồ sơ mẫu', async () => {
    const d = ok(await call<AnalyzeSaleResponse>(analyzeSale, {
      sessionId: SID, studentId, mode: 'CHECKOUT', order: mockOrder,
    }));
    expect(d.overBudget).toBe(true);
    expect(d.overBy).toBeGreaterThan(0);
    const curated = saleCurated(mockOrder.items, 1);
    expect(d.ai.headlineVi).not.toBe(curated?.headlineVi);
  });

  it('commit PROCEED với giỏ tải lên → giao dịch UPLOAD, cảnh báo mới, ROLLOVER_RISK', async () => {
    const analysis = ok(await call<AnalyzeSaleResponse>(analyzeSale, {
      sessionId: SID, studentId, mode: 'CHECKOUT', order: mockOrder,
    }));
    const uploadOrder = {
      ...mockOrder,
      items: mockOrder.items.map((it, i) => ({ ...it, sku: `UPLOAD-${i + 1}` })),
    };
    const d = ok(await call<CheckoutCommitResponse>(commit, {
      sessionId: SID, studentId, analysisId: analysis.analysisId, order: uploadOrder, decision: 'PROCEED', answers: {},
    }));
    expect(d.transaction).not.toBeNull();
    expect(d.transaction?.merchant).toBe('Giỏ hàng tải lên');
    expect(d.transaction?.source).toBe('UPLOAD');
    expect(d.newAlert).not.toBeNull();
    expect(d.profile.accountState).toBe('ROLLOVER_RISK');
  });
});

describe('tải ảnh giỏ hàng (UPLOAD)', () => {
  const USID = '55555555-5555-4555-8555-555555555555';
  let studentId = '';

  it('tạo hồ sơ self cho phiên tải ảnh', async () => {
    const d = ok(await call<SaveProfileResponse>(saveProfile, { sessionId: USID, input, consent: true }));
    studentId = d.profile.id;
    expect(d.profile.seedKey).toBe('self');
  });

  it('base64 hỏng → IMAGE_INVALID', async () => {
    const r = await call<AnalyzeSaleResponse>(analyzeSale, {
      sessionId: USID, studentId, mode: 'UPLOAD', image: { mimeType: 'image/jpeg', base64: 'not-base64!!' },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('IMAGE_INVALID');
  });

  it('base64 > 2.000.000 ký tự → VALIDATION', async () => {
    const r = await call<AnalyzeSaleResponse>(analyzeSale, {
      sessionId: USID, studentId, mode: 'UPLOAD', image: { mimeType: 'image/jpeg', base64: 'A'.repeat(2_000_001) },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('VALIDATION');
  });

  it('không có key → extraction null, orderTotal 0', async () => {
    const d = ok(await call<AnalyzeSaleResponse>(analyzeSale, {
      sessionId: USID, studentId, mode: 'UPLOAD', image: { mimeType: 'image/jpeg', base64: 'A'.repeat(400) },
    }));
    expect(d.extraction).toBeNull();
    expect(d.orderTotal).toBe(0);
  });

  it('confirmedTotal 950.000 → orderTotal 950.000, overBudget true', async () => {
    const d = ok(await call<AnalyzeSaleResponse>(analyzeSale, {
      sessionId: USID, studentId, mode: 'UPLOAD',
      image: { mimeType: 'image/jpeg', base64: 'A'.repeat(400) }, confirmedTotal: 950_000,
    }));
    expect(d.orderTotal).toBe(950_000);
    expect(d.overBudget).toBe(true);
  });
});
