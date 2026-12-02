// POST /api/debt-exit — Người 2. Kế hoạch tất định (engine), lời khuyên AI.
import type { DebtExitResponse, SpendCategory } from '@/types';
import { debtExitAiSchema, debtExitRequestSchema } from '@/lib/schemas';
import {
  ENGINE_CONFIG, addMonths, buildFinance, computeSafeToSpend, computeSteppedLimit, dailyBalances, dominoForOrder,
  splitInstallments, vnDate,
} from '@/lib/dominoEngine';
import { transition } from '@/lib/stateMachine';
import { callGeminiStructured, isForceFallback } from '@/lib/gemini';
import { DEBT_PROMPT_VERSION, DEBT_SYSTEM, DEBT_TASK } from '@/lib/prompts/debtExit';
import { debtExitFallback } from '@/lib/fallbacks/debtExit';
import { mockDebtExit } from '@/lib/mockData';
import { handle, isRealUser, nowFor } from '../_lib/http';
import { acceptDebtExit, getStudentBundle } from '../_lib/store';
import { saleBnplThisMonth } from '../_lib/finance';

export const runtime = 'nodejs';
export const maxDuration = 30;

const LOCKED: SpendCategory[] = ['SHOPPING', 'ENTERTAINMENT'];

export async function POST(req: Request) {
  return handle(req, debtExitRequestSchema, async (body) => {
    const { profile, transactions, bills } = await getStudentBundle(body.sessionId, body.studentId);
    const now = nowFor(profile);
    const fin = buildFinance(profile, transactions, bills, now);
    const pending = saleBnplThisMonth(transactions, now);
    const domino = dominoForOrder(profile, fin, now, { total: pending, installmentMonths: 1 });
    const deficitT1 = domino.withPurchase.months[1].deficit;

    const today = vnDate(now);
    const ym = today.slice(0, 7);
    const day = Number(today.slice(8, 10));
    const balances = dailyBalances({
      ym, opening: 0, allowance: fin.disp.allowance, allowanceDay: profile.allowanceDay, recurring: fin.disp.recurring,
      variableEssentials: fin.disp.variableEssentials, bnplDue: fin.dueThisMonth, dueDay: profile.bnplDueDay,
    });
    const remainingFixed = fin.disp.recurring.filter((r) => r.usualDay !== null && r.usualDay > day).reduce((s, r) => s + r.monthlyAmount, 0);
    const safe = computeSafeToSpend({
      now, balance: Math.max(0, balances[day - 1] ?? 0), remainingFixed,
      bnplDueBeforeMonthEnd: profile.bnplDueDay > day ? fin.dueThisMonth : 0, mealPrice: profile.mealPrice,
      projectedDeficit: deficitT1, dueDay: profile.bnplDueDay, txns: transactions,
    });
    const principal = pending > 0 ? pending : profile.outstandingBalance;
    const installmentOptions = ([2, 3] as const).map((months) => ({ months, monthlyAmount: splitInstallments(principal, months)[0] }));
    const nextLimit = computeSteppedLimit(profile.creditLimit, profile.chronicScore, profile.consecutiveRolloverMonths);
    const exitDateEstimate = `${addMonths(ym, 3)}-${String(profile.bnplDueDay).padStart(2, '0')}`;

    const facts = { requiredCutPerDay: safe.requiredCutPerDay, dailySafeToSpend: safe.dailySafeToSpend, daysRemaining: safe.daysRemaining,
      microCuts: safe.microCuts, deficitT1, installmentOptions, exitDateEstimate, lockedCategories: LOCKED };
    const isDemoPlan = !isRealUser(profile) && safe.requiredCutPerDay === mockDebtExit.plan.requiredCutPerDay;
    const ai = await callGeminiStructured({
      endpoint: 'debt-exit', promptVersion: DEBT_PROMPT_VERSION, systemInstruction: DEBT_SYSTEM, task: DEBT_TASK, facts,
      schema: debtExitAiSchema, fallback: debtExitFallback(safe.requiredCutPerDay, safe.microCuts),
      curated: isDemoPlan ? { coachingMessageVi: mockDebtExit.ai.coachingMessageVi,
        microCutTipsVi: debtExitFallback(safe.requiredCutPerDay, safe.microCuts).microCutTipsVi.map((t) => mockDebtExit.ai.microCutTipsVi.find((m) => m.category === t.category) ?? t) } : null,
      maxOutputTokens: 600, forceFallback: isForceFallback(req),
      validate: (v) => v.microCutTipsVi.every((t) => safe.microCuts.some((c) => c.category === t.category)),
    });

    let updated = profile;
    if (body.accept) {
      const t = transition(profile.accountState, 'DEBT_EXIT_ACCEPTED');
      const cooldownUntil = new Date(Date.parse(now) + ENGINE_CONFIG.cooldownHours * 3600_000).toISOString();
      updated = await acceptDebtExit(body.sessionId, profile, {
        accountState: 'DEBT_EXIT_MODE', lockedCategories: [...new Set([...profile.lockedCategories, ...LOCKED])], cooldownUntil,
      }, 'DEBT_EXIT_ACCEPTED', t.reason === 'NO_TRANSITION' ? 'DEBT_EXIT_ACCEPTED_BY_STUDENT' : t.reason, now);
    }

    const data: DebtExitResponse = {
      plan: { ...safe, lockedCategories: LOCKED, nextLimit, installmentOptions, exitDateEstimate },
      ai: ai.data, profile: updated,
    };
    return { data, source: ai.source, promptVersion: DEBT_PROMPT_VERSION, guardTripped: ai.guardTripped };
  });
}
