/**
 * DỮ LIỆU SEED — nguồn sự thật duy nhất cho demo (Blueprint mục A3).
 * Chủ file: Vỹ. Bản khởi đầu do Tuấn dựng khi tạo repo; Vỹ rà số liệu trước contract-v1.
 *
 * - mockData.ts import từ đây.
 * - /api/demo/reset gửi bản này vào hàm SQL reset_demo_session() sau khi thay session_id
 *   và sinh UUID mới cho từng dòng (mappers.ts chuyển camelCase → snake_case).
 * - Tên sản phẩm KHÔNG dùng thương hiệu thật.
 *
 * Số liệu kiểm chứng (bảng A1): A = 3.500.000đ, F = 2.500.000đ, V = 350.000đ, H = 300.000đ,
 * bill tháng 12 = 580.000đ, giỏ 3 món = 950.000đ, D = 1.000.000đ, Cap = 350.000đ.
 */
import type {
  BnplBill, DemoSession, FlashSaleItem, RiskAlert, ScamSample, SeedBundle, SpendCategory,
  StudentProfile, Transaction, VelocityPoint,
} from '@/types';

export const SEED_SESSION_ID = '00000000-0000-0000-0000-000000000001';
const SEEDED_AT = '2026-12-11T23:58:00+07:00';

/** UUID tất định cho dữ liệu seed: seedId('tx', 7) → '00000000-0000-4000-8000-0000tx000007' kiểu hex hợp lệ. */
const PREFIX: Record<string, string> = { stu: '1', tx: '2', bill: '3', alert: '4', iv: '5' };
export function seedId(kind: keyof typeof PREFIX, n: number): string {
  return `00000000-0000-4000-8000-${PREFIX[kind]}${String(n).padStart(11, '0')}`;
}

export const STUDENT_IDS = { linh: seedId('stu', 1), khoa: seedId('stu', 2), thu: seedId('stu', 3) } as const;

export const seedSession: DemoSession = {
  id: SEED_SESSION_ID,
  createdAt: SEEDED_AT,
  lastSeenAt: SEEDED_AT,
  seededAt: SEEDED_AT,
  demoClock: '2026-12-11T23:58:00+07:00',
  saleStart: '2026-12-12T00:00:00+07:00',
};

// ---------- Hồ sơ sinh viên ----------
const baseProfile = {
  sessionId: SEED_SESSION_ID,
  avatarUrl: null,
  allowanceDay: 1,
  mealPrice: 35_000,
  bnplDueDay: 10,
  saleSpent: 0,
  cooldownUntil: null,
  lockedCategories: [] as SpendCategory[],
  updatedAt: SEEDED_AT,
};

export const seedProfiles: StudentProfile[] = [
  {
    ...baseProfile,
    id: STUDENT_IDS.linh, seedKey: 'linh', isPrimary: true,
    fullName: 'Nguyễn Thị Linh', schoolLabel: 'Sinh viên năm 2 · ở trọ TP.HCM',
    monthlyAllowance: 3_500_000, creditLimit: 1_500_000, baseCreditLimit: 1_500_000,
    outstandingBalance: 580_000, accountState: 'HEALTHY',
    saleBudgetCap: 350_000, airlockArmedAt: '2026-12-10T00:00:00+07:00',
    chronicScore: 45, consecutiveRolloverMonths: 0,
  },
  {
    ...baseProfile,
    id: STUDENT_IDS.khoa, seedKey: 'khoa', isPrimary: false,
    fullName: 'Trần Minh Khoa', schoolLabel: 'Sinh viên năm 3 · Thủ Đức',
    monthlyAllowance: 4_000_000, creditLimit: 2_000_000, baseCreditLimit: 2_000_000,
    outstandingBalance: 1_720_000, accountState: 'ROLLOVER_RISK',
    // Engine tính đúng ra 0đ: D = 1.000.000đ nhưng kỳ này phải trả 1.720.000đ → không còn chỗ mua an toàn.
    saleBudgetCap: 0, airlockArmedAt: '2026-12-10T00:00:00+07:00',
    chronicScore: 82, consecutiveRolloverMonths: 3,
  },
  {
    ...baseProfile,
    id: STUDENT_IDS.thu, seedKey: 'thu', isPrimary: false,
    fullName: 'Lê Hoàng Anh Thư', schoolLabel: 'Sinh viên năm 1 · Quận 10',
    monthlyAllowance: 3_000_000, creditLimit: 1_000_000, baseCreditLimit: 1_000_000,
    outstandingBalance: 640_000, accountState: 'AIRLOCK_WARNING',
    saleBudgetCap: 200_000, airlockArmedAt: '2026-12-10T00:00:00+07:00',
    chronicScore: 64, consecutiveRolloverMonths: 1,
  },
];

// ---------- Giao dịch 3 tháng của Linh (09–11/2026), ~60 dòng ----------
// Mỗi tháng: phòng 1.200.000đ (ngày 2), điện nước 250.000đ (ngày 5), ăn cơ bản 1.050.000đ (4 lần × 262.500đ)
// → F = 2.500.000đ; đi lại 200.000đ + học tập 150.000đ → V = 350.000đ; Ví trả sau 300.000đ → H = 300.000đ.
type TxSeed = [day: number, merchant: string, category: SpendCategory, amount: number, method: 'WALLET' | 'BNPL'];
const MONTHLY_PATTERN: TxSeed[] = [
  [2, 'Nhà trọ Cô Ba', 'RENT', 1_200_000, 'WALLET'],
  [5, 'Điện nước khu trọ', 'UTILITIES', 250_000, 'WALLET'],
  [3, 'Bếp cơm sinh viên', 'FOOD_ESSENTIAL', 262_500, 'WALLET'],
  [10, 'Bếp cơm sinh viên', 'FOOD_ESSENTIAL', 262_500, 'WALLET'],
  [17, 'Bếp cơm sinh viên', 'FOOD_ESSENTIAL', 262_500, 'WALLET'],
  [24, 'Bếp cơm sinh viên', 'FOOD_ESSENTIAL', 262_500, 'WALLET'],
  [4, 'Xe buýt / xe ôm', 'TRANSPORT', 50_000, 'WALLET'],
  [11, 'Xe buýt / xe ôm', 'TRANSPORT', 50_000, 'WALLET'],
  [18, 'Xe buýt / xe ôm', 'TRANSPORT', 50_000, 'WALLET'],
  [25, 'Xe buýt / xe ôm', 'TRANSPORT', 50_000, 'WALLET'],
  [8, 'Photo tài liệu', 'EDUCATION', 150_000, 'WALLET'],
  [10, 'Thanh toán Ví trả sau', 'BNPL_REPAYMENT', 300_000, 'WALLET'],
  [14, 'Shop thời trang online', 'SHOPPING', 180_000, 'BNPL'],
  [21, 'Shop phụ kiện online', 'SHOPPING', 120_000, 'BNPL'],
  [16, 'Trà sữa', 'FOOD_DELIVERY', 45_000, 'WALLET'],
  [22, 'Giao đồ ăn', 'FOOD_DELIVERY', 60_000, 'WALLET'],
  [27, 'Rạp phim', 'ENTERTAINMENT', 90_000, 'WALLET'],
];
const MONTHS = ['2026-09', '2026-10', '2026-11'];

// ---------- Giao dịch 3 tháng của Khoa (09–11/2026): 3 kỳ gối đầu, tái chi sau trả nợ ----------
// F = trọ 1.500.000 + điện nước 350.000 + ăn 4 × 287.500 = 3.000.000đ → D = 1.000.000đ
// → Cap (ROLLOVER_RISK, α 0,15) = 150.000đ, khớp saleBudgetCap trong seed.
// Mua BNPL 1.100.000 (9) → trả 1.100.000 (10) → 1 ngày sau lại mua 1.450.000 (tái chi 72h);
// vòng lặp đó lặp lại ở tháng 11 với 1.720.000đ = dư nợ hiện tại.
const KHOA_PATTERN: TxSeed[] = [
  [2, 'Nhà trọ Thủ Đức', 'RENT', 1_500_000, 'WALLET'],
  [5, 'Điện nước nhà trọ', 'UTILITIES', 350_000, 'WALLET'],
  [3, 'Cơm sinh viên Thủ Đức', 'FOOD_ESSENTIAL', 287_500, 'WALLET'],
  [10, 'Cơm sinh viên Thủ Đức', 'FOOD_ESSENTIAL', 287_500, 'WALLET'],
  [17, 'Cơm sinh viên Thủ Đức', 'FOOD_ESSENTIAL', 287_500, 'WALLET'],
  [24, 'Cơm sinh viên Thủ Đức', 'FOOD_ESSENTIAL', 287_500, 'WALLET'],
  [4, 'Xe buýt / xe ôm', 'TRANSPORT', 100_000, 'WALLET'],
  [18, 'Xe buýt / xe ôm', 'TRANSPORT', 100_000, 'WALLET'],
  [6, 'Giao đồ ăn khuya', 'FOOD_DELIVERY', 150_000, 'WALLET'],
  [13, 'Trà sữa', 'FOOD_DELIVERY', 120_000, 'WALLET'],
  [20, 'Giao đồ ăn', 'FOOD_DELIVERY', 95_000, 'WALLET'],
  [11, 'Shop giày online', 'SHOPPING', 1_100_000, 'BNPL'],
  [27, 'Rạp phim / game', 'ENTERTAINMENT', 250_000, 'WALLET'],
];

// ---------- Giao dịch 3 tháng của Thư (09–11/2026): năm 1, mới dùng Ví trả sau ----------
// F = trọ 1.100.000 + điện nước 200.000 + ăn 4 × 225.000 = 2.200.000đ → D = 800.000đ
// → Cap (AIRLOCK_WARNING, α 0,25) = 200.000đ, khớp saleBudgetCap trong seed.
const THU_PATTERN: TxSeed[] = [
  [2, 'Nhà trọ Quận 10', 'RENT', 1_100_000, 'WALLET'],
  [5, 'Điện nước nhà trọ', 'UTILITIES', 200_000, 'WALLET'],
  [3, 'Cơm sinh viên Quận 10', 'FOOD_ESSENTIAL', 225_000, 'WALLET'],
  [10, 'Cơm sinh viên Quận 10', 'FOOD_ESSENTIAL', 225_000, 'WALLET'],
  [17, 'Cơm sinh viên Quận 10', 'FOOD_ESSENTIAL', 225_000, 'WALLET'],
  [24, 'Cơm sinh viên Quận 10', 'FOOD_ESSENTIAL', 225_000, 'WALLET'],
  [4, 'Xe buýt / xe ôm', 'TRANSPORT', 60_000, 'WALLET'],
  [18, 'Xe buýt / xe ôm', 'TRANSPORT', 60_000, 'WALLET'],
  [7, 'Trà sữa', 'FOOD_DELIVERY', 85_000, 'WALLET'],
  [14, 'Giao đồ ăn', 'FOOD_DELIVERY', 75_000, 'WALLET'],
  [21, 'Bánh ngọt', 'FOOD_DELIVERY', 95_000, 'WALLET'],
  [12, 'Shop phụ kiện online', 'SHOPPING', 520_000, 'BNPL'],
  [26, 'Rạp phim', 'ENTERTAINMENT', 120_000, 'WALLET'],
];

/** Sinh 3 tháng giao dịch từ một mẫu tháng; id tăng dần, `overrides` đổi số tiền một dòng cụ thể. */
type TxOverride = { ym: string; day: number; amount: number };
type TxExtra = [ym: string, day: string, merchant: string, category: SpendCategory, amount: number, method: 'WALLET' | 'BNPL'];

function buildTransactions(
  studentId: string, pattern: TxSeed[], startAt: number,
  overrides: TxOverride[] = [], extras: TxExtra[] = [],
): Transaction[] {
  const out: Transaction[] = [];
  let n = startAt;
  for (const ym of MONTHS) {
    for (const [day, merchant, category, amount, method] of pattern) {
      const override = overrides.find((o) => o.ym === ym && o.day === day);
      out.push({
        id: seedId('tx', n++), sessionId: SEED_SESSION_ID, studentId,
        occurredAt: `${ym}-${String(day).padStart(2, '0')}T12:00:00+07:00`,
        merchant, category, amount: override ? override.amount : amount,
        paymentMethod: method, isSale: false, source: 'SEED', note: null,
      });
    }
  }
  for (const [ym, day, merchant, category, amount, method] of extras) {
    out.push({
      id: seedId('tx', n++), sessionId: SEED_SESSION_ID, studentId,
      occurredAt: `${ym}-${day}T12:00:00+07:00`,
      merchant, category, amount, paymentMethod: method, isSale: false, source: 'SEED', note: null,
    });
  }
  return out;
}

const linhTx = buildTransactions(STUDENT_IDS.linh, MONTHLY_PATTERN, 1);
// Khoa: khoản mua BNPL leo thang mỗi kỳ gối đầu — 1.100.000 (9) → 1.450.000 (10) → 1.720.000 (11) = dư nợ hiện tại,
// và trả nợ kỳ trước vào ngày 10 rồi hôm sau mua tiếp (đúng kiểu tái chi trong 72h).
const khoaTx = buildTransactions(STUDENT_IDS.khoa, KHOA_PATTERN, 101, [
  { ym: '2026-10', day: 11, amount: 1_450_000 },
  { ym: '2026-11', day: 11, amount: 1_720_000 },
], [
  ['2026-10', '10', 'Thanh toán Ví trả sau', 'BNPL_REPAYMENT', 1_100_000, 'WALLET'],
  ['2026-11', '10', 'Thanh toán Ví trả sau', 'BNPL_REPAYMENT', 1_450_000, 'WALLET'],
]);
// Thư: kỳ 11 mua 640.000đ = dư nợ hiện tại; kỳ 10 (520.000đ) đã trả chậm 1 kỳ → 1 tháng gối đầu.
const thuTx = buildTransactions(STUDENT_IDS.thu, THU_PATTERN, 201, [
  { ym: '2026-11', day: 12, amount: 640_000 },
], [
  ['2026-11', '10', 'Thanh toán Ví trả sau (trả bù kỳ trước)', 'BNPL_REPAYMENT', 520_000, 'WALLET'],
]);

export const seedTransactions: Transaction[] = [...linhTx, ...khoaTx, ...thuTx];

// ---------- Bill Ví trả sau ----------
export const seedBills: BnplBill[] = [
  // Linh: bill kỳ 11 đến hạn 10/12 = 580.000đ
  { id: seedId('bill', 1), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.linh, cycleMonth: '2026-11-01',
    dueDate: '2026-12-10', amountDue: 580_000, amountPaid: 0, paidAt: null, respend72h: 0, status: 'OPEN' },
  { id: seedId('bill', 2), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.linh, cycleMonth: '2026-10-01',
    dueDate: '2026-11-10', amountDue: 300_000, amountPaid: 300_000, paidAt: '2026-11-10T09:00:00+07:00', respend72h: 60_000, status: 'PAID' },
  // Khoa: 3 kỳ gối đầu liên tiếp, R72 = 0,86
  { id: seedId('bill', 3), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.khoa, cycleMonth: '2026-09-01',
    dueDate: '2026-10-10', amountDue: 1_100_000, amountPaid: 1_100_000, paidAt: '2026-10-10T08:00:00+07:00', respend72h: 1_500_000, status: 'ROLLED_OVER' },
  { id: seedId('bill', 4), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.khoa, cycleMonth: '2026-10-01',
    dueDate: '2026-11-10', amountDue: 1_450_000, amountPaid: 1_450_000, paidAt: '2026-11-10T08:00:00+07:00', respend72h: 1_720_000, status: 'ROLLED_OVER' },
  { id: seedId('bill', 5), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.khoa, cycleMonth: '2026-11-01',
    dueDate: '2026-12-10', amountDue: 1_720_000, amountPaid: 0, paidAt: null, respend72h: 0, status: 'OPEN' },
  // Thư
  { id: seedId('bill', 6), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.thu, cycleMonth: '2026-11-01',
    dueDate: '2026-12-10', amountDue: 640_000, amountPaid: 0, paidAt: null, respend72h: 0, status: 'OPEN' },
];

// ---------- 3 tài khoản bị gắn cờ ----------
export const seedAlerts: RiskAlert[] = [
  {
    id: seedId('alert', 1), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.khoa,
    alertType: 'CHRONIC_ROLLOVER', severity: 'HIGH', chronicScore: 82, status: 'OPEN',
    metrics: { respend72hRatio: 0.86, consecutiveRolloverMonths: 3, dti: 0.62, utilization: 0.86,
      velocityPerHour: 3, velocityBaseline: 1, chronicScore: 82, chronicFlag: true, projectedDeficitT1: 720_000 },
    createdAt: '2026-12-11T23:40:00+07:00', updatedAt: '2026-12-11T23:40:00+07:00',
  },
  {
    id: seedId('alert', 2), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.thu,
    alertType: 'SALE_VELOCITY_SPIKE', severity: 'MEDIUM', chronicScore: 64, status: 'OPEN',
    metrics: { respend72hRatio: 0.42, consecutiveRolloverMonths: 1, dti: 0.41, utilization: 0.64,
      velocityPerHour: 28, velocityBaseline: 2, chronicScore: 64, chronicFlag: false, projectedDeficitT1: 180_000 }, // 7 đơn / 15 phút
    createdAt: '2026-12-11T23:52:00+07:00', updatedAt: '2026-12-11T23:52:00+07:00',
  },
  {
    // Linh: cảnh báo DTI trước sale (A4 chưa có alertType riêng cho DTI → tạm dùng CHRONIC_ROLLOVER, Vỹ quyết)
    id: seedId('alert', 3), sessionId: SEED_SESSION_ID, studentId: STUDENT_IDS.linh,
    alertType: 'CHRONIC_ROLLOVER', severity: 'MEDIUM', chronicScore: 45, status: 'OPEN',
    metrics: { respend72hRatio: 0.04, consecutiveRolloverMonths: 0, dti: 0.3, utilization: 0.39,
      velocityPerHour: 0, velocityBaseline: 1, chronicScore: 45, chronicFlag: false, projectedDeficitT1: 0 },
    createdAt: '2026-12-11T23:55:00+07:00', updatedAt: '2026-12-11T23:55:00+07:00',
  },
];

// ---------- 4 món Flash Sale 12.12 (giỏ mặc định = 3 món đầu = 950.000đ) ----------
export const flashSaleItems: FlashSaleItem[] = [
  { sku: 'SALE-HEADPHONE', nameVi: 'Tai nghe chống ồn không dây', imageUrl: '/products/headphone.png',
    price: 459_000, originalPrice: 1_290_000, stockLeft: 3, fomoBadgesVi: ['Chỉ còn 3 sản phẩm', 'Giảm 64%'], category: 'SHOPPING' },
  { sku: 'SALE-HOODIE', nameVi: 'Áo hoodie oversize', imageUrl: '/products/hoodie.png',
    price: 289_000, originalPrice: 590_000, stockLeft: 12, fomoBadgesVi: ['Đã bán 2,1k', 'Kết thúc sau 15 phút'], category: 'SHOPPING' },
  { sku: 'SALE-SERUM', nameVi: 'Serum dưỡng da 30ml', imageUrl: '/products/serum.png',
    price: 202_000, originalPrice: 450_000, stockLeft: 8, fomoBadgesVi: ['KOL đang review', 'Trả sau 0đ hôm nay'], category: 'SHOPPING' },
  { sku: 'SALE-KEYBOARD', nameVi: 'Bàn phím cơ mini', imageUrl: '/products/keyboard.png',
    price: 699_000, originalPrice: 1_490_000, stockLeft: 5, fomoBadgesVi: ['Giá sốc 0h', 'Chỉ còn 5'], category: 'SHOPPING' },
];
export const DEFAULT_CART_SKUS = ['SALE-HEADPHONE', 'SALE-HOODIE', 'SALE-SERUM'] as const;

// ---------- 2 mẫu lừa đảo ----------
export const scamSamples: ScamSample[] = [
  {
    id: 'fake-shipper', labelVi: 'Tin nhắn "shipper" voucher 0đ', imageUrl: '/samples/fake-shipper.png',
    expectedScamType: 'FAKE_SHIPPER',
    text: 'Shop thông báo: đơn hàng 12.12 của bạn bị lỗi COD, không giao được. Bấm vào link bit.ly/hoantien-0d để nhận voucher 0đ hoàn tiền. Nhập mã OTP vừa gửi về điện thoại để xác nhận trong 10 phút, quá hạn đơn sẽ bị hủy.',
  },
  {
    id: 'bnpl-cashout', labelVi: 'Hỗ trợ đáo hạn Ví trả sau', imageUrl: '/samples/bnpl-cashout.png',
    expectedScamType: 'BNPL_CASHOUT',
    text: 'HỖ TRỢ ĐÁO HẠN, RÚT TIỀN VÍ TRẢ SAU. Phí chỉ 3%, nhận tiền mặt trong 5 phút, không cần gặp mặt. Inbox gửi số điện thoại và mã OTP để bên mình thao tác giúp, uy tín 100%.',
  },
];

// ---------- Chuỗi vận tốc sale 23:50–00:10 (21 điểm, tĩnh) ----------
const ORDERS = [12, 13, 12, 14, 15, 17, 19, 24, 31, 42, 118, 164, 152, 131, 109, 92, 78, 66, 57, 49, 44];
export const velocitySeries: VelocityPoint[] = ORDERS.map((bnplOrders, i) => {
  const total = 23 * 60 + 50 + i;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return { minute: `${hh}:${mm}`, bnplOrders, gmv: bnplOrders * 410_000 };
});

export const seedBundle: SeedBundle = {
  session: seedSession,
  profiles: seedProfiles,
  transactions: seedTransactions,
  bills: seedBills,
  alerts: seedAlerts,
  flashSaleItems,
  scamSamples,
  velocitySeries,
};
