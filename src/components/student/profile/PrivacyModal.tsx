'use client';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

/** Giải thích dữ liệu (H4). Ngắn, rõ, tiếng Việt; mở từ ô đồng ý của form hồ sơ. */
export function PrivacyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="privacy-title">
      <div className="px-5 pb-6 pt-2">
        <h2 id="privacy-title" className="text-base font-bold text-slate-900">UniCalm dùng dữ liệu của bạn thế nào?</h2>

        <div className="calm-scroll mt-3 max-h-[55vh] space-y-3 overflow-y-auto pr-1 text-[13px] leading-relaxed text-slate-600">
          <section>
            <h3 className="font-semibold text-slate-800">Thu những gì</h3>
            <p>Số liệu bạn tự nhập: tên gọi, trường / tình trạng, tiền nhận mỗi tháng, tiền trọ, điện nước, ăn uống, giá một bữa, hạn mức và dư nợ Ví trả sau. Nếu bạn dùng thêm, UniCalm nhận ảnh giỏ hàng và tin nhắn bạn tự gửi để kiểm tra.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Để làm gì</h3>
            <p>Chỉ để tính ngân sách an toàn, mô phỏng tháng sau và cảnh báo sớm — phục vụ cuộc thi MoMo Tech Contest. Không dùng cho quảng cáo hay bất kỳ mục đích nào khác.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Lưu ở đâu, bao lâu</h3>
            <p>Lưu trên Supabase (máy chủ Singapore) đến hết ngày 11/12/2026. Ảnh bạn tải lên được gửi tới Google Gemini để đọc và <strong className="font-semibold text-slate-800">không được lưu lại</strong>.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">AI là ai</h3>
            <p>Phần đọc ảnh và viết lời nhắc dùng Google Gemini. Mọi con số tiền, ngày, bữa ăn và điểm rủi ro do công cụ tính của UniCalm quyết định, không phải AI tự bịa.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Không bán, không chia sẻ</h3>
            <p>UniCalm không bán hoặc chia sẻ dữ liệu của bạn cho bên thứ ba ngoài các nhà cung cấp hạ tầng nói trên.</p>
          </section>
          <section>
            <h3 className="font-semibold text-slate-800">Bạn luôn xóa được</h3>
            <p>Bấm <strong className="font-semibold text-slate-800">“Xóa hồ sơ của tôi”</strong> trong trang hồ sơ là toàn bộ số liệu tự khai, giao dịch và hóa đơn liên quan bị xóa khỏi UniCalm.</p>
          </section>
          <section className="rounded-xl bg-amber-50 p-3 text-amber-900">
            <h3 className="font-semibold">Để an toàn</h3>
            <p>Nên dùng biệt danh. Đừng nhập số tài khoản, số CCCD, mật khẩu hay mã OTP vào bất kỳ ô nào.</p>
          </section>
        </div>

        <div className="mt-4">
          <Button variant="secondary" block onClick={onClose}>Đã hiểu</Button>
        </div>
      </div>
    </Modal>
  );
}
