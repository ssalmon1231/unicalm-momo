/**
 * ZOD SCHEMA cho request API và output AI. Chủ file: Người 2.
 * Request schema `satisfies z.ZodType<T>` với type trong src/types/index.ts.
 */
import { z } from 'zod';
import type {
  AnalyzeSaleRequest, ApproveInterventionRequest, CheckoutCommitRequest, DebtExitRequest, DeleteProfileRequest,
  ProfileInput, RiskAgentRequest, SaveProfileRequest, ScanScamRequest, SpendCategory,
} from '@/types';

const money = z.number().int().min(0).max(50_000_000);
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'UUID không hợp lệ');
const category = z.enum(['RENT', 'UTILITIES', 'FOOD_ESSENTIAL', 'TRANSPORT', 'EDUCATION', 'SHOPPING', 'ENTERTAINMENT',
  'FOOD_DELIVERY', 'BNPL_REPAYMENT', 'OTHER']) satisfies z.ZodType<SpendCategory>;

export const imagePayloadSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  base64: z.string().min(1).max(2_000_000),
});

export const cartItemSchema = z.object({
  sku: z.string().min(1).max(64), nameVi: z.string().min(1).max(200), price: money, originalPrice: money,
  qty: z.number().int().min(1).max(20),
});
export const orderSchema = z.object({
  items: z.array(cartItemSchema).max(20), total: money, paymentMethod: z.literal('BNPL'),
  installmentMonths: z.union([z.literal(1), z.literal(3), z.literal(6)]),
});

const saleBase = { sessionId: uuid, studentId: uuid, confirmedTotal: money.optional() };
export const analyzeSaleRequestSchema = z.discriminatedUnion('mode', [
  z.object({ ...saleBase, mode: z.literal('CHECKOUT'), order: orderSchema, image: imagePayloadSchema.optional() }),
  z.object({ ...saleBase, mode: z.literal('UPLOAD'), image: imagePayloadSchema, order: orderSchema.optional() }),
]) satisfies z.ZodType<AnalyzeSaleRequest>;

export const checkoutCommitRequestSchema = z.object({
  sessionId: uuid, studentId: uuid, analysisId: uuid, order: orderSchema,
  decision: z.enum(['CANCEL', 'REDUCE', 'PROCEED']), answers: z.record(z.string(), z.string().max(500)),
}) satisfies z.ZodType<CheckoutCommitRequest>;

export const scanScamRequestSchema = z.object({
  sessionId: uuid, studentId: uuid,
  input: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('image'), image: imagePayloadSchema }),
    z.object({ kind: z.literal('text'), text: z.string().min(1).max(4_000) }),
    z.object({ kind: z.literal('link'), url: z.string().max(2_000).regex(/^https?:\/\//i, 'Link phải bắt đầu bằng http(s)://'), context: z.string().max(4_000).optional() }),
  ]),
}) satisfies z.ZodType<ScanScamRequest>;

export const debtExitRequestSchema = z.object({ sessionId: uuid, studentId: uuid, accept: z.boolean() }) satisfies z.ZodType<DebtExitRequest>;
export const riskAgentRequestSchema = z.object({ sessionId: uuid, alertId: uuid }) satisfies z.ZodType<RiskAgentRequest>;

// ===================== Hồ sơ tự khai (POST /api/profile) =====================
const profileMoney = z.number({ error: 'Số tiền phải là số.' }).int('Số tiền phải là số nguyên đồng.')
  .min(0, 'Số tiền không âm được đâu bạn.').max(200_000_000, 'Trên 200.000.000đ thì mình chưa tính được, bạn xem lại nhé.');
const positiveMoney = profileMoney.refine((v) => v > 0, 'Ô này cần một con số lớn hơn 0 nhé.');
const dayOfMonth = () => z.number({ error: 'Chọn ngày giúp mình nhé.' }).int('Chọn ngày giúp mình nhé.')
  .min(1, 'Chọn ngày từ 1 đến 28 giúp mình nhé.').max(28, 'Chọn ngày từ 1 đến 28 giúp mình nhé.');

export const profileInputSchema = z.object({
  fullName: z.string({ error: 'Bạn điền tên giúp mình nhé, biệt danh cũng được.' }).trim()
    .min(1, 'Bạn điền tên giúp mình nhé, biệt danh cũng được.').max(60, 'Tên hơi dài, bạn rút còn 60 ký tự nhé.'),
  schoolLabel: z.string({ error: 'Bạn điền trường và chỗ ở giúp mình nhé.' }).trim()
    .max(80, 'Phần này hơi dài, bạn rút còn 80 ký tự nhé.'),
  monthlyAllowance: positiveMoney,
  allowanceDay: dayOfMonth(),
  rentPerMonth: profileMoney,
  utilitiesPerMonth: profileMoney,
  foodPerMonth: profileMoney,
  mealPrice: positiveMoney,
  creditLimit: profileMoney,
  outstandingBalance: profileMoney,
  bnplDueDay: dayOfMonth(),
}).refine((v) => v.outstandingBalance <= v.creditLimit, {
  message: 'Bạn đang nợ nhiều hơn hạn mức. Xem lại hai số này nhé.',
  path: ['outstandingBalance'],
}) satisfies z.ZodType<ProfileInput>;

export const saveProfileRequestSchema = z.object({
  sessionId: uuid,
  input: profileInputSchema,
  consent: z.literal(true, { error: 'Bạn cần đồng ý để UniCalm lưu và xử lý số liệu này.' }),
}) satisfies z.ZodType<SaveProfileRequest>;

export const deleteProfileRequestSchema = z.object({ sessionId: uuid }) satisfies z.ZodType<DeleteProfileRequest>;

const packagePartial = z.object({
  airlock: z.object({ alpha: z.number().min(0).max(1), newSaleBudgetCap: money }).nullable(),
  categorySoftLock: z.object({ categories: z.array(category).max(10), durationDays: z.number().int().min(1).max(30) }).nullable(),
  limitStep: z.object({ fromLimit: money, toLimit: money, stepPct: z.number().min(0).max(1) }).nullable(),
  installmentSplit: z.object({
    principal: money, months: z.union([z.literal(2), z.literal(3), z.literal(6)]), monthlyAmount: money, feeWaived: z.literal(true),
  }).nullable(),
  cooldownHours: z.number().int().min(0).max(168),
}).partial();
export const approveRequestSchema = z.object({
  sessionId: uuid, interventionId: uuid, idempotencyKey: uuid, analystName: z.string().min(1).max(80),
  packageOverride: packagePartial.optional(),
}) satisfies z.ZodType<ApproveInterventionRequest>;

// ===================== Output AI (Gemini structured output) =====================
const shortText = (max: number) => z.string().min(1).max(max);

export const saleAiSchema = z.object({
  extraction: z.object({
    imageKind: z.enum(['cart', 'livestream', 'banner', 'unknown']),
    items: z.array(z.object({ nameVi: shortText(200), price: money, originalPrice: money, qty: z.number().int().min(1).max(20) })).max(10),
    totalDetected: money.nullable(),
    confidence: z.number().min(0).max(1),
  }).nullable().optional(),
  headlineVi: shortText(120),
  fomoTactics: z.array(z.object({
    tactic: z.enum(['COUNTDOWN', 'SCARCITY', 'FAKE_ANCHOR_PRICE', 'SOCIAL_PROOF', 'KOL_PRESSURE', 'BNPL_FRAMING', 'OTHER']),
    evidenceVi: shortText(160), explanationVi: shortText(200),
  })).min(1).max(4),
  coolingQuestions: z.array(z.object({ questionVi: shortText(140), optionsVi: z.array(shortText(60)).min(2).max(3) })).length(3),
  gentleSuggestionVi: shortText(200),
});
export type SaleAi = z.infer<typeof saleAiSchema>;

/** Chỉ đọc ảnh giỏ hàng: trả extraction, không kèm lời khuyên. */
export const cartOcrSchema = z.object({
  extraction: z.object({
    imageKind: z.enum(['cart', 'livestream', 'banner', 'unknown']),
    items: z.array(z.object({
      nameVi: shortText(80), price: money, originalPrice: money, qty: z.number().int().min(1).max(20),
    })).max(10),
    totalDetected: money.nullable(),
    confidence: z.number().min(0).max(1),
  }).nullable(),
});
export type CartOcr = z.infer<typeof cartOcrSchema>;

export const scamAiSchema = z.object({
  verdict: z.enum(['SCAM', 'SUSPICIOUS', 'LIKELY_SAFE']),
  aiRiskScore: z.number().int().min(0).max(100),
  scamType: z.enum(['FAKE_SHIPPER', 'ZERO_DONG_VOUCHER', 'BNPL_CASHOUT', 'PHISHING_LINK', 'OTHER', 'NONE']),
  redFlags: z.array(z.object({ quoteVi: shortText(200), tacticVi: shortText(160), severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']) })).min(1).max(5),
  nextMovesVi: z.array(shortText(160)).min(2).max(4),
  safeActionsVi: z.array(shortText(160)).min(2).max(4),
  safeExit: z.object({ titleVi: shortText(120), stepsVi: z.array(shortText(160)).min(1).max(4) }),
});
export type ScamAi = z.infer<typeof scamAiSchema>;

export const debtExitAiSchema = z.object({
  coachingMessageVi: shortText(300),
  microCutTipsVi: z.array(z.object({ category, tipVi: shortText(200) })).max(4),
});
export type DebtExitAi = z.infer<typeof debtExitAiSchema>;

export const riskAgentAiSchema = z.object({
  chosenIndex: z.number().int().min(0).max(2),
  narrativeVi: shortText(500),
  rationaleVi: z.array(shortText(200)).min(2).max(4),
  studentMessageVi: shortText(280),
  confidence: z.number().min(0).max(1),
});
export type RiskAgentAi = z.infer<typeof riskAgentAiSchema>;

/** Lỗi Zod → messageVi ngắn gọn. */
export function zodMessageVi(err: z.ZodError): string {
  const first = err.issues[0];
  return first ? `Dữ liệu gửi lên chưa hợp lệ (${first.path.join('.') || 'body'}): ${first.message}` : 'Dữ liệu gửi lên chưa hợp lệ.';
}
