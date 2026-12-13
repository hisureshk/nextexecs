-- Access-control tests for 001_core.sql. Run against a throwaway database that has the stub in
-- supabase/tests/stub_auth.sql and the migrations applied (scripts/test-db.sh does all three).
-- Any failed check raises an exception, so psql -v ON_ERROR_STOP=1 exits non-zero.
\set ON_ERROR_STOP 1
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@nextexecs.test', '{"full_name":"Ada Admin"}'),
  ('00000000-0000-0000-0000-00000000000f', 'faculty@nextexecs.test', '{"full_name":"Fay Faculty"}'),
  ('00000000-0000-0000-0000-000000000001', 'p1@client.test', '{"full_name":"Pat One"}'),
  ('00000000-0000-0000-0000-000000000002', 'p2@client.test', '{"full_name":"Sam Two"}'),
  ('00000000-0000-0000-0000-000000000003', 'outsider@other.test', '{"full_name":"Olly Outsider"}');
update public.profiles set is_admin = true where email = 'admin@nextexecs.test';

-- Admin sets up an organisation, a six-week cohort, members and six past sessions.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.organisations (id, name) values ('10000000-0000-0000-0000-000000000001', 'Client Co');
insert into public.cohorts (id, organisation_id, name, format, starts_on, ends_on, law_as_of)
  values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Client Co cohort 1', 'cohort', '2026-10-01', '2026-11-05', '2026-12-13');
reset role;
-- Members are added by the server's invite route with the service role.
insert into public.cohort_members (cohort_id, person_id, role, team) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000f', 'faculty', ''),
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'participant', 'Team A'),
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'participant', 'Team A');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000f';
insert into public.sessions (id, cohort_id, module_id, title, starts_at, join_url)
select ('30000000-0000-0000-0000-00000000000' || i)::uuid, '20000000-0000-0000-0000-000000000001', 'm' || i, 'Week ' || i,
       timestamptz '2026-10-01 15:00+00' + (i - 1) * interval '7 days', 'https://zoom.example/j/' || i
from generate_series(1, 6) i;

-- Faculty cannot create cohorts.
do $$ begin
  begin
    insert into public.cohorts (organisation_id, name, format, starts_on, ends_on, law_as_of)
      values ('10000000-0000-0000-0000-000000000001', 'x', 'workshop', '2027-01-01', '2027-01-01', '2026-12-13');
    raise exception 'FAIL: faculty created a cohort';
  exception when insufficient_privilege then null; end;
end $$;

-- The outsider sees nothing of the cohort.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ begin
  if (select count(*) from public.cohorts) <> 0 then raise exception 'FAIL: outsider sees cohorts'; end if;
  if (select count(*) from public.sessions) <> 0 then raise exception 'FAIL: outsider sees sessions (and Zoom links)'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: outsider sees other people'; end if;
  begin
    perform public.submit_deliverable('20000000-0000-0000-0000-000000000001', 'm1', 'https://docs.example/x');
    raise exception 'FAIL: outsider submitted a deliverable';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
end $$;

-- Participant 1: sees the schedule and classmates, records progress and a check, submits links.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin
  if (select count(*) from public.sessions) <> 6 then raise exception 'FAIL: participant sees % sessions', (select count(*) from public.sessions); end if;
  if (select count(*) from public.profiles) <> 3 then raise exception 'FAIL: participant sees % profiles', (select count(*) from public.profiles); end if;
end $$;
insert into public.lesson_progress (person_id, lesson_id) values ('00000000-0000-0000-0000-000000000001', 'm1-video');
insert into public.check_results (person_id, module_id, score, total) values ('00000000-0000-0000-0000-000000000001', 'm1', 2, 3);
select public.submit_deliverable('20000000-0000-0000-0000-000000000001', 'm' || i, 'https://docs.client.test/d' || i) from generate_series(1, 6) i;
do $$ begin
  begin
    perform public.submit_deliverable('20000000-0000-0000-0000-000000000001', 'm1', 'http://insecure.test/x');
    raise exception 'FAIL: accepted a non-https link';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
  begin
    insert into public.lesson_progress (person_id, lesson_id) values ('00000000-0000-0000-0000-000000000002', 'm1-video');
    raise exception 'FAIL: wrote another person''s progress';
  exception when insufficient_privilege then null; end;
  begin
    update public.profiles set is_admin = true where id = auth.uid();
    raise exception 'FAIL: participant made themselves admin';
  exception when insufficient_privilege then null; end;
  begin
    perform public.mark_attendance('30000000-0000-0000-0000-000000000001', auth.uid(), true);
    raise exception 'FAIL: participant marked attendance';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
end $$;

-- Faculty: no check results without consent; marks attendance; certificate needs the completion rule.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000f';
do $$ begin
  if (select count(*) from public.check_results) <> 0 then raise exception 'FAIL: faculty sees checks without consent'; end if;
  if (select count(*) from public.lesson_progress) <> 1 then raise exception 'FAIL: faculty cannot see progress'; end if;
end $$;
select public.mark_attendance(('30000000-0000-0000-0000-00000000000' || i)::uuid, '00000000-0000-0000-0000-000000000001', i <> 3) from generate_series(1, 6) i;
select public.mark_attendance(('30000000-0000-0000-0000-00000000000' || i)::uuid, '00000000-0000-0000-0000-000000000002', i <= 4) from generate_series(1, 6) i;
do $$ declare c public.certificates; s record; begin
  select * into s from public.completion_status('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001');
  if not s.eligible or s.sessions_attended <> 5 or s.deliverables_in <> 6 then raise exception 'FAIL: completion status %', row_to_json(s); end if;
  c := public.issue_certificate('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Pat One');
  if c.id !~ '^NX-[A-Z0-9]{5}-[A-Z0-9]{5}$' or c.dates_text <> '1 October 2026 to 5 November 2026' then raise exception 'FAIL: certificate %', row_to_json(c); end if;
  begin
    perform public.issue_certificate('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Sam Two');
    raise exception 'FAIL: issued a certificate to someone who missed two sessions';
  exception when raise_exception then if sqlerrm like 'FAIL%' then raise; end if; end;
end $$;

-- Participant 1 shares check results; faculty can now see them.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
update public.cohort_members set share_checks = true where person_id = auth.uid();
do $$ begin
  begin
    update public.cohort_members set role = 'faculty' where person_id = auth.uid();
    raise exception 'FAIL: participant changed their role';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000f';
do $$ begin
  if (select count(*) from public.check_results) <> 1 then raise exception 'FAIL: faculty cannot see shared checks'; end if;
end $$;

-- Anyone can verify, and sees only the certificate's own fields.
set local role anon;
do $$ declare v record; code text; begin
  select id into code from public.certificates limit 1;  -- anon has no table access, so this must return nothing
  if code is not null then raise exception 'FAIL: anon reads certificates table'; end if;
exception when insufficient_privilege then null;
end $$;
reset role;
do $$ declare code text; v record; begin
  select id into code from public.certificates;
  set local role anon;
  select * into v from public.verify_certificate(lower(code));
  if v.name_shown <> 'Pat One' or v.revoked then raise exception 'FAIL: verify %', row_to_json(v); end if;
  reset role;
end $$;

-- Staff actions were logged.
do $$ begin
  if (select count(*) from public.audit_log where action = 'certificate.issue') <> 1 then raise exception 'FAIL: audit log'; end if;
end $$;

rollback;
\echo 'RLS tests passed'
