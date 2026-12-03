-- UniCalm — 0005_keep_self_profile.sql. Chủ file: Tuấn. Chạy SAU 0001–0004, chạy lại nhiều lần không sao.
-- Hồ sơ người dùng tự tạo có seed_key = 'self' (tối đa 1 hồ sơ/phiên nhờ unique (session_id, seed_key)).
-- Nút "Nạp lại hồ sơ mẫu" (/api/demo/reset) chỉ nạp lại Linh/Khoa/Thu, KHÔNG xóa hồ sơ 'self'
-- cùng giao dịch, bill, cảnh báo, gói can thiệp của hồ sơ đó.

create or replace function public.reset_demo_session(p_session uuid, p_seed jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
begin
  insert into demo_sessions(id) values (p_session)
    on conflict (id) do update set seeded_at = now(), last_seen_at = now(),
      demo_clock = '2026-12-11 23:58:00+07';

  -- Chỉ dọn dữ liệu của hồ sơ mẫu (interventions cascade theo alert; transactions, bills, events cascade theo profile).
  delete from risk_alerts
   where session_id = p_session
     and student_id in (select id from student_profiles where session_id = p_session and seed_key <> 'self');
  delete from student_profiles where session_id = p_session and seed_key <> 'self';

  insert into student_profiles select * from jsonb_populate_recordset(null::student_profiles, p_seed->'profiles');
  insert into transactions     select * from jsonb_populate_recordset(null::transactions,     p_seed->'transactions');
  insert into bnpl_bills       select * from jsonb_populate_recordset(null::bnpl_bills,       p_seed->'bills');
  insert into risk_alerts      select * from jsonb_populate_recordset(null::risk_alerts,      p_seed->'alerts');
  return p_session;
end $$;

revoke all on function public.reset_demo_session(uuid, jsonb) from anon, authenticated;
grant execute on function public.reset_demo_session(uuid, jsonb) to service_role;

-- Đồng ý xử lý dữ liệu cá nhân (FAQ cuộc thi, Điều 11–12): ghi thời điểm người dùng tick đồng ý.
alter table public.student_profiles add column if not exists consent_at timestamptz;

-- Hồ sơ 'self' luôn is_primary = false (Linh vẫn là is_primary của phiên); điện thoại hiện hồ sơ 'self'
-- nhờ demo_sessions.selected_student_id (0004). Vì vậy không đụng index one_primary_student_per_session.

-- Truy vấn nhanh số người dùng thật (dùng cho HDSD / kiểm tra sau buổi chấm):
-- select count(*) from student_profiles where seed_key = 'self';

-- LƯU Ý: supabase/reset.sql xóa phiên có last_seen_at > 24h, sẽ xóa luôn hồ sơ thật của giám khảo.
-- Từ 2/12 đến hết đợt chấm KHÔNG chạy reset.sql. Nếu cần dọn, chỉ xóa phiên không có hồ sơ 'self':
-- delete from public.demo_sessions s where s.last_seen_at < now() - interval '24 hours'
--   and not exists (select 1 from public.student_profiles p where p.session_id = s.id and p.seed_key = 'self');
