/**
 * HỢP ĐỒNG DỮ LIỆU DÙNG CHUNG — src/types/index.ts
 * Chủ file: Vỹ (AI Core & Backend). Nguồn: Blueprint mục A4.
 * Chỉ chứa type, không có logic. Sau tag contract-v1 (20:00 30/11): chỉ THÊM, không đổi tên/xóa.
 * Mọi thay đổi = PR riêng tên contract/..., bắt buộc Vỹ duyệt.
 * DB dùng snake_case, TypeScript dùng camelCase; chuyển đổi trong src/lib/mappers.ts (Tuấn).
 */

// ===== Primitive =====
export type VND = number;            // số nguyên, đơn vị đồng
export type ISODate = string;        // 'YYYY-MM-DD' theo Asia/Ho_Chi_Minh
export type ISODateTime = string;    // ISO 8601 có offset
export type UUID = string;

export type AccountState = 'HEALTHY' | 'AIRLOCK_WARNING' | 'ROLLOVER_RISK' | 'SOFT_LOCKED' | 'DEBT_EXIT_MODE';
export type SpendCategory = 'RENT' | 'UTILITIES' | 'FOOD_ESSENTIAL' | 'TRANSPORT' | 'EDUCATION'
  | 'SHOPPING' | 'ENTERTAINMENT' | 'FOOD_DELIVERY' | 'BNPL_REPAYMENT' | 'OTHER';
export type PaymentMethod = 'WALLET' | 'BNPL';
export type TxSource = 'SEED' | 'STOREFRONT' | 'UPLOAD';
export type BillStatus = 'OPEN' | 'PAID' | 'OVERDUE' | 'ROLLED_OVER' | 'RESTRUCTURED';
export type AlertType = 'CHRONIC_ROLLOVER' | 'SALE_VELOCITY_SPIKE' | 'SCAM_EXPOSURE';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'OPEN' | 'DRAFTED' | 'RESOLVED' | 'DISMISSED';
export type InterventionStatus = 'DRAFT' | 'DEPLOYED' | 'CANCELLED';
export type AiSource = 'gemini' | 'cache' | 'fallback';
export type AccountEventType = 'CHECKOUT_ATTEMPT' | 'FRICTION_RESOLVED' | 'CHECKOUT_COMMITTED'
  | 'BILL_CYCLE_CLOSED' | 'INTERVENTION_DEPLOYED' | 'DEBT_EXIT_ACCEPTED' | 'PLAN_PAYMENT_MISSED' | 'DEMO_RESET';

// ===== DB models =====
export interface DemoSession {
  id: UUID; createdAt: ISODateTime; lastSeenAt: ISODateTime; seededAt: ISODateTime;
  demoClock: ISODateTime; saleStart: ISODateTime;
}
export interface StudentProfile {
  id: UUID; sessionId: UUID; seedKey: string; isPrimary: boolean;
  fullName: string; schoolLabel: string; avatarUrl: string | null;
  monthlyAllowance: VND; allowanceDay: number; mealPrice: VND; bnplDueDay: number;
  creditLimit: VND; baseCreditLimit: VND; outstandingBalance: VND;
  accountState: AccountState; saleBudgetCap: VND; saleSpent: VND;
  airlockArmedAt: ISODateTime | null; lockedCategories: SpendCategory[]; cooldownUntil: ISODateTime | null;
  chronicScore: number; consecutiveRolloverMonths: number; updatedAt: ISODateTime;
}
export interface Transaction {
  id: UUID; sessionId: UUID; studentId: UUID; occurredAt: ISODateTime; merchant: string;
  category: SpendCategory; amount: VND; paymentMethod: PaymentMethod; isSale: boolean;
  source: TxSource; note: string | null;
}
export interface BnplBill {
  id: UUID; sessionId: UUID; studentId: UUID; cycleMonth: ISODate; dueDate: ISODate;
  amountDue: VND; amountPaid: VND; paidAt: ISODateTime | null; respend72h: VND; status: BillStatus;
}
export interface RiskMetrics {
  respend72hRatio: number; consecutiveRolloverMonths: number; dti: number; utilization: number;
  velocityPerHour: number; velocityBaseline: number; chronicScore: number; chronicFlag: boolean;
  projectedDeficitT1: VND;
}
export interface RiskAlert {
  id: UUID; sessionId: UUID; studentId: UUID; alertType: AlertType; severity: Severity;
  chronicScore: number; metrics: RiskMetrics; status: AlertStatus; createdAt: ISODateTime; updatedAt: ISODateTime;
}
export interface InterventionPackage {
  airlock: { alpha: number; newSaleBudgetCap: VND } | null;
  categorySoftLock: { categories: SpendCategory[]; durationDays: number } | null;
  limitStep: { fromLimit: VND; toLimit: VND; stepPct: number } | null;
  installmentSplit: { principal: VND; months: 2 | 3 | 6; monthlyAmount: VND; feeWaived: true } | null;
  cooldownHours: number;
}
export interface Intervention {
  id: UUID; sessionId: UUID; alertId: UUID; studentId: UUID; idempotencyKey: UUID;
  status: InterventionStatus; package: InterventionPackage; aiNarrative: string; studentMessage: string;
  aiSource: AiSource; approvedBy: string | null; deployedAt: ISODateTime | null;
  createdAt: ISODateTime; updatedAt: ISODateTime;
}
export interface AccountEvent {
  id: number; sessionId: UUID; studentId: UUID; fromState: AccountState; toState: AccountState;
  event: AccountEventType; reason: string; createdAt: ISODateTime;
}

// ===== Storefront & cart =====
export interface FlashSaleItem {
  sku: string; nameVi: string; imageUrl: string; price: VND; originalPrice: VND;
  stockLeft: number; fomoBadgesVi: string[]; category: SpendCategory;
}
export interface CartItem { sku: string; nameVi: string; price: VND; originalPrice: VND; qty: number }
export interface Order { items: CartItem[]; total: VND; paymentMethod: 'BNPL'; installmentMonths: 1 | 3 | 6 }

// ===== Math engine output =====
export interface FinancialSnapshot {
  monthlyAllowance: VND; recurringFixedCosts: VND; disposableAllowance: VND;
  variableEssentials: VND; habitualBnpl: VND; alpha: number;
  saleBudgetCap: VND; saleSpent: VND; saleBudgetRemaining: VND;
}
export type MonthLabel = 'T' | 'T+1' | 'T+2';
export interface DominoMonth {
  label: MonthLabel; monthStart: ISODate; opening: VND; inflow: VND; fixedCosts: VND;
  variableEssentials: VND; bnplDue: VND; rolloverFee: VND; closing: VND; deficit: VND;
  zeroBalanceDay: number | null;
}
export interface DominoScenario { months: [DominoMonth, DominoMonth, DominoMonth]; totalRolloverCost: VND }
export interface DominoResult {
  withPurchase: DominoScenario; withoutPurchase: DominoScenario;
  firstZeroBalance: { label: MonthLabel; date: ISODate } | null;
}
export interface MealEquivalent { amount: VND; mealPrice: VND; meals: number; days: number }
export interface MicroCut { category: SpendCategory; currentDaily: VND; targetDaily: VND; savingPerDay: VND }
export interface SafeToSpendPlan { dailySafeToSpend: VND; daysRemaining: number; requiredCutPerDay: VND; microCuts: MicroCut[] }

// ===== UI state =====
export type ViewMode = 'student' | 'workspace' | 'split';
export type ConnectionStatus = 'connecting' | 'live' | 'polling' | 'offline';
export interface FrictionModalState {
  phase: 'closed' | 'countdown' | 'decide' | 'submitting';
  secondsLeft: number; fastForward: boolean; revealedQuestions: number;
  answers: Record<string, string>; decision: 'CANCEL' | 'REDUCE' | 'PROCEED' | null;
}
export type AsyncState<T> =
  | { status: 'idle' } | { status: 'loading'; startedAt: number }
  | { status: 'success'; data: T; meta: ApiMeta } | { status: 'error'; error: ApiError };
export interface DemoState {
  sessionId: UUID | null; session: DemoSession | null; viewMode: ViewMode; connection: ConnectionStatus;
  judgeMode: boolean; profiles: StudentProfile[]; transactions: Transaction[]; bills: BnplBill[];
  alerts: RiskAlert[]; interventions: Intervention[]; toasts: ToastMessage[];
}
export interface ToastMessage { id: string; kind: 'intervention' | 'info' | 'error'; titleVi: string; bodyVi: string }

// ===== API envelope =====
export interface ApiMeta { source: AiSource; latencyMs: number; promptVersion: string; requestId: string; guardTripped: boolean }
export interface ApiError {
  code: 'VALIDATION' | 'IMAGE_INVALID' | 'NOT_FOUND' | 'CONFLICT' | 'RATE_LIMITED' | 'INTERNAL';
  messageVi: string; details?: unknown;
}
export type ApiResponse<T> = { ok: true; data: T; meta: ApiMeta } | { ok: false; error: ApiError };
export interface ImagePayload { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string }

// ===== POST /api/analyze-sale =====
export interface AnalyzeSaleRequest {
  sessionId: UUID; studentId: UUID; mode: 'CHECKOUT' | 'UPLOAD';
  order?: Order;                 // bắt buộc khi mode = CHECKOUT
  image?: ImagePayload;          // bắt buộc khi mode = UPLOAD
  confirmedTotal?: VND;          // sinh viên xác nhận/sửa tổng sau OCR
}
export interface FomoTactic { tactic: 'COUNTDOWN' | 'SCARCITY' | 'FAKE_ANCHOR_PRICE' | 'SOCIAL_PROOF' | 'KOL_PRESSURE' | 'BNPL_FRAMING' | 'OTHER'; evidenceVi: string; explanationVi: string }
export interface CoolingQuestion { id: 'q1' | 'q2' | 'q3'; questionVi: string; optionsVi: string[] }
export interface AnalyzeSaleResponse {
  analysisId: UUID;
  extraction: {
    imageKind: 'cart' | 'livestream' | 'banner' | 'unknown';
    items: CartItem[];
    totalDetected: VND | null;
    /**
     * Con số tổng lấy từ đâu — UI phải nói thật với người dùng:
     * 'screen' = đọc được dòng tổng trên ảnh, 'items' = chỉ cộng các món đọc được (có thể thiếu món),
     * 'none' = không có gì để cộng.
     */
    totalSource: 'screen' | 'items' | 'none';
    confidence: number;
  } | null;
  orderTotal: VND; snapshot: FinancialSnapshot; overBudget: boolean; overBy: VND;
  meal: MealEquivalent; domino: DominoResult; projectedState: AccountState;
  reframesVi: string[];          // từ template tất định
  ai: { headlineVi: string; fomoTactics: FomoTactic[]; coolingQuestions: [CoolingQuestion, CoolingQuestion, CoolingQuestion]; gentleSuggestionVi: string };
  friction: { required: boolean; seconds: 30 };
}

// ===== POST /api/checkout/commit (bổ sung, cần cho luồng demo) =====
export interface CheckoutCommitRequest { sessionId: UUID; studentId: UUID; analysisId: UUID; order: Order; decision: 'CANCEL' | 'REDUCE' | 'PROCEED'; answers: Record<string, string> }
export interface CheckoutCommitResponse { transaction: Transaction | null; profile: StudentProfile; newAlert: RiskAlert | null; savedAmount: VND }

// ===== POST /api/scan-scam =====
export type ScamInput = { kind: 'image'; image: ImagePayload } | { kind: 'text'; text: string } | { kind: 'link'; url: string; context?: string };
export interface ScanScamRequest { sessionId: UUID; studentId: UUID; input: ScamInput }
export interface ScamRedFlag { quoteVi: string; tacticVi: string; severity: Severity }
export interface ScanScamResponse {
  verdict: 'SCAM' | 'SUSPICIOUS' | 'LIKELY_SAFE'; riskScore: number;
  scamType: 'FAKE_SHIPPER' | 'ZERO_DONG_VOUCHER' | 'BNPL_CASHOUT' | 'PHISHING_LINK' | 'OTHER' | 'NONE';
  ruleHits: string[]; redFlags: ScamRedFlag[]; nextMovesVi: string[]; safeActionsVi: string[];
  safeExit: { titleVi: string; stepsVi: string[]; ctaRoute: '/student/debt-exit' | null };
}

// ===== POST /api/debt-exit =====
export interface DebtExitRequest { sessionId: UUID; studentId: UUID; accept: boolean }
export interface DebtExitResponse {
  plan: SafeToSpendPlan & { lockedCategories: SpendCategory[]; nextLimit: { fromLimit: VND; toLimit: VND; stepPct: number };
    installmentOptions: { months: 2 | 3 | 6; monthlyAmount: VND }[]; exitDateEstimate: ISODate };
  ai: { coachingMessageVi: string; microCutTipsVi: { category: SpendCategory; tipVi: string }[] };
  profile: StudentProfile;       // đã cập nhật nếu accept = true
}

// ===== POST /api/risk-agent =====
export interface RiskAgentRequest { sessionId: UUID; alertId: UUID }
export interface RiskAgentResponse {
  intervention: Intervention;    // status = 'DRAFT', đã lưu DB
  candidates: InterventionPackage[]; // các gói hợp lệ engine đưa ra
  ai: { narrativeVi: string; rationaleVi: string[]; studentMessageVi: string; chosenIndex: number; confidence: number };
}

// ===== POST /api/interventions/approve =====
export interface ApproveInterventionRequest { sessionId: UUID; interventionId: UUID; idempotencyKey: UUID; analystName: string; packageOverride?: Partial<InterventionPackage> }
export interface ApproveInterventionResponse { intervention: Intervention; profile: StudentProfile; alreadyDeployed: boolean }

// ===== POST /api/demo/reset =====
export interface DemoResetRequest { sessionId?: UUID }
export interface DemoResetResponse { sessionId: UUID; seededAt: ISODateTime; counts: { profiles: number; transactions: number; bills: number; alerts: number } }
// ===== Bổ sung cho seed / mock (ngoài A4, Vỹ rà lại trước contract-v1) =====
export interface VelocityPoint { minute: string; bnplOrders: number; gmv: VND } // minute: 'HH:mm' theo giờ VN
export interface ScamSample {
  id: 'fake-shipper' | 'bnpl-cashout'; labelVi: string; text: string; imageUrl: string;
  expectedScamType: ScanScamResponse['scamType'];
}
export interface SeedBundle {
  session: DemoSession; profiles: StudentProfile[]; transactions: Transaction[]; bills: BnplBill[];
  alerts: RiskAlert[]; flashSaleItems: FlashSaleItem[]; scamSamples: ScamSample[]; velocitySeries: VelocityPoint[];
}

// ===== POST /api/profile (hồ sơ tự khai của người dùng thật, seedKey 'self') =====
/** Số liệu người dùng tự khai. Tên 1–60 ký tự, trường ≤ 80 ký tự, ngày 1–28, tiền là số nguyên ≥ 0; trợ cấp và giá bữa > 0; dư nợ ≤ hạn mức. */
export interface ProfileInput {
  fullName: string;              // tên hiển thị (biệt danh cũng được), 1–60 ký tự
  schoolLabel: string;           // trường / tình trạng sinh viên, ≤ 80 ký tự
  monthlyAllowance: VND;         // tiền nhận mỗi tháng, > 0
  allowanceDay: number;          // ngày nhận trợ cấp trong tháng, 1–28
  rentPerMonth: VND;             // tiền trọ / tháng, ≥ 0
  utilitiesPerMonth: VND;        // điện nước mạng / tháng, ≥ 0
  foodPerMonth: VND;             // ăn uống thiết yếu / tháng, ≥ 0
  mealPrice: VND;                // giá 1 bữa mặc định, > 0
  creditLimit: VND;              // hạn mức Ví trả sau, ≥ 0
  outstandingBalance: VND;       // dư nợ hiện tại, ≥ 0 và ≤ hạn mức
  bnplDueDay: number;            // ngày đến hạn trả sau trong tháng, 1–28
}
/** Lưu hồ sơ; consent phải là true (bắt buộc đồng ý xử lý dữ liệu). */
export interface SaveProfileRequest { sessionId: UUID; input: ProfileInput; consent: true }
export interface SaveProfileResponse { profile: StudentProfile; snapshot: FinancialSnapshot }
/** Xóa hồ sơ tự khai của phiên hiện tại. */
export interface DeleteProfileRequest { sessionId: UUID }
export interface DeleteProfileResponse { deleted: boolean }
