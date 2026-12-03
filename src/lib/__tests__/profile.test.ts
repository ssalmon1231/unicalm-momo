// API hồ sơ thật: chạy trên kho bộ nhớ (không Supabase, không key) như api.test.ts.
import { beforeAll, describe, expect, it } from 'vitest';
import type { ApiResponse, ProfileInput } from '@/types';
import { POST as saveProfile } from '@/app/api/profile/route';
import { POST as deleteProfile } from '@/app/api/profile/delete/route';
import { deleteSelfProfile, resetMemory, saveSelfProfile, selfDeclaredBill, selfDeclaredTransactions } from '@/app/api/_lib/store';
import { inferRecurringFixedCosts } from '@/lib/dominoEngine';

const SID = '33333333-3333-4333-8333-333333333333';
const NOW = '2026-12-12T10:00:00+07:00';

const input: ProfileInput = {
  fullName: '  Minh An  ', schoolLabel: 'Sinh viên năm 2 · Thủ Đức',
  monthlyAllowance: 3_500_000, allowanceDay: 5,
  rentPerMonth: 1_500_000, utilitiesPerMonth: 300_000, foodPerMonth: 1_000_000,
  mealPrice: 35_000, creditLimit: 1_500_000, outstandingBalance: 580_000, bnplDueDay: 10,
};

const req = (body: unknown) => new Request('http://x/api/profile', {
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

describe('POST /api/profile — kiểm tra đầu vào', () => {
  it('thiếu đồng ý → VALIDATION nhắc đồng ý', async () => {
    const r = await call(saveProfile, { sessionId: SID, input });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('VALIDATION');
      expect(r.error.messageVi).toContain('đồng ý');
    }
  });

  it('dư nợ 2.000.000 > hạn mức 1.500.000 → đúng câu lỗi', async () => {
    const r = await call(saveProfile, { sessionId: SID, input: { ...input, outstandingBalance: 2_000_000 }, consent: true });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.messageVi).toBe('Bạn đang nợ nhiều hơn hạn mức. Xem lại hai số này nhé.');
  });
});

describe('saveSelfProfile / deleteSelfProfile — kho bộ nhớ', () => {
  let firstId = '';

  it('tạo mới: seedKey self, F = 2.800.000đ, cap < 1.000.000đ', async () => {
    const d = await saveSelfProfile(SID, input, NOW);
    firstId = d.profile.id;
    expect(d.profile.seedKey).toBe('self');
    expect(d.profile.fullName).toBe('Minh An');
    expect(d.profile.isPrimary).toBe(false);
    expect(d.profile.saleSpent).toBe(0);
    expect(d.snapshot.recurringFixedCosts).toBe(2_800_000);
    expect(d.snapshot.saleBudgetCap).toBeLessThan(1_000_000);
  });

  it('sửa lần 2 giữ id, F đổi theo, không nhân đôi giao dịch', async () => {
    const d = await saveSelfProfile(SID, { ...input, rentPerMonth: 1_700_000 }, NOW);
    expect(d.profile.id).toBe(firstId);
    expect(d.snapshot.recurringFixedCosts).toBe(3_000_000);
    const declared = selfDeclaredTransactions({ ...input, rentPerMonth: 1_700_000 }, NOW);
    expect(declared).toHaveLength(9); // 3 khoản × 3 tháng
  });

  it('xóa → deleted true; xóa lần 2 → false; tạo lại → id mới', async () => {
    const r1 = ok(await call<{ deleted: boolean }>(deleteProfile, { sessionId: SID }));
    expect(r1.deleted).toBe(true);
    expect((await deleteSelfProfile(SID)).deleted).toBe(false);
    const again = await saveSelfProfile(SID, input, NOW);
    expect(again.profile.id).not.toBe(firstId);
  });
});

describe('dữ liệu tự khai → engine', () => {
  it('đủ 3 khoản cố định ở 3 mốc now', () => {
    for (const now of ['2026-12-02T10:00:00+07:00', '2026-12-30T10:00:00+07:00', '2027-01-15T10:00:00+07:00']) {
      const txns = selfDeclaredTransactions(input, now)
        .map((t, i) => ({ ...t, id: `tx-${i}`, sessionId: SID, studentId: 'p' }));
      const fixed = inferRecurringFixedCosts(txns, now);
      expect(fixed.reduce((s, r) => s + r.monthlyAmount, 0)).toBe(2_800_000);
    }
  });

  it('hóa đơn đến hạn 10/12 khi now 2/12, 10/1 khi now 15/12', () => {
    expect(selfDeclaredBill(input, '2026-12-02T10:00:00+07:00')).toMatchObject({
      dueDate: '2026-12-10', cycleMonth: '2026-11-01', amountDue: 580_000, status: 'OPEN',
    });
    expect(selfDeclaredBill(input, '2026-12-15T10:00:00+07:00')).toMatchObject({
      dueDate: '2027-01-10', cycleMonth: '2026-12-01',
    });
    expect(selfDeclaredBill({ ...input, outstandingBalance: 0 }, NOW)).toBeNull();
  });
});
