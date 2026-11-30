/**
 * LUẬT CHỐNG LỪA ĐẢO tất định. Chủ file: Người 2.
 * Điểm cuối = max(điểm luật, điểm AI). Luật luôn chạy, kể cả khi ép fallback.
 */
import type { ScanScamResponse, Severity } from '@/types';

export interface ScamRule {
  id: string; labelVi: string; pattern: RegExp; weight: number; severity: Severity;
  tacticVi: string; types: ScanScamResponse['scamType'][];
}

/** Bỏ dấu tiếng Việt để so khớp không phụ thuộc cách gõ. */
export function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

export const SCAM_RULES: ScamRule[] = [
  { id: 'dao-han', labelVi: 'đáo hạn', pattern: /dao han/, weight: 40, severity: 'CRITICAL',
    tacticVi: 'Dịch vụ "đáo hạn" Ví trả sau là hình thức rút tiền trái phép', types: ['BNPL_CASHOUT'] },
  { id: 'rut-tien-tra-sau', labelVi: 'rút tiền Ví trả sau', pattern: /rut tien.{0,20}(vi )?tra sau|tra sau.{0,20}rut tien/, weight: 40, severity: 'CRITICAL',
    tacticVi: 'Rút tiền mặt từ hạn mức trả sau là dịch vụ trái phép', types: ['BNPL_CASHOUT'] },
  { id: 'otp', labelVi: 'OTP', pattern: /\botp\b|ma xac (nhan|thuc)/, weight: 35, severity: 'CRITICAL',
    tacticVi: 'Xin OTP để chiếm quyền tài khoản', types: ['FAKE_SHIPPER', 'BNPL_CASHOUT', 'PHISHING_LINK', 'ZERO_DONG_VOUCHER'] },
  { id: 'voucher-0d', labelVi: 'voucher 0đ', pattern: /voucher 0 ?d|0 ?d.{0,10}voucher|hoan tien/, weight: 25, severity: 'HIGH',
    tacticVi: 'Mồi nhử voucher 0đ, hoàn tiền để bạn bấm link', types: ['ZERO_DONG_VOUCHER', 'FAKE_SHIPPER'] },
  { id: 'cod-loi', labelVi: 'đơn hàng lỗi COD', pattern: /loi cod|khong giao duoc|don hang.{0,30}(loi|huy)/, weight: 25, severity: 'HIGH',
    tacticVi: 'Mạo danh shop/shipper đúng dịp sale', types: ['FAKE_SHIPPER'] },
  { id: 'link-rut-gon', labelVi: 'link rút gọn', pattern: /\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|shorturl\.at|rb\.gy|is\.gd)\//, weight: 25, severity: 'HIGH',
    tacticVi: 'Link rút gọn che tên miền thật', types: ['PHISHING_LINK', 'FAKE_SHIPPER'] },
  { id: 'ten-mien-nhai', labelVi: 'tên miền nhái', pattern: /\b(m0mo|momo-?(vn|hotro|support|khuyenmai)|momovn|mommo)\.[a-z]{2,}/, weight: 35, severity: 'CRITICAL',
    tacticVi: 'Tên miền nhái thương hiệu ví để lấy thông tin', types: ['PHISHING_LINK'] },
  { id: 'gap-gap', labelVi: 'hối thúc thời gian', pattern: /trong \d+ phut|qua han|ngay lap tuc|gap/, weight: 10, severity: 'MEDIUM',
    tacticVi: 'Hối thúc để bạn không kịp suy nghĩ', types: ['OTHER'] },
  { id: 'khong-gap-mat', labelVi: 'không cần gặp mặt', pattern: /khong can gap mat|uy tin 100/, weight: 10, severity: 'MEDIUM',
    tacticVi: 'Cam kết "uy tín" không kiểm chứng được', types: ['BNPL_CASHOUT'] },
];

export interface RuleResult { score: number; hits: ScamRule[]; scamType: ScanScamResponse['scamType'] }

export function runScamRules(text: string): RuleResult {
  const norm = stripDiacritics(text);
  const hits = SCAM_RULES.filter((r) => r.pattern.test(norm));
  const score = Math.min(100, hits.reduce((s, r) => s + r.weight, 0));
  // Loại lừa đảo = loại được nhiều luật nặng nhất bỏ phiếu.
  const votes = new Map<ScanScamResponse['scamType'], number>();
  for (const h of hits) for (const t of h.types) votes.set(t, (votes.get(t) ?? 0) + h.weight / h.types.length);
  let scamType: ScanScamResponse['scamType'] = hits.length ? 'OTHER' : 'NONE';
  let best = 0;
  for (const [t, v] of votes) if (t !== 'OTHER' && v > best) { best = v; scamType = t; }
  return { score, hits, scamType };
}

export function verdictFor(score: number): ScanScamResponse['verdict'] {
  return score >= 70 ? 'SCAM' : score >= 35 ? 'SUSPICIOUS' : 'LIKELY_SAFE';
}

/** Đoạn trích gần nhất trong văn bản gốc cho mỗi luật trúng (để làm redFlag fallback). */
export function quoteFor(text: string, rule: ScamRule): string {
  const norm = stripDiacritics(text);
  const m = rule.pattern.exec(norm);
  if (!m || norm.length !== text.length) return rule.labelVi;
  // Mở rộng tới ranh giới câu.
  let start = m.index;
  let end = m.index + m[0].length;
  while (start > 0 && !/[.!?\n]/.test(text[start - 1]) && m.index - start < 60) start--;
  while (end < text.length && !/[.!?\n]/.test(text[end]) && end - m.index < 80) end++;
  return text.slice(start, end).trim();
}
