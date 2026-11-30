// Fallback tất định cho /api/debt-exit.
import type { MicroCut, SpendCategory, VND } from '@/types';
import type { DebtExitAi } from '@/lib/schemas';
import { formatVnd } from '@/lib/reframeTemplates';

const TIPS: Partial<Record<SpendCategory, string>> = {
  ENTERTAINMENT: 'Tạm thay rạp phim bằng buổi xem phim cùng bạn cùng phòng.',
  SHOPPING: 'Cứ để món hàng nằm trong giỏ thêm 48 giờ rồi hãy quyết.',
  FOOD_DELIVERY: 'Gom đơn với bạn để chia phí giao, hoặc nấu thêm một bữa ở nhà.',
  OTHER: 'Ghi lại các khoản lặt vặt trong tuần để thấy chỗ có thể bớt.',
};

export function debtExitFallback(requiredCutPerDay: VND, microCuts: MicroCut[]): DebtExitAi {
  return {
    coachingMessageVi: requiredCutPerDay > 0
      ? `Bạn không cần cắt hết niềm vui, chỉ cần bớt khoảng ${formatVnd(requiredCutPerDay)} mỗi ngày đến kỳ trả tới.`
      : 'Kế hoạch của bạn đang ổn. Cứ giữ nhịp chi tiêu hiện tại là đủ.',
    microCutTipsVi: microCuts.slice(0, 4).map((c) => ({ category: c.category, tipVi: TIPS[c.category] ?? TIPS.OTHER! })),
  };
}
