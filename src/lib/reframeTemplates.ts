/**
 * CÂU QUY ĐỔI tất định (không qua Gemini). Chủ file: Người 2.
 * Ví dụ: "950.000đ = 27 bữa cơm sinh viên".
 */
import type { DominoResult, MealEquivalent, VND } from '@/types';

/** 950000 → '950.000đ'; số âm → '−530.000đ'. */
export function formatVnd(n: VND): string {
  const s = Math.abs(Math.trunc(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '−' : ''}${s}đ`;
}
/** '2027-01-20' → '20/01'. */
export function formatDayMonth(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export function buildReframes(meal: MealEquivalent, domino: DominoResult): string[] {
  const out: string[] = [];
  if (meal.meals > 0) out.push(`${formatVnd(meal.amount)} = ${meal.meals} bữa cơm sinh viên`);
  if (meal.days > 0) out.push(`${formatVnd(meal.amount)} = ${meal.days} ngày ăn`);
  if (domino.firstZeroBalance) out.push(`Chạm mốc 0đ từ ngày ${formatDayMonth(domino.firstZeroBalance.date)}`);
  const fee = domino.withPurchase.totalRolloverCost;
  if (fee > 0) out.push(`Phí gối đầu dự kiến ${formatVnd(fee)}`);
  return out;
}
