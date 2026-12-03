'use client';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

/** Giải thích dữ liệu (H4). Ngắn, rõ, tiếng Việt; mở từ ô đồng ý của form hồ sơ. */
export function PrivacyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="privacy-title">
      <div className="px-5 pb-6 pt-2">
        <h2 id="privacy-title" className="text-base font-bold text-slate-900">UniCalm giữ gì của bạn?</h2>

        <div className="calm-scroll mt-3 max-h-[55vh] space-y-3 overflow-y-auto pr-1 text-[13px] leading-relaxed text-slate-600">
          <section>
            <h3 className="font-semibold text-slate-800">Mình lưu gì</h3>
            <p>Những số bạn tự điền: tên gọi, trường và chỗ ở, tiền nhận mỗi tháng, tiền trọ, điện nước, tiền ăn, giá một bữa, hạn mức và số đang nợ. Nếu bạn dùng thêm, mình nhận ảnh giỏ hàng và tin nhắn bạn gửi để đọc giúp.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Để làm gì</h3>
            <p>Chỉ để tính xem tháng này bạn tiêu được bao nhiêu, tháng sau ra sao và nhắc bạn trước khi vượt mức. Chỉ trong cuộc thi MoMo Tech Contest, không dùng cho quảng cáo.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Giữ ở đâu, bao lâu</h3>
            <p>Trên Supabase (máy chủ Singapore) tới hết 11/12/2026. Ảnh bạn tải lên được gửi tới Google Gemini để đọc và <strong className="font-semibold text-slate-800">không được lưu lại</strong>.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Phần nào do AI làm</h3>
            <p>Đọc ảnh và viết lời nhắc là do Google Gemini. Mọi con số tiền, ngày, số bữa và điểm rủi ro do máy tính của UniCalm làm — AI không được tự bịa số.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Không bán, không cho ai</h3>
            <p>Mình không bán, cũng không đưa số của bạn cho bên nào khác ngoài mấy dịch vụ chạy app ở trên.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Xoá lúc nào cũng được</h3>
            <p>Bấm <strong className="font-semibold text-slate-800">“Xoá hồ sơ của mình”</strong> là toàn bộ số bạn khai, giao dịch và hoá đơn liên quan biến mất khỏi UniCalm.</p>
          </section>
          <section className="rounded-xl bg-amber-50 p-3 text-amber-900">
            <h3 className="font-semibold">Để an toàn</h3>
            <p>Nên dùng biệt danh. Đừng nhập số tài khoản, số CCCD, mật khẩu hay mã OTP vào bất kỳ ô nào.</p>
          </section>
        </div>

        <div className="mt-4">
          <Button variant="secondary" block onClick={onClose}>Rõ rồi</Button>
        </div>
      </div>
    </Modal>
  );
}
