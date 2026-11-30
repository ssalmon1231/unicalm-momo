// Chạy route thật ở chế độ không có GEMINI_API_KEY và không có Supabase → fallback + kho bộ nhớ.
import { beforeAll, describe, expect, it } from 'vitest';
import type { AnalyzeSaleResponse, ApiResponse, ApproveInterventionResponse, CheckoutCommitResponse, DebtExitResponse, RiskAgentResponse, ScanScamResponse } from '@/types';
import { POST as analyzeSale } from '@/app/api/analyze-sale/route';
import { POST as commit } from '@/app/api/checkout/commit/route';
import { POST as scanScam } from '@/app/api/scan-scam/route';
import { POST as debtExit } from '@/app/api/debt-exit/route';
import { POST as riskAgent } from '@/app/api/risk-agent/route';
import { POST as approve } from '@/app/api/interventions/approve/route';
import { mockOrder } from '@/lib/mockData';
import { SEED_SESSION_ID, STUDENT_IDS, scamSamples, seedAlerts } from '@/lib/seedData';

const SID = '11111111-1111-4111-8111-111111111111'; // phiên riêng cho test (kho bộ nhớ)
const req = (body: unknown) => new Request('http://x/api', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
async function call<T>(fn: (r: Request) => Promise<Response>, body: unknown): Promise<ApiResponse<T>> {
  return (await fn(req(body))).json() as Promise<ApiResponse<T>>;
}
function ok<T>(r: ApiResponse<T>): T {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.data;
}

beforeAll(() => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

describe('luồng demo 3 phút (fallback, không key)', () => {
  let analysis: AnalyzeSaleResponse;

  it('analyze-sale trả đúng số bảng A1 + văn đã duyệt', async () => {
    const r = await call<AnalyzeSaleResponse>(analyzeSale, { sessionId: SID, studentId: STUDENT_IDS.linh, mode: 'CHECKOUT', order: mockOrder });
    analysis = ok(r);
    expect(r.ok && r.meta.source).toBe('fallback');
    expect(analysis.orderTotal).toBe(950_000);
    expect(analysis.snapshot.saleBudgetCap).toBe(350_000);
    expect(analysis.overBy).toBe(600_000);
    expect(analysis.domino.withPurchase.months[1].closing).toBe(-530_000);
    expect(analysis.domino.firstZeroBalance?.date).toBe('2027-01-20');
    expect(analysis.meal).toMatchObject({ meals: 27, days: 13 });
    expect(analysis.projectedState).toBe('ROLLOVER_RISK');
    expect(analysis.friction).toEqual({ required: true, seconds: 30 });
    expect(analysis.ai.coolingQuestions.map((q) => q.id)).toEqual(['q1', 'q2', 'q3']);
    expect(analysis.ai.headlineVi).toContain('600.000đ');
  });

  it('analyze-sale với giỏ khác → fallback tự sinh, vẫn đúng schema', async () => {
    const order = { ...mockOrder, items: [mockOrder.items[2]], total: 202_000 };
    const d = ok(await call<AnalyzeSaleResponse>(analyzeSale, { sessionId: SID, studentId: STUDENT_IDS.linh, mode: 'CHECKOUT', order }));
    expect(d.overBudget).toBe(false);
    expect(d.friction.required).toBe(false);
    expect(d.ai.fomoTactics.length).toBeGreaterThan(0);
  });

  it('checkout/commit PROCEED → ROLLOVER_RISK + alert mới', async () => {
    const d = ok(await call<CheckoutCommitResponse>(commit, { sessionId: SID, studentId: STUDENT_IDS.linh, analysisId: analysis.analysisId, order: mockOrder, decision: 'PROCEED', answers: {} }));
    expect(d.transaction?.amount).toBe(950_000);
    expect(d.profile.accountState).toBe('ROLLOVER_RISK');
    expect(d.profile.saleSpent).toBe(950_000);
    expect(d.profile.outstandingBalance).toBe(1_530_000);
    expect(d.newAlert?.metrics.projectedDeficitT1).toBe(530_000);
    expect(d.newAlert?.severity).toBe('HIGH');
  });

  it('debt-exit sau khi mua: cắt 18.276đ/ngày', async () => {
    const d = ok(await call<DebtExitResponse>(debtExit, { sessionId: SID, studentId: STUDENT_IDS.linh, accept: false }));
    expect(d.plan.requiredCutPerDay).toBe(18_276);
    expect(d.plan.installmentOptions).toEqual([{ months: 2, monthlyAmount: 475_000 }, { months: 3, monthlyAmount: 316_666 }]);
    expect(d.plan.exitDateEstimate).toBe('2027-03-10');
    expect(d.profile.accountState).toBe('ROLLOVER_RISK');
  });

  it('risk-agent → approve 2 lần chỉ 1 lần DEPLOYED', async () => {
    const commitRes = ok(await call<CheckoutCommitResponse>(commit, { sessionId: '22222222-2222-4222-8222-222222222222', studentId: STUDENT_IDS.linh, analysisId: analysis.analysisId, order: mockOrder, decision: 'PROCEED', answers: {} }));
    const ra = ok(await call<RiskAgentResponse>(riskAgent, { sessionId: '22222222-2222-4222-8222-222222222222', alertId: commitRes.newAlert!.id }));
    expect(ra.candidates).toHaveLength(3);
    expect(ra.ai.chosenIndex).toBe(2);
    expect(ra.intervention.package.installmentSplit?.monthlyAmount).toBe(316_666);
    // bấm soạn lần 2 → cùng bản nháp
    const ra2 = ok(await call<RiskAgentResponse>(riskAgent, { sessionId: '22222222-2222-4222-8222-222222222222', alertId: commitRes.newAlert!.id }));
    expect(ra2.intervention.id).toBe(ra.intervention.id);

    const body = { sessionId: '22222222-2222-4222-8222-222222222222', interventionId: ra.intervention.id, idempotencyKey: ra.intervention.idempotencyKey, analystName: 'Analyst demo' };
    const a1 = ok(await call<ApproveInterventionResponse>(approve, body));
    expect(a1.alreadyDeployed).toBe(false);
    expect(a1.intervention.status).toBe('DEPLOYED');
    expect(a1.profile.accountState).toBe('DEBT_EXIT_MODE');
    expect(a1.profile.lockedCategories).toEqual(['SHOPPING', 'ENTERTAINMENT']);
    const a2 = ok(await call<ApproveInterventionResponse>(approve, body));
    expect(a2.alreadyDeployed).toBe(true);
  });

  it('risk-agent cho Khoa (chronic) chọn gói C', async () => {
    const khoa = seedAlerts.find((a) => a.studentId === STUDENT_IDS.khoa)!;
    const d = ok(await call<RiskAgentResponse>(riskAgent, { sessionId: SEED_SESSION_ID, alertId: khoa.id }));
    expect(d.candidates[d.ai.chosenIndex].installmentSplit).not.toBeNull();
  });

  it('scan-scam: 2 mẫu seed ra SCAM đúng loại', async () => {
    for (const s of scamSamples) {
      const d = ok(await call<ScanScamResponse>(scanScam, { sessionId: SID, studentId: STUDENT_IDS.linh, input: { kind: 'text', text: s.text } }));
      expect(d.verdict).toBe('SCAM');
      expect(d.scamType).toBe(s.expectedScamType);
      expect(d.safeExit.ctaRoute).toBe(s.id === 'bnpl-cashout' ? '/student/debt-exit' : null);
    }
  });

  it('lỗi Zod → VALIDATION 400', async () => {
    const res = await analyzeSale(req({ sessionId: 'x', mode: 'CHECKOUT' }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiResponse<unknown>;
    expect(!body.ok && body.error.code).toBe('VALIDATION');
  });

  it('NOT_FOUND khi alert không tồn tại', async () => {
    const res = await riskAgent(req({ sessionId: SID, alertId: '99999999-9999-4999-8999-999999999999' }));
    expect(res.status).toBe(404);
  });
});
