// Nhớ tổng giỏ của mỗi lần phân tích (trong bộ nhớ instance) để tính savedAmount khi REDUCE.
const totals = new Map<string, number>();
export function rememberAnalysis(id: string, total: number) {
  totals.set(id, total);
  if (totals.size > 500) totals.delete(totals.keys().next().value as string);
}
export function analysisTotal(id: string): number | undefined { return totals.get(id); }
