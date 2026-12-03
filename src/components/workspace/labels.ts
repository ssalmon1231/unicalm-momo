// Nhãn tiếng Việt + định dạng cho Workspace (Tuấn).
import type { AccountState, AlertStatus, AlertType, Severity, SpendCategory } from '@/types';

export const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')}đ`;
export const pct = (x: number) => `${Math.round(x * 100)}%`;

export const ALERT_TYPE_VI: Record<AlertType, string> = {
  CHRONIC_ROLLOVER: 'Gối đầu kéo dài',
  SALE_VELOCITY_SPIKE: 'Mua dồn dập trong đêm sale',
  SCAM_EXPOSURE: 'Nguy cơ lừa đảo',
};

/**
 * Nhãn loại cảnh báo theo số liệu thật. Seed của Linh là cảnh báo *trước sale* (dùng hạn mức 39%,
 * DTI 30%, 0 tháng gối đầu) nhưng tạm mang alertType CHRONIC_ROLLOVER vì bảng risk_alerts chỉ cho
 * 3 loại → không gọi là "Gối đầu kéo dài". Chỉ gắn nhãn nợ/thu nhập cao khi DTI thật sự cao.
 */
export function alertTypeLabel(alert: {
  alertType: AlertType; metrics: { consecutiveRolloverMonths: number; dti: number };
}): string {
  if (alert.alertType === 'CHRONIC_ROLLOVER' && alert.metrics.consecutiveRolloverMonths === 0) {
    return alert.metrics.dti >= 0.4 ? 'Nợ cao so với thu nhập' : 'Chưa gối đầu, chỉ cần để ý';
  }
  return ALERT_TYPE_VI[alert.alertType];
}

export const SEVERITY_VI: Record<Severity, { label: string; className: string }> = {
  LOW: { label: 'Thấp', className: 'bg-slate-100 text-slate-700' },
  MEDIUM: { label: 'Trung bình', className: 'bg-amber-100 text-amber-800' },
  HIGH: { label: 'Cao', className: 'bg-orange-100 text-orange-800' },
  CRITICAL: { label: 'Nghiêm trọng', className: 'bg-red-100 text-red-800' },
};

export const ALERT_STATUS_VI: Record<AlertStatus, { label: string; className: string }> = {
  OPEN: { label: 'Mới', className: 'bg-pink-100 text-pink-800' },
  DRAFTED: { label: 'Đã soạn gói', className: 'bg-sky-100 text-sky-800' },
  RESOLVED: { label: 'Đã triển khai', className: 'bg-emerald-100 text-emerald-800' },
  DISMISSED: { label: 'Bỏ qua', className: 'bg-slate-100 text-slate-600' },
};

export const ACCOUNT_STATE_VI: Record<AccountState, string> = {
  HEALTHY: 'Khỏe mạnh',
  AIRLOCK_WARNING: 'Cảnh báo Airlock',
  ROLLOVER_RISK: 'Nguy cơ gối đầu',
  SOFT_LOCKED: 'Khóa mềm',
  DEBT_EXIT_MODE: 'Chế độ Thoát nợ',
};

export const CATEGORY_VI: Record<SpendCategory, string> = {
  RENT: 'Tiền trọ', UTILITIES: 'Điện nước', FOOD_ESSENTIAL: 'Ăn uống thiết yếu', TRANSPORT: 'Đi lại',
  EDUCATION: 'Học tập', SHOPPING: 'Mua sắm', ENTERTAINMENT: 'Giải trí', FOOD_DELIVERY: 'Giao đồ ăn',
  BNPL_REPAYMENT: 'Trả Ví trả sau', OTHER: 'Khác',
};
