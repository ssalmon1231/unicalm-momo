import type { CoolingQuestion } from '@/types';

/** Câu hỏi dự phòng khi AI chưa trả về (hoặc lỗi). Không chứa con số. */
export const FALLBACK_QUESTIONS: [CoolingQuestion, CoolingQuestion, CoolingQuestion] = [
  { id: 'q1', questionVi: 'Nếu không có sale, tuần sau bạn có còn muốn mua giỏ này không?', optionsVi: ['Có, mình cần thật', 'Chắc là không'] },
  { id: 'q2', questionVi: 'Tháng sau bạn sẽ trả hóa đơn này bằng khoản nào?', optionsVi: ['Trợ cấp tháng sau', 'Mình chưa nghĩ tới'] },
  { id: 'q3', questionVi: 'Có món nào bạn bỏ ra được để giỏ vừa ngân sách không?', optionsVi: ['Có, bỏ bớt được', 'Giữ nguyên'] },
];
