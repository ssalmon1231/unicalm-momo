-- 0005_keep_self_profile.sql
alter table public.student_profiles add column if not exists consent_at timestamptz;

create or replace function public.reset_demo_session(p_session uuid, p_seed jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
begin
  insert into demo_sessions(id) values (p_session)
    on conflict (id) do update set seeded_at = now(), last_seen_at = now(),
      demo_clock = '2026-12-11 23:58:00+07';

…  insert into risk_alerts
    select * from jsonb_populate_recordset(null::risk_alerts, p_seed->'alerts');
  return p_session;
end $$;
