// POST /api/analyze-sale — Người 2. Engine tính số, Gemini chỉ viết lời + giải mã FOMO.
import type { AnalyzeSaleResponse, CartItem } from '@/types';
import { analyzeSaleRequestSchema, saleAiSchema } from '@/lib/schemas';
import { buildFinance, dominoForOrder, orderTotal, toMealEquivalent } from '@/lib/dominoEngine';
import { transition } from '@/lib/stateMachine';
import { buildReframes } from '@/lib/reframeTemplates';
import { callGeminiStructured, isForceFallback } from '@/lib/gemini';
import { SALE_PROMPT_VERSION, SALE_SYSTEM, SALE_TASK } from '@/lib/prompts/analyzeSale';
import { badgesFor, saleCurated, saleFallback, type SaleFacts } from '@/lib/fallbacks/sale';
import { demoNow, handle } from '../_lib/http';
import { getStudentBundle } from '../_lib/store';
import { rememberAnalysis } from '../_lib/analyses';
import { riskMetrics, saleBnplThisMonth } from '../_lib/finance';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function POST(req: Request) {
  return handle(req, analyzeSaleRequestSchema, async (body) => {
    const now = demoNow();
    const { profile, transactions, bills } = await getStudentBundle(body.sessionId, body.studentId);
    const fin = buildFinance(profile, transactions, bills, now);
    const force = isForceFallback(req);

    let items: CartItem[] = body.order?.items ?? [];
    const installmentMonths = body.order?.installmentMonths ?? 1;
    let extraction: AnalyzeSaleResponse['extraction'] = null;

    // UPLOAD chưa có tổng xác nhận: gọi AI trước để đọc ảnh, sau đó engine tính lại mọi số.
    if (body.mode === 'UPLOAD' && body.image && body.confirmedTotal === undefined) {
      const ocr = await callGeminiStructured({
        endpoint: 'analyze-sale', promptVersion: SALE_PROMPT_VERSION, systemInstruction: SALE_SYSTEM,
        task: SALE_TASK, facts: { snapshot: fin.snapshot }, image: body.image, schema: saleAiSchema,
        fallback: saleFallback(emptyFacts(fin.snapshot.saleBudgetCap)), forceFallback: force,
      });
      const ex = ocr.data.extraction;
      if (ex) {
        items = ex.items.map((it, i) => ({ sku: `UPLOAD-${i + 1}`, nameVi: it.nameVi, price: it.price, originalPrice: it.originalPrice, qty: it.qty }));
        extraction = { imageKind: ex.imageKind, items, totalDetected: ex.totalDetected, confidence: ex.confidence };
      }
    }

    let total = body.confirmedTotal ?? (items.length ? orderTotal(items) : (extraction?.totalDetected ?? 0));
    if (body.mode === 'CHECKOUT' && body.confirmedTotal === undefined) total = orderTotal(items);
    if (items.length === 0 && total > 0) items = [{ sku: 'UPLOAD-TOTAL', nameVi: 'Giỏ hàng tải lên', price: total, originalPrice: total, qty: 1 }];

    const cap = fin.snapshot.saleBudgetCap;
    const overBy = Math.max(0, profile.saleSpent + total - cap);
    const pending = saleBnplThisMonth(transactions, now);
    const domino = dominoForOrder(profile, fin, now, { total: pending + total, installmentMonths });
    if (pending > 0) {
      // Kịch bản "không mua" vẫn gồm các đơn sale đã chốt trước đó.
      domino.withoutPurchase = dominoForOrder(profile, fin, now, { total: pending, installmentMonths: 1 }).withPurchase;
    }
    const meal = toMealEquivalent(total, profile.mealPrice);
    const metrics = riskMetrics(profile, transactions, bills, now, total);
    const attempt = transition(profile.accountState, 'CHECKOUT_ATTEMPT', { saleSpent: profile.saleSpent, orderTotal: total, cap, dti: metrics.dti });
    const committed = transition(attempt.next, 'CHECKOUT_COMMITTED', { closingT1: domino.withPurchase.months[1].closing, chronicScore: metrics.chronicScore });

    const facts: SaleFacts = {
      orderTotal: total, saleBudgetCap: cap, saleSpent: profile.saleSpent, overBudget: overBy > 0, overBy,
      meals: meal.meals, mealDays: meal.days, dueT1: domino.withPurchase.months[1].bnplDue, closingT1: domino.withPurchase.months[1].closing,
      firstZeroDate: domino.firstZeroBalance?.date ?? null,
      items: items.map((it, i) => ({ nameVi: it.nameVi, price: it.price, originalPrice: it.originalPrice, qty: it.qty, badgesVi: badgesFor(items)[i] })),
    };
    const ai = await callGeminiStructured({
      endpoint: 'analyze-sale', promptVersion: SALE_PROMPT_VERSION, systemInstruction: SALE_SYSTEM, task: SALE_TASK,
      facts, userData: { items: facts.items }, schema: saleAiSchema,
      fallback: saleFallback(facts), curated: overBy === 600_000 ? saleCurated(items, installmentMonths) : null,
      forceFallback: force,
    });

    const [q1, q2, q3] = ai.data.coolingQuestions;
    const analysisId = crypto.randomUUID();
    rememberAnalysis(analysisId, total);
    const data: AnalyzeSaleResponse = {
      analysisId, extraction, orderTotal: total, snapshot: fin.snapshot, overBudget: overBy > 0, overBy, meal, domino,
      projectedState: committed.next, reframesVi: buildReframes(meal, domino),
      ai: {
        headlineVi: ai.data.headlineVi, fomoTactics: ai.data.fomoTactics,
        coolingQuestions: [{ id: 'q1', ...q1 }, { id: 'q2', ...q2 }, { id: 'q3', ...q3 }],
        gentleSuggestionVi: ai.data.gentleSuggestionVi,
      },
      friction: { required: overBy > 0, seconds: 30 },
    };
    return { data, source: ai.source, promptVersion: SALE_PROMPT_VERSION, guardTripped: ai.guardTripped };
  });
}

function emptyFacts(cap: number): SaleFacts {
  return { orderTotal: 0, saleBudgetCap: cap, saleSpent: 0, overBudget: false, overBy: 0, meals: 0, mealDays: 0, dueT1: 0, closingT1: 0, firstZeroDate: null, items: [] };
}
