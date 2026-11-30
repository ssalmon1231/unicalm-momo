-- UniCalm — 0003_realtime_sessions.sql. Chủ file: Tuấn.
-- Phát Realtime khi một phiên được reset (seeded_at đổi) để mọi tab đang mở cùng phiên nạp lại snapshot.
alter publication supabase_realtime add table public.demo_sessions;
