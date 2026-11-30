-- UniCalm — reset.sql: dọn dữ liệu demo (thủ công, trên Supabase Studio).
-- Mặc định chỉ xóa phiên không hoạt động > 24h (cascade sang mọi bảng nghiệp vụ).
-- Reset MỘT phiên từ app: dùng nút "Reset Demo Data" (gọi /api/demo/reset → reset_demo_session).

delete from public.demo_sessions where last_seen_at < now() - interval '24 hours';

-- Xóa SẠCH mọi phiên (trước ngày chấm, khi cần làm mới hoàn toàn). Bỏ comment để chạy:
-- delete from public.demo_sessions;
-- truncate public.ai_cache;
