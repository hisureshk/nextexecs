-- NextExecs Release 1: people, private company cohorts, sessions, attendance, progress,
-- deliverable links and certificates of completion. Safe to run more than once.
--
-- Access in brief (row-level security):
--   admins (NextExecs staff)     everything, and the audit log
--   faculty                      only the cohorts they are members of with role 'faculty'
--   participants and sponsors    their own cohorts' schedule, roster and deliverable links;
--                                their own progress, checks and certificates
--   anyone                       verify a certificate by its code (name, programme, dates only)
-- Client documents never live here: deliverables are links to the client's own files.

create extension if not exists pgcrypto with schema extensions;

-- ─── People ─────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  job_title   text not null default '' check (char_length(job_title) <= 120),
  is_admin    boolean not null default false,
  is_faculty  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;
drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.handle_user_email_change();

-- People who signed in before this migration ran have no profile yet: add them.
insert into public.profiles (id, email, full_name)
select u.id, coalesce(u.email, ''), left(coalesce(u.raw_user_meta_data ->> 'full_name', ''), 120)
from auth.users u
on conflict (id) do nothing;

-- ─── Organisations and cohorts ──────────────────────────────────────────────
create table if not exists public.organisations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 160),
  created_at  timestamptz not null default now()
);
alter table public.organisations enable row level security;

create table if not exists public.cohorts (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations (id) on delete restrict,
  name             text not null check (char_length(name) between 1 and 160),
  format           text not null check (format in ('workshop', 'cohort')),
  starts_on        date not null,
  ends_on          date not null,
  -- The "law as of" date of the material delivered to this cohort (kept for the record).
  law_as_of        date not null,
  status           text not null default 'planned' check (status in ('planned', 'running', 'completed', 'cancelled')),
  created_at       timestamptz not null default now(),
  check (ends_on >= starts_on)
);
alter table public.cohorts enable row level security;

create table if not exists public.cohort_members (
  cohort_id   uuid not null references public.cohorts (id) on delete cascade,
  person_id   uuid not null references public.profiles (id) on delete cascade,
  role        text not null check (role in ('participant', 'sponsor', 'faculty')),
  team        text not null default '' check (char_length(team) <= 80),
  -- Faculty see a participant's knowledge-check results only with the participant's consent.
  share_checks boolean not null default false,
  added_at    timestamptz not null default now(),
  primary key (cohort_id, person_id)
);
alter table public.cohort_members enable row level security;
create index if not exists cohort_members_person on public.cohort_members (person_id);

create table if not exists public.sessions (
  id           uuid primary key default gen_random_uuid(),
  cohort_id    uuid not null references public.cohorts (id) on delete cascade,
  module_id    text check (module_id ~ '^m[1-6]$'),
  title        text not null check (char_length(title) between 1 and 160),
  starts_at    timestamptz not null,
  duration_min integer not null default 150 check (duration_min between 15 and 480),
  join_url     text check (join_url is null or join_url ~ '^https://'),
  created_at   timestamptz not null default now()
);
alter table public.sessions enable row level security;
create index if not exists sessions_cohort on public.sessions (cohort_id, starts_at);

create table if not exists public.attendance (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  person_id   uuid not null references public.profiles (id) on delete cascade,
  present     boolean not null,
  marked_by   uuid references public.profiles (id) on delete set null,
  marked_at   timestamptz not null default now(),
  primary key (session_id, person_id)
);
alter table public.attendance enable row level security;

-- ─── Learning progress ──────────────────────────────────────────────────────
create table if not exists public.lesson_progress (
  person_id  uuid not null references public.profiles (id) on delete cascade,
  lesson_id  text not null check (lesson_id ~ '^m[1-6]-[a-z0-9-]{1,40}$'),
  done_at    timestamptz not null default now(),
  primary key (person_id, lesson_id)
);
alter table public.lesson_progress enable row level security;

create table if not exists public.check_results (
  person_id     uuid not null references public.profiles (id) on delete cascade,
  module_id     text not null check (module_id ~ '^m[1-6]$'),
  score         integer not null check (score between 0 and 10),
  total         integer not null check (total between 1 and 10 and score <= total),
  submitted_at  timestamptz not null default now(),
  primary key (person_id, module_id)
);
alter table public.check_results enable row level security;

-- ─── Deliverables: links to the client's own files, never the files ─────────
create table if not exists public.deliverables (
  id               uuid primary key default gen_random_uuid(),
  cohort_id        uuid not null references public.cohorts (id) on delete cascade,
  module_id        text not null check (module_id ~ '^m[1-6]$'),
  team             text not null default '' check (char_length(team) <= 80),
  url              text not null check (url ~ '^https://' and char_length(url) <= 1000),
  status           text not null default 'submitted' check (status in ('submitted', 'commented', 'accepted')),
  faculty_comment  text not null default '' check (char_length(faculty_comment) <= 4000),
  submitted_by     uuid references public.profiles (id) on delete set null,
  updated_at       timestamptz not null default now(),
  unique (cohort_id, module_id, team)
);
alter table public.deliverables enable row level security;

-- ─── Certificates of completion ─────────────────────────────────────────────
create table if not exists public.certificates (
  id              text primary key check (id ~ '^NX-[A-Z0-9]{5}-[A-Z0-9]{5}$'),
  person_id       uuid not null references public.profiles (id) on delete cascade,
  cohort_id       uuid not null references public.cohorts (id) on delete restrict,
  name_shown      text not null check (char_length(name_shown) between 1 and 120),
  programme       text not null check (programme in ('workshop', 'cohort')),
  dates_text      text not null check (char_length(dates_text) <= 80),
  issued_at       timestamptz not null default now(),
  issued_by       uuid references public.profiles (id) on delete set null,
  revoked_at      timestamptz,
  revoked_reason  text check (char_length(revoked_reason) <= 400),
  unique (person_id, cohort_id)
);
alter table public.certificates enable row level security;

-- ─── Audit log of staff actions ─────────────────────────────────────────────
create table if not exists public.audit_log (
  id       bigint generated always as identity primary key,
  actor    uuid,
  action   text not null,
  target   text not null default '',
  details  jsonb not null default '{}'::jsonb,
  at       timestamptz not null default now()
);
alter table public.audit_log enable row level security;

-- ─── Helpers (SECURITY DEFINER avoids recursive policy checks) ──────────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.member_role(p_cohort uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.cohort_members where cohort_id = p_cohort and person_id = auth.uid();
$$;

create or replace function public.teaches(p_cohort uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or coalesce(public.member_role(p_cohort) = 'faculty', false);
$$;

create or replace function public.in_cohort(p_cohort uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.member_role(p_cohort) is not null;
$$;

-- True when the signed-in user teaches a cohort that the given person belongs to.
create or replace function public.teaches_person(p_person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.cohort_members f join public.cohort_members m on m.cohort_id = f.cohort_id
    where f.person_id = auth.uid() and f.role = 'faculty' and m.person_id = p_person);
$$;

create or replace function public.shares_cohort(p_person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cohort_members a join public.cohort_members b on b.cohort_id = a.cohort_id
    where a.person_id = auth.uid() and b.person_id = p_person);
$$;

create or replace function public.audit(p_action text, p_target text, p_details jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_log (actor, action, target, details) values (auth.uid(), p_action, coalesce(p_target, ''), coalesce(p_details, '{}'::jsonb));
$$;

-- ─── Policies ───────────────────────────────────────────────────────────────
revoke all on public.profiles, public.organisations, public.cohorts, public.cohort_members, public.sessions,
  public.attendance, public.lesson_progress, public.check_results, public.deliverables, public.certificates,
  public.audit_log from anon, authenticated;

-- People: yourself, classmates in your cohorts (name and title only matter), and admins.
grant select on public.profiles to authenticated;
grant update (full_name, job_title, updated_at) on public.profiles to authenticated;
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.shares_cohort(id));
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select, insert, update on public.organisations to authenticated;
drop policy if exists "organisations read" on public.organisations;
create policy "organisations read" on public.organisations for select to authenticated
  using (public.is_admin() or exists (select 1 from public.cohorts c where c.organisation_id = organisations.id and public.in_cohort(c.id)));
drop policy if exists "organisations admin write" on public.organisations;
create policy "organisations admin write" on public.organisations for insert to authenticated with check (public.is_admin());
drop policy if exists "organisations admin update" on public.organisations;
create policy "organisations admin update" on public.organisations for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update on public.cohorts to authenticated;
drop policy if exists "cohorts read" on public.cohorts;
create policy "cohorts read" on public.cohorts for select to authenticated using (public.in_cohort(id));
drop policy if exists "cohorts admin insert" on public.cohorts;
create policy "cohorts admin insert" on public.cohorts for insert to authenticated with check (public.is_admin());
drop policy if exists "cohorts admin update" on public.cohorts;
create policy "cohorts admin update" on public.cohorts for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Members are added by the server's invite route (service role) or an admin. Participants may only
-- change their own consent flag.
grant select on public.cohort_members to authenticated;
grant update (share_checks) on public.cohort_members to authenticated;
drop policy if exists "members read" on public.cohort_members;
create policy "members read" on public.cohort_members for select to authenticated using (public.in_cohort(cohort_id));
drop policy if exists "members update own consent" on public.cohort_members;
create policy "members update own consent" on public.cohort_members for update to authenticated
  using (person_id = auth.uid()) with check (person_id = auth.uid());

grant select, insert, update, delete on public.sessions to authenticated;
drop policy if exists "sessions read" on public.sessions;
create policy "sessions read" on public.sessions for select to authenticated using (public.in_cohort(cohort_id));
drop policy if exists "sessions faculty insert" on public.sessions;
create policy "sessions faculty insert" on public.sessions for insert to authenticated with check (public.teaches(cohort_id));
drop policy if exists "sessions faculty update" on public.sessions;
create policy "sessions faculty update" on public.sessions for update to authenticated using (public.teaches(cohort_id)) with check (public.teaches(cohort_id));
drop policy if exists "sessions faculty delete" on public.sessions;
create policy "sessions faculty delete" on public.sessions for delete to authenticated using (public.teaches(cohort_id));

-- Attendance is written through mark_attendance(); people read their own, faculty their cohorts'.
grant select on public.attendance to authenticated;
drop policy if exists "attendance read" on public.attendance;
create policy "attendance read" on public.attendance for select to authenticated
  using (person_id = auth.uid() or exists (select 1 from public.sessions s where s.id = session_id and public.teaches(s.cohort_id)));

grant select, insert, delete on public.lesson_progress to authenticated;
drop policy if exists "progress own" on public.lesson_progress;
create policy "progress own" on public.lesson_progress for all to authenticated
  using (person_id = auth.uid()) with check (person_id = auth.uid());
drop policy if exists "progress faculty read" on public.lesson_progress;
create policy "progress faculty read" on public.lesson_progress for select to authenticated using (public.teaches_person(person_id));

grant select, insert, update on public.check_results to authenticated;
drop policy if exists "checks own" on public.check_results;
create policy "checks own" on public.check_results for all to authenticated
  using (person_id = auth.uid()) with check (person_id = auth.uid());
-- Faculty see results only where the participant has agreed to share them in that cohort.
drop policy if exists "checks faculty with consent" on public.check_results;
create policy "checks faculty with consent" on public.check_results for select to authenticated using (
  public.is_admin() or exists (
    select 1 from public.cohort_members m where m.person_id = check_results.person_id and m.share_checks and public.teaches(m.cohort_id)));

grant select on public.deliverables to authenticated;
drop policy if exists "deliverables read" on public.deliverables;
create policy "deliverables read" on public.deliverables for select to authenticated using (public.in_cohort(cohort_id));

grant select on public.certificates to authenticated;
drop policy if exists "certificates read" on public.certificates;
create policy "certificates read" on public.certificates for select to authenticated
  using (person_id = auth.uid() or public.teaches(cohort_id));

grant select on public.audit_log to authenticated;
drop policy if exists "audit admin read" on public.audit_log;
create policy "audit admin read" on public.audit_log for select to authenticated using (public.is_admin());

-- ─── Functions ──────────────────────────────────────────────────────────────

-- Faculty mark attendance for a session.
create or replace function public.mark_attendance(p_session uuid, p_person uuid, p_present boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select cohort_id into c from public.sessions where id = p_session;
  if c is null or not public.teaches(c) then raise exception 'Not allowed'; end if;
  if not exists (select 1 from public.cohort_members where cohort_id = c and person_id = p_person and role = 'participant') then
    raise exception 'Not a participant in this cohort';
  end if;
  insert into public.attendance (session_id, person_id, present, marked_by, marked_at)
  values (p_session, p_person, p_present, auth.uid(), now())
  on conflict (session_id, person_id) do update set present = excluded.present, marked_by = excluded.marked_by, marked_at = now();
  perform public.audit('attendance.mark', p_session::text, jsonb_build_object('person', p_person, 'present', p_present));
end;
$$;

-- A participant submits (or updates) their team's link for a module.
create or replace function public.submit_deliverable(p_cohort uuid, p_module text, p_url text) returns public.deliverables
language plpgsql security definer set search_path = public as $$
declare t text; d public.deliverables;
begin
  select team into t from public.cohort_members where cohort_id = p_cohort and person_id = auth.uid() and role = 'participant';
  if t is null then raise exception 'Only participants of this cohort can submit'; end if;
  if p_url !~ '^https://' or char_length(p_url) > 1000 then raise exception 'Use an https:// link to your own organisation''s file'; end if;
  insert into public.deliverables (cohort_id, module_id, team, url, status, submitted_by, updated_at)
  values (p_cohort, p_module, t, p_url, 'submitted', auth.uid(), now())
  on conflict (cohort_id, module_id, team) do update set url = excluded.url, submitted_by = excluded.submitted_by, updated_at = now(),
    status = case when public.deliverables.status = 'accepted' then 'accepted' else 'submitted' end
  returning * into d;
  return d;
end;
$$;

-- Faculty comment on, or accept, a deliverable.
create or replace function public.review_deliverable(p_id uuid, p_status text, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select cohort_id into c from public.deliverables where id = p_id;
  if c is null or not public.teaches(c) then raise exception 'Not allowed'; end if;
  if p_status not in ('commented', 'accepted') then raise exception 'Bad status'; end if;
  update public.deliverables set status = p_status, faculty_comment = left(coalesce(p_comment, ''), 4000), updated_at = now() where id = p_id;
  perform public.audit('deliverable.review', p_id::text, jsonb_build_object('status', p_status));
end;
$$;

-- Completion rule (curriculum): a six-week cohort needs attendance at all but at most one live
-- session and the team's deliverable for every module that had a session; a workshop needs attendance.
create or replace function public.completion_status(p_cohort uuid, p_person uuid)
returns table (sessions_total int, sessions_attended int, deliverables_due int, deliverables_in int, eligible boolean)
language plpgsql stable security definer set search_path = public as $$
declare fmt text; t text;
begin
  if not (p_person = auth.uid() or public.teaches(p_cohort)) then raise exception 'Not allowed'; end if;
  select format into fmt from public.cohorts where id = p_cohort;
  select team into t from public.cohort_members where cohort_id = p_cohort and person_id = p_person and role = 'participant';
  select count(*) into sessions_total from public.sessions where cohort_id = p_cohort and starts_at < now();
  select count(*) into sessions_attended from public.attendance a join public.sessions s on s.id = a.session_id
    where s.cohort_id = p_cohort and a.person_id = p_person and a.present;
  if fmt = 'cohort' then
    select count(distinct module_id) into deliverables_due from public.sessions where cohort_id = p_cohort and module_id is not null;
    select count(*) into deliverables_in from public.deliverables where cohort_id = p_cohort and team = coalesce(t, '') and module_id in
      (select module_id from public.sessions where cohort_id = p_cohort and module_id is not null);
    eligible := t is not null and sessions_total > 0 and sessions_attended >= greatest(sessions_total - 1, 1) and deliverables_in >= deliverables_due;
  else
    deliverables_due := 0; deliverables_in := 0;
    eligible := t is not null and sessions_attended >= 1;
  end if;
  return next;
end;
$$;

create or replace function public.new_certificate_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(10); out text := 'NX-'; i int;
begin
  for i in 0..9 loop
    if i = 5 then out := out || '-'; end if;
    out := out || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return out;
end;
$$;

-- Faculty issue a certificate of completion once the completion rule is met.
create or replace function public.issue_certificate(p_cohort uuid, p_person uuid, p_name text) returns public.certificates
language plpgsql security definer set search_path = public as $$
declare st record; co public.cohorts; c public.certificates; code text; tries int := 0;
begin
  if not public.teaches(p_cohort) then raise exception 'Not allowed'; end if;
  select * into st from public.completion_status(p_cohort, p_person);
  if not st.eligible then raise exception 'Completion rule not met yet'; end if;
  select * into co from public.cohorts where id = p_cohort;
  select * into c from public.certificates where person_id = p_person and cohort_id = p_cohort;
  if found then
    update public.certificates set name_shown = left(trim(p_name), 120), revoked_at = null, revoked_reason = null where id = c.id returning * into c;
  else
    loop
      code := public.new_certificate_code();
      begin
        insert into public.certificates (id, person_id, cohort_id, name_shown, programme, dates_text, issued_by)
        values (code, p_person, p_cohort, left(trim(p_name), 120), co.format,
          case when co.starts_on = co.ends_on then to_char(co.starts_on, 'FMDD FMMonth YYYY')
               else to_char(co.starts_on, 'FMDD FMMonth YYYY') || ' to ' || to_char(co.ends_on, 'FMDD FMMonth YYYY') end,
          auth.uid())
        returning * into c;
        exit;
      exception when unique_violation then
        tries := tries + 1; if tries > 5 then raise; end if;
      end;
    end loop;
  end if;
  perform public.audit('certificate.issue', c.id, jsonb_build_object('person', p_person, 'cohort', p_cohort));
  return c;
end;
$$;

create or replace function public.revoke_certificate(p_code text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  update public.certificates set revoked_at = now(), revoked_reason = left(coalesce(p_reason, ''), 400) where id = upper(p_code);
  perform public.audit('certificate.revoke', upper(p_code), jsonb_build_object('reason', p_reason));
end;
$$;

-- Public verification: only what the certificate itself shows.
create or replace function public.verify_certificate(p_code text)
returns table (code text, name_shown text, programme text, dates_text text, issued_at timestamptz, revoked boolean)
language sql stable security definer set search_path = public as $$
  select id, name_shown, programme, dates_text, issued_at, revoked_at is not null
  from public.certificates where id = upper(p_code);
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.is_admin(), public.member_role(uuid), public.teaches(uuid), public.in_cohort(uuid),
  public.teaches_person(uuid), public.shares_cohort(uuid), public.mark_attendance(uuid, uuid, boolean),
  public.submit_deliverable(uuid, text, text), public.review_deliverable(uuid, text, text),
  public.completion_status(uuid, uuid), public.issue_certificate(uuid, uuid, text),
  public.revoke_certificate(text, text), public.verify_certificate(text) to authenticated;
grant execute on function public.verify_certificate(text) to anon;

-- After signing in once, make yourself an administrator (replace the email):
--   update public.profiles set is_admin = true where email = 'you@example.com';
