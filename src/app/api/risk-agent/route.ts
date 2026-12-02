// POST /api/risk-agent — Người 2. Engine sinh 2–3 gói hợp lệ, Gemini chỉ chọn + viết lý do; lưu bản nháp idempotent.
import { createHash } from 'node:crypto';
import type { Intervention, RiskAgentResponse } from '@/types';
import { riskAgentAiSchema, riskAgentRequestSchema } from '@/lib/schemas';
import { buildFinance, buildInterventionCandidates, fallbackPackageIndex } from '@/lib/dominoEngine';
import { callGeminiStructured, isForceFallback } from '@/lib/gemini';
import { RISK_PROMPT_VERSION, RISK_SYSTEM, RISK_TASK } from '@/lib/prompts/riskAgent';
import { riskAgentFallback } from '@/lib/fallbacks/riskAgent';
import { handle, nowFor } from '../_lib/http';
import { getAlert, getStudentBundle, saveDraftIntervention } from '../_lib/store';
import { saleBnplThisMonth } from '../_lib/finance';

export const runtime = 'nodejs';
export const maxDuration = 30;

/** UUID tất định từ chuỗi (để bấm "Soạn gói" nhiều lần chỉ tạo 1 bản nháp). */
function uuidFrom(s: string): string {
  const h = createHash('sha256').update(s).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export async function POST(req: Request) {
  return handle(req, riskAgentRequestSchema, async (body) => {
    const alert = await getAlert(body.sessionId, body.alertId);
    const { profile, transactions, bills } = await getStudentBundle(body.sessionId, alert.studentId);
    const now = nowFor(profile);
    const fin = buildFinance(profile, transactions, bills, now);
    const pending = saleBnplThisMonth(transactions, now);
    const principal = pending > 0 ? pending : profile.outstandingBalance;
    const metrics = alert.metrics;
    const candidates = buildInterventionCandidates(profile, metrics, fin.disp.disposable, principal);
    const fbIndex = fallbackPackageIndex(metrics, candidates.length);

    const ai = await callGeminiStructured({
      endpoint: 'risk-agent', promptVersion: RISK_PROMPT_VERSION, systemInstruction: RISK_SYSTEM, task: RISK_TASK,
      facts: { student: { fullName: profile.fullName, accountState: profile.accountState, creditLimit: profile.creditLimit, outstandingBalance: profile.outstandingBalance },
        alertType: alert.alertType, severity: alert.severity, metrics, candidates, recommendedByRules: fbIndex },
      schema: riskAgentAiSchema, fallback: riskAgentFallback(profile.fullName, metrics, candidates, fbIndex),
      temperature: 0.2, maxOutputTokens: 1100, forceFallback: isForceFallback(req),
      validate: (v) => v.chosenIndex < candidates.length,
    });

    const idempotencyKey = uuidFrom(`${body.sessionId}|${body.alertId}|${RISK_PROMPT_VERSION}`);
    const draft: Intervention = {
      id: crypto.randomUUID(), sessionId: body.sessionId, alertId: alert.id, studentId: profile.id, idempotencyKey,
      status: 'DRAFT', package: candidates[ai.data.chosenIndex], aiNarrative: ai.data.narrativeVi, studentMessage: ai.data.studentMessageVi,
      aiSource: ai.source, approvedBy: null, deployedAt: null, createdAt: now, updatedAt: now,
    };
    const saved = await saveDraftIntervention(draft);
    const data: RiskAgentResponse = {
      intervention: saved, candidates,
      ai: { narrativeVi: ai.data.narrativeVi, rationaleVi: ai.data.rationaleVi, studentMessageVi: ai.data.studentMessageVi, chosenIndex: ai.data.chosenIndex, confidence: ai.data.confidence },
    };
    return { data, source: ai.source, promptVersion: RISK_PROMPT_VERSION, guardTripped: ai.guardTripped };
  });
}
