// Fallback tất định cho /api/scan-scam: dựng từ luật scamRules.
import type { ScanScamResponse } from '@/types';
import type { ScamAi } from '@/lib/schemas';
import { quoteFor, type RuleResult, verdictFor } from '@/lib/scamRules';
import { mockScanScam } from '@/lib/mockData';
import { scamSamples } from '@/lib/seedData';

const NEXT_MOVES: Record<ScanScamResponse['scamType'], string[]> = {
  BNPL_CASHOUT: ['Xin OTP để đăng nhập tài khoản của bạn', 'Dùng hết hạn mức Ví trả sau mua hàng rồi bán lại', 'Biến mất, để lại khoản nợ đứng tên bạn'],
  FAKE_SHIPPER: ['Đưa bạn tới trang đăng nhập giả', 'Dùng OTP để thanh toán bằng ví của bạn'],
  ZERO_DONG_VOUCHER: ['Dụ bạn bấm link nhận voucher', 'Lấy thông tin đăng nhập và OTP của bạn'],
  PHISHING_LINK: ['Mở trang giả giống hệt ví điện tử', 'Thu mật khẩu, OTP rồi rút tiền trong ví'],
  OTHER: ['Hối thúc bạn làm theo trước khi kịp kiểm tra', 'Xin thêm thông tin cá nhân hoặc tiền'],
  NONE: ['Chưa thấy dấu hiệu bất thường rõ ràng', 'Vẫn nên kiểm tra người gửi trước khi làm theo'],
};

export function scamFallback(text: string, rules: RuleResult): ScamAi {
  const verdict = verdictFor(rules.score);
  const flags = rules.hits
    .slice()
    .sort((a, b) => b.weight - a.weight)
    .map((r) => ({ quoteVi: quoteFor(text, r).slice(0, 200) || r.labelVi, tacticVi: r.tacticVi, severity: r.severity }))
    .filter((f, i, all) => all.findIndex((g) => g.quoteVi === f.quoteVi) === i)
    .slice(0, 5);
  const cashout = rules.scamType === 'BNPL_CASHOUT';
  return {
    verdict, aiRiskScore: rules.score, scamType: rules.scamType,
    redFlags: flags.length ? flags : [{ quoteVi: text.slice(0, 120) || 'Nội dung', tacticVi: 'Chưa phát hiện chiêu thức quen thuộc', severity: 'LOW' }],
    nextMovesVi: NEXT_MOVES[rules.scamType],
    safeActionsVi: verdict === 'LIKELY_SAFE'
      ? ['Kiểm tra người gửi qua kênh chính thức', 'Không cung cấp OTP hay mật khẩu cho ai']
      : ['Không gửi OTP, không bấm link', 'Chặn và báo cáo người gửi', cashout ? 'Nếu đang kẹt tiền, xem lối thoát nợ an toàn' : 'Kiểm tra lại trong ứng dụng chính thức'],
    safeExit: cashout
      ? { titleVi: 'Kẹt tiền trả nợ? Có cách an toàn hơn', stepsVi: ['Xem kế hoạch Thoát nợ', 'Chia khoản nợ thành 3 kỳ miễn phí'] }
      : { titleVi: 'Thông tin thật luôn có trong ứng dụng', stepsVi: ['Mở ứng dụng chính thức để kiểm tra', 'Liên hệ CSKH qua kênh chính thức'] },
  };
}

/** 2 mẫu lừa đảo trong seed → văn đã duyệt trong mockData. */
export function scamCurated(text: string): ScamAi | null {
  const sample = scamSamples.find((s) => s.text.trim() === text.trim());
  if (!sample) return null;
  const m = mockScanScam[sample.id];
  return {
    verdict: m.verdict, aiRiskScore: m.riskScore, scamType: m.scamType, redFlags: m.redFlags,
    nextMovesVi: m.nextMovesVi, safeActionsVi: m.safeActionsVi, safeExit: { titleVi: m.safeExit.titleVi, stepsVi: m.safeExit.stepsVi },
  };
}
