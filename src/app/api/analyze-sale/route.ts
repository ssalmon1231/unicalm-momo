// POST /api/analyze-sale — Người 2. Engine tính số, Gemini chỉ viết lời + giải mã FOMO.
import type { AiSource, AnalyzeSaleResponse, CartItem } from '@/types';
import { analyzeSaleRequestSchema, cartOcrSchema, saleAiSchema, type SaleAi } from '@/lib/schemas';
import { buildFinance, dominoForOrder, orderTotal, toMealEquivalent } from '@/lib/dominoEngine';
import { transition } from '@/lib/stateMachine';
import { buildReframes } from '@/lib/reframeTemplates';
import { callGeminiStructured, isForceFallback } from '@/lib/gemini';
import { SALE_PROMPT_VERSION, SALE_SYSTEM, SALE_TASK } from '@/lib/prompts/analyzeSale';
import { CART_OCR_PROMPT_VERSION, CART_OCR_SYSTEM, CART_OCR_TASK } from '@/lib/prompts/cartOcr';
import { badgesFor, saleCurated, saleFallback, type SaleFacts } from '@/lib/fallbacks/sale';
import { ApiFailure, handle, isRealUser, nowFor } from '../_lib/http';
import { getStudentBundle } from '../_lib/store';
import { rememberAnalysis } from '../_lib/analyses';
import { riskMetrics, saleBnplThisMonth } from '../_lib/finance';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  return handle(req, analyzeSaleRequestSchema, async (body) => {
    const { profile, transactions, bills } = await getStudentBundle(body.sessionId, body.studentId);
    const now = nowFor(profile);
    const fin = buildFinance(profile, transactions, bills, now);
    const force = isForceFallback(req);

    let items: CartItem[] = body.order?.items ?? [];
    const installmentMonths = body.order?.installmentMonths ?? 1;
    let extraction: AnalyzeSaleResponse['extraction'] = null;
    // Đọc ảnh một lần rồi engine tính; source của lần đọc được dùng cho cả response.
    const isUploadOcr = body.mode === 'UPLOAD' && body.image !== undefined && body.confirmedTotal === undefined;
    let ocrSource: AiSource | null = null;
    let ocrGuard = false;

    if (isUploadOcr && body.image) {
      const b64 = body.image.base64;
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || b64.length < 100) {
        throw new ApiFailure('IMAGE_INVALID', 'Ảnh không đọc được. Bạn chọn ảnh JPG/PNG khác nhé.');
      }
      const ocr = await callGeminiStructured({
        endpoint: 'analyze-sale', promptVersion: CART_OCR_PROMPT_VERSION, systemInstruction: CART_OCR_SYSTEM,
        task: CART_OCR_TASK, facts: {}, image: body.image, schema: cartOcrSchema,
        fallback: { extraction: null }, temperature: 0.1, maxOutputTokens: 1200, forceFallback: force,
        // Tên món có số (400ml, size 40…) là dữ liệu thật, không phải số AI bịa → bỏ numberGuard.
        skipNumberGuard: true,
      });
      ocrSource = ocr.source;
      ocrGuard = ocr.guardTripped;
      const ex = ocr.data.extraction;
      if (ex) {
        const readItems: CartItem[] = ex.items.map((it, i) => ({
          sku: `UPLOAD-${i + 1}`, nameVi: it.nameVi, price: it.price, originalPrice: it.originalPrice, qty: it.qty,
        }));
        const detected = ex.totalDetected && ex.totalDetected > 0 ? ex.totalDetected : null;
        const totalSource = detected ? 'screen' : readItems.length > 0 ? 'items' : 'none';
        extraction = { imageKind: ex.imageKind, items: readItems, totalDetected: detected, totalSource, confidence: ex.confidence };
        // Chỉ tin món khi chắc chắn là giỏ hàng; ảnh khác / độ tin cậy thấp → tổng 0 để UI nhập tay.
        if (ex.imageKind === 'cart' && ex.confidence >= 0.5) items = readItems;
      }
    }

    let total = body.confirmedTotal ?? (items.length ? orderTotal(items) : 0);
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
    const occasionVi = isRealUser(profile) ? 'lần mua sắm này' : 'Flash Sale 12.12';
    let aiData: SaleAi;
    let aiSource: AiSource;
    let aiGuard = false;
    if (isUploadOcr) {
      // Bước đọc ảnh đã là lần gọi AI duy nhất của request này → lời khuyên lấy từ fallback tất định.
      aiData = saleFallback(facts);
      aiSource = ocrSource ?? 'fallback';
      aiGuard = ocrGuard;
    } else {
      const ai = await callGeminiStructured({
        endpoint: 'analyze-sale', promptVersion: SALE_PROMPT_VERSION, systemInstruction: SALE_SYSTEM, task: SALE_TASK,
        facts: { ...facts, occasionVi }, userData: { items: facts.items }, schema: saleAiSchema,
        fallback: saleFallback(facts), curated: !isRealUser(profile) && overBy === 600_000 ? saleCurated(items, installmentMonths) : null,
        forceFallback: force,
      });
      aiData = ai.data;
      aiSource = ai.source;
      aiGuard = ai.guardTripped;
    }

    const [q1, q2, q3] = aiData.coolingQuestions;
    const analysisId = crypto.randomUUID();
    rememberAnalysis(analysisId, total);
    const data: AnalyzeSaleResponse = {
      analysisId, extraction, orderTotal: total, snapshot: fin.snapshot, overBudget: overBy > 0, overBy, meal, domino,
      projectedState: committed.next, reframesVi: buildReframes(meal, domino),
      ai: {
        headlineVi: aiData.headlineVi, fomoTactics: aiData.fomoTactics,
        coolingQuestions: [{ id: 'q1', ...q1 }, { id: 'q2', ...q2 }, { id: 'q3', ...q3 }],
        gentleSuggestionVi: aiData.gentleSuggestionVi,
      },
      friction: { required: overBy > 0, seconds: 30 },
    };
    return {
      data, source: aiSource, promptVersion: isUploadOcr ? CART_OCR_PROMPT_VERSION : SALE_PROMPT_VERSION, guardTripped: aiGuard,
    };
  });
}
