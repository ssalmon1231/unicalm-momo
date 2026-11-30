// Fallback tất định cho /api/analyze-sale. Chỉ dùng số engine đã tính.
import type { CartItem, FlashSaleItem, FomoTactic, VND } from '@/types';
import type { SaleAi } from '@/lib/schemas';
import { formatDayMonth, formatVnd } from '@/lib/reframeTemplates';
import { DEFAULT_CART_SKUS, flashSaleItems } from '@/lib/seedData';
import { mockAnalyzeSale } from '@/lib/mockData';

export interface SaleFacts {
  orderTotal: VND; saleBudgetCap: VND; saleSpent: VND; overBudget: boolean; overBy: VND;
  meals: number; mealDays: number; dueT1: VND; closingT1: VND; firstZeroDate: string | null;
  items: { nameVi: string; price: VND; originalPrice: VND; qty: number; badgesVi: string[] }[];
}

const BADGE_RULES: [RegExp, FomoTactic['tactic'], string][] = [
  [/chỉ còn|còn \d/i, 'SCARCITY', 'Số lượng ít được dùng để bạn quyết định vội, trước khi kịp so sánh.'],
  [/kết thúc|0h|giờ vàng|phút/i, 'COUNTDOWN', 'Đồng hồ đếm ngược khiến bạn sợ lỡ mất, dù chưa chắc đã cần.'],
  [/đã bán|lượt mua/i, 'SOCIAL_PROOF', 'Thấy nhiều người mua làm mình nghĩ món này chắc chắn đáng tiền.'],
  [/kol|review|idol/i, 'KOL_PRESSURE', 'Người nổi tiếng giới thiệu không có nghĩa món đó hợp với bạn.'],
  [/trả sau|0đ hôm nay/i, 'BNPL_FRAMING', 'Trả sau không làm món hàng rẻ đi, nó chỉ dời hóa đơn sang tháng sau.'],
];

export function badgesFor(items: CartItem[]): string[][] {
  return items.map((i) => flashSaleItems.find((f: FlashSaleItem) => f.sku === i.sku)?.fomoBadgesVi ?? []);
}

export function saleFallback(f: SaleFacts): SaleAi {
  const tactics: FomoTactic[] = [];
  const seen = new Set<string>();
  for (const it of f.items) {
    for (const b of it.badgesVi) {
      const rule = BADGE_RULES.find(([re]) => re.test(b));
      if (rule && !seen.has(rule[1])) { seen.add(rule[1]); tactics.push({ tactic: rule[1], evidenceVi: `"${b}"`, explanationVi: rule[2] }); }
    }
    if (it.originalPrice > it.price && !seen.has('FAKE_ANCHOR_PRICE')) {
      seen.add('FAKE_ANCHOR_PRICE');
      tactics.push({ tactic: 'FAKE_ANCHOR_PRICE', evidenceVi: `Giá gốc ${formatVnd(it.originalPrice)} bị gạch`, explanationVi: 'Giá gạch làm món hàng trông rẻ hơn, dù bạn chưa từng định mua.' });
    }
  }
  if (!seen.has('BNPL_FRAMING')) tactics.push({ tactic: 'BNPL_FRAMING', evidenceVi: 'Thanh toán bằng Ví trả sau', explanationVi: 'Trả sau không làm món hàng rẻ đi, nó chỉ dời hóa đơn sang tháng sau.' });
  const priciest = [...f.items].sort((a, b) => b.price - a.price)[0];
  const cheapest = [...f.items].sort((a, b) => a.price - b.price)[0];
  return {
    extraction: null,
    headlineVi: f.overBudget
      ? `Khoan đã, giỏ này vượt ngân sách sale bạn tự đặt ${formatVnd(f.overBy)}.`
      : `Giỏ ${formatVnd(f.orderTotal)} vẫn nằm trong ngân sách sale của bạn.`,
    fomoTactics: tactics.slice(0, 4),
    coolingQuestions: [
      { questionVi: priciest ? `Nếu không có sale, bạn có mua ${priciest.nameVi.toLowerCase()} tuần sau không?` : 'Nếu không có sale, bạn có mua giỏ này tuần sau không?', optionsVi: ['Có, mình cần thật', 'Chắc là không'] },
      { questionVi: f.dueT1 > 0 ? `Tháng sau bạn sẽ trả ${formatVnd(f.dueT1)} bằng khoản nào?` : 'Tháng sau bạn sẽ trả khoản này bằng tiền nào?', optionsVi: ['Trợ cấp tháng sau', 'Mình chưa nghĩ tới'] },
      { questionVi: `Bỏ bớt món nào thì giỏ vừa ${formatVnd(f.saleBudgetCap)}?`, optionsVi: f.items.length >= 2 ? [`Bỏ ${priciest.nameVi.toLowerCase()}`.slice(0, 60), 'Giữ nguyên'] : ['Bỏ món này', 'Giữ nguyên'] },
    ],
    gentleSuggestionVi: f.overBudget && cheapest && priciest && cheapest !== priciest
      ? `Mình gợi ý giữ ${cheapest.nameVi.toLowerCase()}, để ${priciest.nameVi.toLowerCase()} vào danh sách chờ đến kỳ trợ cấp sau.`.slice(0, 200)
      : f.firstZeroDate ? `Nếu mua, ví có thể chạm 0đ từ ngày ${formatDayMonth(f.firstZeroDate)}. Bạn cân nhắc thêm nhé.` : 'Bạn cứ bình tĩnh, mua những gì thật sự cần nhé.',
  };
}

/** Giỏ mặc định của demo (3 món đầu, 1 kỳ) → dùng văn đã duyệt trong mockData. */
export function saleCurated(items: CartItem[], installmentMonths: number): SaleAi | null {
  const skus = items.map((i) => `${i.sku}x${i.qty}`).sort().join(',');
  const def = [...DEFAULT_CART_SKUS].map((s) => `${s}x1`).sort().join(',');
  if (skus !== def || installmentMonths !== 1) return null;
  const { ai } = mockAnalyzeSale;
  return { extraction: null, ...ai, coolingQuestions: ai.coolingQuestions.map(({ questionVi, optionsVi }) => ({ questionVi, optionsVi })) };
}
