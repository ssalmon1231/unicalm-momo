# UniCalm — hướng dẫn cho Claude / AI coding agent

Đọc `AGENTS.md` (Next.js 16 có thay đổi so với kiến thức cũ: tra `node_modules/next/dist/docs/` trước khi viết code Next).

## Luật bắt buộc
- **Chỉ sửa file thuộc quyền của người đang làm** (bảng "Ai sở hữu file nào" trong README). Cần đổi file của người khác → dừng lại, nói với người dùng để nhắn chủ file.
- `src/types/index.ts` là hợp đồng chung (chủ: Người 2). Sau tag `contract-v1` chỉ được THÊM, không đổi tên/xóa; mọi thay đổi là PR riêng `contract/...`.
- UI chỉ gọi `apiClient.*` (src/lib/apiClient.ts) và `useDemo()` (src/components/providers/DemoProvider.tsx). Không gọi `fetch` hay Supabase trực tiếp trong component.
- **Mọi con số tiền/ngày/bữa/điểm do `src/lib/dominoEngine.ts` tính**, không bao giờ lấy từ Gemini.
- Mọi chữ hiển thị trên UI là tiếng Việt. Tiền là số nguyên VND, hiển thị dạng `950.000đ`.
- Không commit `.env*` (trừ `.env.example`) hay bất kỳ key nào.
- Không thêm dependency trong PR tính năng; cần thư viện mới → PR riêng `chore/deps-...` chỉ gồm package.json + package-lock.json (chủ: Người 3).

## Lệnh
- `npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build`
- Làm với dữ liệu giả: `NEXT_PUBLIC_USE_MOCKS=1` trong `.env.local`; thêm `?mockFail=<endpoint>` để thử trạng thái lỗi.

## Số liệu kiểm chứng (bảng A1, dùng làm test vàng)
D = 1.000.000đ · Cap = 350.000đ · giỏ 950.000đ (vượt 600.000đ) · cuối T +70.000đ · cuối T+1 −530.000đ (Due 1.250.000đ) · cuối T+2 −206.500đ (Due 856.500đ, phí gối đầu 26.500đ) · chạm 0đ ngày 20/01/2027 · 27 bữa = 13 ngày ăn.
