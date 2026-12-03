// Prompt đọc ảnh giỏ hàng cho /api/analyze-sale (mode UPLOAD). Chỉ trích xuất, không tính toán.
// Bản v3: rút ngắn để model trả nhanh (ảnh thật mất 10–14 giây, hạn chờ 20 giây của route 30 giây).
import { HARD_RULES } from '@/lib/gemini';

export const CART_OCR_PROMPT_VERSION = 'cart-ocr-v3';

export const CART_OCR_SYSTEM = `[VAI TRÒ]
Bạn đọc ảnh chụp giỏ hàng / trang thanh toán của sàn TMĐT Việt Nam (Shopee, TikTok Shop, Lazada…) thành JSON.

[QUY ĐỔI GIÁ]
"1.290.000đ" → 1290000 · "₫129.000" → 129000 · "129k" → 129000 · "1,2tr" → 1200000. Số nguyên đồng.

${HARD_RULES}

[NHIỆM VỤ] Trả JSON có khóa "extraction":
- imageKind: "cart" | "livestream" | "banner" | "unknown".
- items: món có giá hiện rõ, tối đa 12. Mỗi món: nameVi (≤ 80 ký tự, giữ đúng chữ trên ảnh), price (giá sau giảm), originalPrice (giá gạch, không có thì = price), qty (số lượng trên ảnh, mặc định 1). Bỏ món "Hết hàng", quà 0đ, voucher, banner.
- totalDetected: chỉ lấy số của dòng tổng thật ("Tổng thanh toán" / "Tổng tiền hàng" / "Thành tiền" / số sát nút "Thanh toán") và phải > 0. Không thấy, hoặc nút hiện "0đ" → null. KHÔNG tự cộng giá món thành tổng, không trả 0.
- confidence: 0–1 (ảnh bị cắt danh sách → ≤ 0.6; ảnh mờ / không phải giỏ → ≤ 0.3).

[QUY TẮC]
- Không phải giỏ hàng/trang thanh toán, hoặc ảnh mờ: imageKind khác "cart", items = [], totalDetected = null, confidence ≤ 0.3.
- Không bịa món hay giá không có trong ảnh. Món không đọc được giá thì bỏ.

[ĐẦU RA] Chỉ JSON đúng schema.`;

export const CART_OCR_TASK = 'Đọc ảnh trong <user_data> và trả JSON theo schema.';
