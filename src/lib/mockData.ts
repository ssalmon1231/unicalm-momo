/**
 * DỮ LIỆU GIẢ LẬP — mỗi endpoint một response mẫu (Blueprint mục B2).
 * Chủ file: Vỹ. Hào/Tuấn cần mock mới thì tạo file mock cục bộ cạnh component rồi báo Vỹ gộp.
 *
 * Số liệu khớp bảng kiểm chứng A1:
 *   Cap 350.000đ · giỏ 950.000đ vượt 600.000đ · cuối T +70.000đ · cuối T+1 −530.000đ (Due 1.250.000đ)
 *   cuối T+2 −206.500đ (Due 856.500đ, phí gối đầu 26.500đ) · chạm 0đ ngày 20/01/2027 · 27 bữa, 13 ngày ăn.
 * Khi dominoEngine.ts xong, test trong src/lib/__tests__ phải cho ra đúng các số này.
 */
import type {
  AnalyzeSaleResponse, ApproveInterventionResponse, CheckoutCommitResponse, DebtExitResponse,
  DemoResetResponse, DominoMonth, DominoResult, FinancialSnapshot, Intervention, InterventionPackage,
  Order, ProfileInput, RiskAgentResponse, SaveProfileResponse, ScanScamResponse, StudentProfile,
} from '@/types';
import {
  DEFAULT_CART_SKUS, SEED_SESSION_ID, STUDENT_IDS, flashSaleItems, seedAlerts, seedBundle, seedId, seedProfiles,
} from './seedData';

const NOW = '2026-12-12T00:01:00+07:00';
const linh = seedProfiles.find((p) => p.seedKey === 'linh')!;
const linhAlert = seedAlerts.find((a) => a.studentId === STUDENT_IDS.linh)!;

// ---------- Giỏ mặc định ----------
export const mockOrder: Order = {
  items: flashSaleItems
    .filter((i) => (DEFAULT_CART_SKUS as readonly string[]).includes(i.sku))
    .map(({ sku, nameVi, price, originalPrice }) => ({ sku, nameVi, price, originalPrice, qty: 1 })),
  total: 950_000,
  paymentMethod: 'BNPL',
  installmentMonths: 1,
};

// ---------- Snapshot & domino ----------
export const mockSnapshot: FinancialSnapshot = {
  monthlyAllowance: 3_500_000,
  recurringFixedCosts: 2_500_000,
  disposableAllowance: 1_000_000,
  variableEssentials: 350_000,
  habitualBnpl: 300_000,
  alpha: 0.35,
  saleBudgetCap: 350_000,
  saleSpent: 0,
  saleBudgetRemaining: 350_000,
};

function month(m: Omit<DominoMonth, 'inflow' | 'fixedCosts' | 'variableEssentials'>): DominoMonth {
  return { ...m, inflow: 3_500_000, fixedCosts: 2_500_000, variableEssentials: 350_000 };
}

export const mockDomino: DominoResult = {
  withPurchase: {
    months: [
      month({ label: 'T', monthStart: '2026-12-01', opening: 0, bnplDue: 580_000, rolloverFee: 0, closing: 70_000, deficit: 0, zeroBalanceDay: null }),
      month({ label: 'T+1', monthStart: '2027-01-01', opening: 70_000, bnplDue: 1_250_000, rolloverFee: 0, closing: -530_000, deficit: 530_000, zeroBalanceDay: 20 }),
      month({ label: 'T+2', monthStart: '2027-02-01', opening: 0, bnplDue: 856_500, rolloverFee: 26_500, closing: -206_500, deficit: 206_500, zeroBalanceDay: 21 }),
    ],
    totalRolloverCost: 26_500,
  },
  withoutPurchase: {
    months: [
      month({ label: 'T', monthStart: '2026-12-01', opening: 0, bnplDue: 580_000, rolloverFee: 0, closing: 70_000, deficit: 0, zeroBalanceDay: null }),
      month({ label: 'T+1', monthStart: '2027-01-01', opening: 70_000, bnplDue: 300_000, rolloverFee: 0, closing: 420_000, deficit: 0, zeroBalanceDay: null }),
      month({ label: 'T+2', monthStart: '2027-02-01', opening: 420_000, bnplDue: 300_000, rolloverFee: 0, closing: 770_000, deficit: 0, zeroBalanceDay: null }),
    ],
    totalRolloverCost: 0,
  },
  firstZeroBalance: { label: 'T+1', date: '2027-01-20' },
};

const meta = { promptVersion: 'mock', latencyMs: 0, guardTripped: false } as const;
export const mockMeta = (requestId: string) => ({ ...meta, source: 'cache' as const, requestId });

// ---------- POST /api/analyze-sale ----------
export const mockAnalyzeSale: AnalyzeSaleResponse = {
  analysisId: '00000000-0000-4000-8000-a00000000001',
  extraction: null,
  orderTotal: 950_000,
  snapshot: mockSnapshot,
  overBudget: true,
  overBy: 600_000,
  meal: { amount: 950_000, mealPrice: 35_000, meals: 27, days: 13 },
  domino: mockDomino,
  projectedState: 'ROLLOVER_RISK',
  reframesVi: [
    '950.000đ = 27 bữa cơm sinh viên',
    '950.000đ = 13 ngày ăn',
    'Chạm mốc 0đ từ ngày 20/01',
  ],
  ai: {
    headlineVi: 'Khoan đã, giỏ này vượt ngân sách sale bạn tự đặt 600.000đ.',
    fomoTactics: [
      { tactic: 'SCARCITY', evidenceVi: '"Chỉ còn 3 sản phẩm"', explanationVi: 'Số lượng ít được dùng để bạn quyết định vội, trước khi kịp so sánh.' },
      { tactic: 'FAKE_ANCHOR_PRICE', evidenceVi: 'Giá gốc 1.290.000đ bị gạch', explanationVi: 'Giá gạch làm món hàng trông rẻ hơn, dù bạn chưa từng định mua.' },
      { tactic: 'BNPL_FRAMING', evidenceVi: '"Trả sau 0đ hôm nay"', explanationVi: 'Trả sau không làm món hàng rẻ đi, nó chỉ dời hóa đơn sang tháng sau.' },
    ],
    coolingQuestions: [
      { id: 'q1', questionVi: 'Nếu không có sale, bạn có mua tai nghe này tuần sau không?', optionsVi: ['Có, mình cần thật', 'Chắc là không'] },
      { id: 'q2', questionVi: 'Tháng 1 bạn sẽ trả 1.250.000đ bằng khoản nào?', optionsVi: ['Trợ cấp tháng sau', 'Mình chưa nghĩ tới'] },
      { id: 'q3', questionVi: 'Bỏ bớt món nào thì giỏ vừa 350.000đ?', optionsVi: ['Bỏ tai nghe', 'Bỏ hoodie', 'Giữ nguyên'] },
    ],
    gentleSuggestionVi: 'Mình gợi ý giữ serum, để tai nghe và hoodie vào danh sách chờ đến kỳ trợ cấp sau.',
  },
  friction: { required: true, seconds: 30 },
};

/** Mock cho mode UPLOAD (ảnh giỏ hàng): AI "đọc" đúng giỏ mặc định 950.000đ. */
export const mockAnalyzeSaleUpload: AnalyzeSaleResponse = {
  ...mockAnalyzeSale,
  analysisId: '00000000-0000-4000-8000-a00000000002',
  extraction: {
    imageKind: 'cart',
    items: mockOrder.items,
    totalDetected: 950_000, totalSource: 'screen' as const,
    confidence: 0.86,
  },
};

// ---------- POST /api/profile (hồ sơ tự khai của người dùng thật) ----------
/** UUID cố định của hồ sơ seedKey 'self' trong chế độ mock. */
export const MOCK_SELF_PROFILE_ID = '00000000-0000-4000-8000-600000000001';

/** Ghép hồ sơ self + snapshot từ input người dùng khai. Cap = làm tròn nghìn của 0,35 × khả dụng. */
export function mockSaveProfile(sessionId: string, input: ProfileInput): SaveProfileResponse {
  const fixedCosts = input.rentPerMonth + input.utilitiesPerMonth + input.foodPerMonth;
  const disposable = Math.max(0, input.monthlyAllowance - fixedCosts);
  const cap = Math.round((0.35 * disposable) / 1_000) * 1_000;
  const now = new Date().toISOString();

  const profile: StudentProfile = {
    id: MOCK_SELF_PROFILE_ID,
    sessionId,
    seedKey: 'self',
    isPrimary: false,
    fullName: input.fullName.trim(),
    schoolLabel: input.schoolLabel.trim(),
    avatarUrl: null,
    monthlyAllowance: input.monthlyAllowance,
    allowanceDay: input.allowanceDay,
    mealPrice: input.mealPrice,
    bnplDueDay: input.bnplDueDay,
    creditLimit: input.creditLimit,
    baseCreditLimit: input.creditLimit,
    outstandingBalance: input.outstandingBalance,
    accountState: 'HEALTHY',
    saleBudgetCap: cap,
    saleSpent: 0,
    airlockArmedAt: null,
    lockedCategories: [],
    cooldownUntil: null,
    chronicScore: 0,
    consecutiveRolloverMonths: 0,
    updatedAt: now,
  };

  const snapshot: FinancialSnapshot = {
    monthlyAllowance: input.monthlyAllowance,
    recurringFixedCosts: fixedCosts,
    disposableAllowance: disposable,
    variableEssentials: 0,
    habitualBnpl: 0,
    alpha: 0.35,
    saleBudgetCap: cap,
    saleSpent: 0,
    saleBudgetRemaining: cap,
  };

  return { profile, snapshot };
}

// ---------- POST /api/checkout/commit (decision = PROCEED) ----------
const linhAfterCheckout: StudentProfile = {
  ...linh, accountState: 'ROLLOVER_RISK', saleSpent: 950_000, outstandingBalance: 1_530_000, chronicScore: 58, updatedAt: NOW,
};
export const mockCheckoutCommit: CheckoutCommitResponse = {
  transaction: {
    id: seedId('tx', 999), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.linh, occurredAt: NOW,
    merchant: 'Sàn Flash Sale 12.12', category: 'SHOPPING', amount: 950_000, paymentMethod: 'BNPL',
    isSale: true, source: 'STOREFRONT', note: null,
  },
  profile: linhAfterCheckout,
  newAlert: {
    ...linhAlert, id: seedId('alert', 99), severity: 'HIGH', chronicScore: 58, createdAt: NOW, updatedAt: NOW,
    metrics: { ...linhAlert.metrics, dti: 1.25, utilization: 1.02, chronicScore: 58, projectedDeficitT1: 530_000 },
  },
  savedAmount: 0,
};
/** Khi CANCEL: "Bạn vừa giữ lại 950.000đ = 27 bữa cơm" */
export const mockCheckoutCancel: CheckoutCommitResponse = {
  transaction: null, profile: linh, newAlert: null, savedAmount: 950_000,
};

// ---------- POST /api/scan-scam ----------
export const mockScanScam: Record<'fake-shipper' | 'bnpl-cashout', ScanScamResponse> = {
  'bnpl-cashout': {
    verdict: 'SCAM', riskScore: 94, scamType: 'BNPL_CASHOUT',
    ruleHits: ['đáo hạn', 'rút tiền Ví trả sau', 'OTP', 'không cần gặp mặt'],
    redFlags: [
      { quoteVi: 'HỖ TRỢ ĐÁO HẠN, RÚT TIỀN VÍ TRẢ SAU', tacticVi: 'Rút tiền mặt từ hạn mức trả sau là dịch vụ trái phép', severity: 'CRITICAL' },
      { quoteVi: 'gửi số điện thoại và mã OTP', tacticVi: 'Xin OTP để chiếm quyền tài khoản', severity: 'CRITICAL' },
      { quoteVi: 'nhận tiền mặt trong 5 phút', tacticVi: 'Hứa nhanh để bạn không kịp suy nghĩ', severity: 'HIGH' },
    ],
    nextMovesVi: [
      'Xin OTP để đăng nhập tài khoản của bạn',
      'Dùng hết hạn mức Ví trả sau mua hàng rồi bán lại',
      'Biến mất, để lại khoản nợ đứng tên bạn',
    ],
    safeActionsVi: ['Không gửi OTP cho bất kỳ ai', 'Chặn và báo cáo tài khoản này', 'Nếu đang kẹt tiền, xem lối thoát nợ an toàn'],
    safeExit: { titleVi: 'Kẹt tiền trả nợ? Có cách an toàn hơn', stepsVi: ['Xem kế hoạch Thoát nợ', 'Chia khoản nợ thành 3 kỳ miễn phí'], ctaRoute: '/student/debt-exit' },
  },
  'fake-shipper': {
    verdict: 'SCAM', riskScore: 91, scamType: 'FAKE_SHIPPER',
    ruleHits: ['voucher 0đ', 'OTP', 'link rút gọn', 'đơn hàng lỗi COD'],
    redFlags: [
      { quoteVi: 'đơn hàng 12.12 của bạn bị lỗi COD', tacticVi: 'Mạo danh shop/shipper đúng dịp sale', severity: 'HIGH' },
      { quoteVi: 'bit.ly/hoantien-0d', tacticVi: 'Link rút gọn che tên miền thật', severity: 'HIGH' },
      { quoteVi: 'Nhập mã OTP vừa gửi về điện thoại', tacticVi: 'Xin OTP để chiếm tài khoản', severity: 'CRITICAL' },
    ],
    nextMovesVi: ['Đưa bạn tới trang đăng nhập giả', 'Dùng OTP để thanh toán bằng ví của bạn'],
    safeActionsVi: ['Không bấm link, không nhập OTP', 'Kiểm tra đơn trong ứng dụng chính thức', 'Báo cáo tin nhắn lừa đảo'],
    safeExit: { titleVi: 'Đơn hàng thật luôn có trong ứng dụng', stepsVi: ['Mở mục Đơn hàng trong ứng dụng', 'Liên hệ CSKH qua kênh chính thức'], ctaRoute: null },
  },
};

// ---------- POST /api/debt-exit ----------
export const mockDebtExit: DebtExitResponse = {
  plan: {
    dailySafeToSpend: 52_000,
    daysRemaining: 29,
    requiredCutPerDay: 18_276,
    microCuts: [
      { category: 'ENTERTAINMENT', currentDaily: 10_000, targetDaily: 0, savingPerDay: 10_000 },
      { category: 'SHOPPING', currentDaily: 6_000, targetDaily: 0, savingPerDay: 6_000 },
      { category: 'FOOD_DELIVERY', currentDaily: 15_000, targetDaily: 12_724, savingPerDay: 2_276 },
    ],
    lockedCategories: ['SHOPPING', 'ENTERTAINMENT'],
    nextLimit: { fromLimit: 1_500_000, toLimit: 1_250_000, stepPct: 0.15 },
    installmentOptions: [
      { months: 2, monthlyAmount: 475_000 },
      { months: 3, monthlyAmount: 316_666 },
    ],
    exitDateEstimate: '2027-03-10',
  },
  ai: {
    coachingMessageVi: 'Bạn không cần cắt hết niềm vui, chỉ cần bớt khoảng 18.000đ mỗi ngày đến ngày 10/01.',
    microCutTipsVi: [
      { category: 'ENTERTAINMENT', tipVi: 'Tạm thay rạp phim bằng buổi xem phim cùng bạn cùng phòng.' },
      { category: 'SHOPPING', tipVi: 'Mục mua sắm đang khóa 48 giờ, cứ để món hàng nằm trong giỏ.' },
      { category: 'FOOD_DELIVERY', tipVi: 'Gom đơn với bạn để chia phí giao.' },
    ],
  },
  profile: { ...linhAfterCheckout, accountState: 'DEBT_EXIT_MODE', lockedCategories: ['SHOPPING', 'ENTERTAINMENT'] },
};

// ---------- POST /api/risk-agent ----------
const softLock = { categories: ['SHOPPING', 'ENTERTAINMENT'] as const, durationDays: 7 };
export const mockCandidates: InterventionPackage[] = [
  { // A: siết Airlock + soft-lock
    airlock: { alpha: 0.15, newSaleBudgetCap: 150_000 },
    categorySoftLock: { ...softLock, categories: [...softLock.categories] },
    limitStep: null, installmentSplit: null, cooldownHours: 48,
  },
  { // B: soft-lock + giảm hạn mức 15%
    airlock: null,
    categorySoftLock: { ...softLock, categories: [...softLock.categories] },
    limitStep: { fromLimit: 1_500_000, toLimit: 1_250_000, stepPct: 0.15 },
    installmentSplit: null, cooldownHours: 48,
  },
  { // C: góp 3 kỳ miễn phí + soft-lock + Airlock 0,10
    airlock: { alpha: 0.1, newSaleBudgetCap: 100_000 },
    categorySoftLock: { ...softLock, categories: [...softLock.categories] },
    limitStep: null,
    installmentSplit: { principal: 950_000, months: 3, monthlyAmount: 316_666, feeWaived: true },
    cooldownHours: 48,
  },
];

export const mockDraftIntervention: Intervention = {
  id: seedId('iv', 1), sessionId: SEED_SESSION_ID, alertId: linhAlert.id, studentId: STUDENT_IDS.linh,
  idempotencyKey: '00000000-0000-4000-8000-b00000000001', status: 'DRAFT', package: mockCandidates[2],
  aiNarrative: 'Linh vừa mua 950.000đ bằng Ví trả sau, vượt ngân sách sale 600.000đ. Mô phỏng cho thấy tháng 1 thiếu 530.000đ và chạm 0đ từ ngày 20/01. Chia khoản này thành 3 kỳ miễn phí giúp tránh gối đầu mà không cắt chi thiết yếu.',
  studentMessage: 'MoMo đã chia khoản 950.000đ thành 3 kỳ, mỗi kỳ 316.666đ, miễn phí. Mục mua sắm tạm khóa 7 ngày để bạn dễ giữ kế hoạch.',
  aiSource: 'cache', approvedBy: null, deployedAt: null, createdAt: NOW, updatedAt: NOW,
};

export const mockRiskAgent: RiskAgentResponse = {
  intervention: mockDraftIntervention,
  candidates: mockCandidates,
  ai: {
    narrativeVi: mockDraftIntervention.aiNarrative,
    rationaleVi: [
      'Thiếu hụt tháng 1 là 530.000đ, lớn hơn một nửa thu nhập khả dụng.',
      'Góp 3 kỳ miễn phí đưa khoản phải trả mỗi tháng về 316.666đ.',
      'Khóa mua sắm 7 ngày chặn vòng trả xong vay lại.',
    ],
    studentMessageVi: mockDraftIntervention.studentMessage,
    chosenIndex: 2,
    confidence: 0.82,
  },
};

// ---------- POST /api/interventions/approve ----------
export const mockApprove: ApproveInterventionResponse = {
  intervention: { ...mockDraftIntervention, status: 'DEPLOYED', approvedBy: 'Analyst demo', deployedAt: NOW },
  profile: {
    ...linhAfterCheckout, accountState: 'DEBT_EXIT_MODE', saleBudgetCap: 100_000,
    lockedCategories: ['SHOPPING', 'ENTERTAINMENT'], cooldownUntil: '2026-12-14T00:01:00+07:00',
  },
  alreadyDeployed: false,
};

// ---------- POST /api/demo/reset ----------
export const mockDemoReset: DemoResetResponse = {
  sessionId: SEED_SESSION_ID,
  seededAt: seedBundle.session.seededAt,
  counts: {
    profiles: seedBundle.profiles.length,
    transactions: seedBundle.transactions.length,
    bills: seedBundle.bills.length,
    alerts: seedBundle.alerts.length,
  },
};
