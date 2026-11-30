// POST /api/scan-scam — Người 2. Luật tất định luôn chạy; Gemini mổ xẻ; điểm cuối = max(luật, AI).
import type { ScanScamResponse } from '@/types';
import { scamAiSchema, scanScamRequestSchema } from '@/lib/schemas';
import { runScamRules, verdictFor } from '@/lib/scamRules';
import { extractNumbers } from '@/lib/numberGuard';
import { callGeminiStructured, isForceFallback } from '@/lib/gemini';
import { SCAM_PROMPT_VERSION, SCAM_SYSTEM, SCAM_TASK } from '@/lib/prompts/scanScam';
import { scamCurated, scamFallback } from '@/lib/fallbacks/scam';
import { handle } from '../_lib/http';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function POST(req: Request) {
  return handle(req, scanScamRequestSchema, async (body) => {
    const input = body.input;
    const text = input.kind === 'text' ? input.text : input.kind === 'link' ? `${input.url}\n${input.context ?? ''}`.trim() : '';
    const rules = runScamRules(text);
    const ai = await callGeminiStructured({
      endpoint: 'scan-scam', promptVersion: SCAM_PROMPT_VERSION, systemInstruction: SCAM_SYSTEM, task: SCAM_TASK,
      facts: { ruleHits: rules.hits.map((h) => h.labelVi), ruleScore: rules.score, ruleScamType: rules.scamType, numbersInInput: extractNumbers(text) },
      userData: text || undefined, image: input.kind === 'image' ? input.image : undefined,
      schema: scamAiSchema, fallback: scamFallback(text, rules), curated: scamCurated(text),
      temperature: 0.2, forceFallback: isForceFallback(req),
    });
    const riskScore = Math.max(rules.score, ai.data.aiRiskScore);
    const ruleVerdict = verdictFor(riskScore);
    const order = ['LIKELY_SAFE', 'SUSPICIOUS', 'SCAM'] as const;
    const verdict = order[Math.max(order.indexOf(ruleVerdict), order.indexOf(ai.data.verdict))];
    const scamType = rules.score >= 35 && rules.scamType !== 'OTHER' ? rules.scamType
      : ai.data.scamType === 'NONE' && verdict !== 'LIKELY_SAFE' ? 'OTHER' : ai.data.scamType;
    const data: ScanScamResponse = {
      verdict, riskScore, scamType,
      ruleHits: rules.hits.map((h) => h.labelVi),
      redFlags: ai.data.redFlags, nextMovesVi: ai.data.nextMovesVi, safeActionsVi: ai.data.safeActionsVi,
      safeExit: { ...ai.data.safeExit, ctaRoute: scamType === 'BNPL_CASHOUT' ? '/student/debt-exit' : null },
    };
    return { data, source: ai.source, promptVersion: SCAM_PROMPT_VERSION, guardTripped: ai.guardTripped };
  });
}
