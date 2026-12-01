-- UniCalm — 0004_grants_selection.sql. Chủ file: Tuấn.
-- Chạy được nhiều lần (idempotent). Chạy SAU 0001–0003.

-- 1) Quyền cho project Supabase mới: thiếu các GRANT này thì anon/service_role bị 401/permission denied
--    dù đã có RLS policy (project mới không còn tự cấp quyền bảng trong schema public).
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
alter default privileges in schema public grant select on tables to anon, authenticated;

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ai_cache không có policy select → anon vẫn không đọc được (RLS chặn), GRANT ở trên không mở nó ra.

-- 2) Sinh viên đang hiển thị trên điện thoại của phiên (Workspace chọn → điện thoại ở mọi màn hình cùng phiên đổi theo).
--    Không đặt FK: reset_demo_session xóa/chèn lại hồ sơ với cùng id tất định, nên lựa chọn vẫn hợp lệ sau reset.
alter table public.demo_sessions add column if not exists selected_student_id uuid;

-- 3) Realtime: đảm bảo publication có đủ mọi bảng UI đang nghe (useDemoRealtime).
do $$
declare t text;
begin
  foreach t in array array['demo_sessions', 'student_profiles', 'transactions', 'risk_alerts', 'interventions'] loop
    if not exists (
      select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
