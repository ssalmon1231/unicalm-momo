// Fallback tất định cho /api/risk-agent.
import type { InterventionPackage, RiskMetrics } from '@/types';
import type { RiskAgentAi } from '@/lib/schemas';
import { formatVnd } from '@/lib/reframeTemplates';

export function describePackageVi(p: InterventionPackage): string {
  const parts: string[] = [];
  if (p.installmentSplit) parts.push(`chia ${formatVnd(p.installmentSplit.principal)} thành ${p.installmentSplit.months} kỳ miễn phí, mỗi kỳ ${formatVnd(p.installmentSplit.monthlyAmount)}`);
  if (p.limitStep) parts.push(`giảm hạn mức từ ${formatVnd(p.limitStep.fromLimit)} xuống ${formatVnd(p.limitStep.toLimit)}`);
  if (p.airlock) parts.push(`siết ngân sách sale còn ${formatVnd(p.airlock.newSaleBudgetCap)}`);
  if (p.categorySoftLock) parts.push(`tạm khóa mua sắm, giải trí ${p.categorySoftLock.durationDays} ngày`);
  return parts.join(', ');
}

export function riskAgentFallback(fullName: string, m: RiskMetrics, pkgs: InterventionPackage[], chosenIndex: number): RiskAgentAi {
  const p = pkgs[chosenIndex];
  const first = fullName.split(' ').slice(-1)[0];
  const rationale = [
    m.projectedDeficitT1 > 0 ? `Thiếu hụt dự kiến tháng sau là ${formatVnd(m.projectedDeficitT1)}.` : `Điểm rủi ro mạn tính ${m.chronicScore}/100.`,
    m.chronicFlag ? `Tỷ lệ tái chi tiêu 72 giờ ${Math.round(m.respend72hRatio * 100)}%, vượt ngưỡng 70%.` : `Đã gối đầu ${m.consecutiveRolloverMonths} kỳ liên tiếp.`,
    `Gói đề xuất: ${describePackageVi(p)}.`,
  ];
  const studentMessage = p.installmentSplit
    ? `MoMo đã chia khoản ${formatVnd(p.installmentSplit.principal)} thành ${p.installmentSplit.months} kỳ, mỗi kỳ ${formatVnd(p.installmentSplit.monthlyAmount)}, miễn phí. Mục mua sắm tạm khóa ${p.categorySoftLock?.durationDays ?? 7} ngày để bạn dễ giữ kế hoạch.`
    : p.limitStep
      ? `MoMo tạm điều chỉnh hạn mức Ví trả sau của bạn về ${formatVnd(p.limitStep.toLimit)} và khóa mục mua sắm vài ngày để bạn trả nợ nhẹ nhàng hơn.`
      : `MoMo tạm siết ngân sách sale của bạn còn ${formatVnd(p.airlock?.newSaleBudgetCap ?? 0)} để tháng sau không bị hụt tiền.`;
  return {
    chosenIndex,
    narrativeVi: `${first} có điểm rủi ro ${m.chronicScore}/100. Engine đề xuất ${describePackageVi(p)} để chặn vòng gối đầu mà không cắt chi thiết yếu.`.slice(0, 500),
    rationaleVi: rationale.map((r) => r.slice(0, 200)),
    studentMessageVi: studentMessage.slice(0, 280),
    confidence: 0.7,
  };
}
