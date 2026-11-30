/** Định dạng hiển thị (Hào). Chỉ định dạng, không tính toán nghiệp vụ. */
import type { AccountState, AiSource, SpendCategory } from '@/types';

const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** 950000 → "950.000đ"; −530000 → "−530.000đ" (dấu trừ chuẩn U+2212). */
export function formatVnd(amount: number): string {
  const n = Math.round(amount);
  const body = `${nf.format(Math.abs(n))}đ`;
  return n < 0 ? `−${body}` : body;
}

/** "+70.000đ" / "−530.000đ" / "0đ" */
export function formatVndSigned(amount: number): string {
  return amount > 0 ? `+${formatVnd(amount)}` : formatVnd(amount);
}

/** '2027-01-20' → "20/01" (hoặc "20/01/2027" khi withYear) */
export function formatDateVi(iso: string, withYear = false): string {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
}

export const STATE_LABEL_VI: Record<AccountState, string> = {
  HEALTHY: 'Ổn định',
  AIRLOCK_WARNING: 'Cảnh báo ngân sách',
  ROLLOVER_RISK: 'Nguy cơ gối đầu',
  SOFT_LOCKED: 'Đang tạm khóa',
  DEBT_EXIT_MODE: 'Chế độ Thoát nợ',
};

export const CATEGORY_LABEL_VI: Record<SpendCategory, string> = {
  RENT: 'Tiền phòng',
  UTILITIES: 'Điện nước',
  FOOD_ESSENTIAL: 'Ăn uống thiết yếu',
  TRANSPORT: 'Đi lại',
  EDUCATION: 'Học tập',
  SHOPPING: 'Mua sắm',
  ENTERTAINMENT: 'Giải trí',
  FOOD_DELIVERY: 'Đồ ăn giao tận nơi',
  BNPL_REPAYMENT: 'Trả Ví trả sau',
  OTHER: 'Khác',
};

export const AI_SOURCE_LABEL_VI: Record<AiSource, string> = {
  gemini: 'AI trực tiếp',
  cache: 'Đã lưu',
  fallback: 'Chế độ dự phòng',
};

/** Nhãn trục gọn: 530000 → "530k", 1250000 → "1,25tr", −206500 → "−207k" */
export function formatVndShort(amount: number): string {
  const a = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  if (a >= 1_000_000) return `${sign}${(a / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}tr`;
  if (a >= 1_000) return `${sign}${Math.round(a / 1_000)}k`;
  return `${sign}${a}đ`;
}
