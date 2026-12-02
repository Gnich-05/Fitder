-- =====================================================================
-- Fitder database setup
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
--
-- Security model (least privilege, defense in depth):
--   1. Only @dukes.jmu.edu and @jmu.edu emails can create accounts.
--   2. Logged-out visitors (the "anon" role) get no table access at all.
--   3. Logged-in users get only the specific GRANTs each table needs.
--   4. Row Level Security (RLS) limits which rows each user can touch.
--   5. Internal helper functions live in a "private" schema that the
--      website API cannot reach.
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. JMU-only sign-up, enforced by the database itself
-- ---------------------------------------------------------------------
create or replace function private.enforce_jmu_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null
     or lower(split_part(new.email, '@', 2)) not in ('dukes.jmu.edu', 'jmu.edu') then
    raise exception 'Fitder is JMU only. Use your @dukes.jmu.edu or @jmu.edu email.';
  end if;
  return new;
end;
$$;

drop trigger if exists fitder_enforce_jmu_email on auth.users;
create trigger fitder_enforce_jmu_email
  before insert or update of email on auth.users
  for each row execute function private.enforce_jmu_email();

-- ---------------------------------------------------------------------
-- 2. Profiles (one per user). Email is never stored here.
-- ---------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  headline   text not null default '' check (char_length(headline) <= 80),
  gym        text not null default '' check (char_length(gym) <= 50),
  open_to    text not null default '' check (char_length(open_to) <= 40),
  split      text not null default '' check (char_length(split) <= 60),
  take       text not null default '' check (char_length(take) <= 160),
  green      text[] not null default '{}' check (cardinality(green) <= 10),
  red        text[] not null default '{}' check (cardinality(red) <= 10),
  badges     text[] not null default '{}' check (cardinality(badges) <= 10),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Any logged-in member can browse profiles (that is the swipe deck).
create policy "members can view profiles" on public.profiles
  for select to authenticated using (true);
-- You can only create, edit or delete your own profile.
create policy "create own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "edit own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "delete own profile" on public.profiles
  for delete to authenticated using ((select auth.uid()) = id);

-- ---------------------------------------------------------------------
-- 3. Swipes. Private: you can see your own swipes, never who swiped you.
-- ---------------------------------------------------------------------
create table public.swipes (
  swiper     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target     uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('spot', 'pass', 'nemesis')),
  created_at timestamptz not null default now(),
  primary key (swiper, target),
  check (swiper <> target)
);
alter table public.swipes enable row level security;

create policy "see own swipes" on public.swipes
  for select to authenticated using ((select auth.uid()) = swiper);
create policy "make own swipes" on public.swipes
  for insert to authenticated with check ((select auth.uid()) = swiper);
create policy "undo own swipes" on public.swipes
  for delete to authenticated using ((select auth.uid()) = swiper);

-- ---------------------------------------------------------------------
-- 4. Matches. Created only by the database when two people both "spot".
-- ---------------------------------------------------------------------
create table public.matches (
  user_a     uuid not null references public.profiles (id) on delete cascade,
  user_b     uuid not null references public.profiles (id) on delete cascade,
  plan       jsonb,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
alter table public.matches enable row level security;

create policy "see own matches" on public.matches
  for select to authenticated using ((select auth.uid()) in (user_a, user_b));
create policy "update plan on own matches" on public.matches
  for update to authenticated
  using ((select auth.uid()) in (user_a, user_b))
  with check ((select auth.uid()) in (user_a, user_b));

create or replace function private.handle_swipe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Remove the match if a "spot" was undone or changed.
  if tg_op in ('DELETE', 'UPDATE') and old.kind = 'spot' then
    if tg_op = 'DELETE' or new.kind <> 'spot' then
      delete from public.matches
       where user_a = least(old.swiper, old.target)
         and user_b = greatest(old.swiper, old.target);
    end if;
  end if;

  -- Create a match when both people have spotted each other.
  if tg_op in ('INSERT', 'UPDATE') and new.kind = 'spot' then
    if exists (
      select 1 from public.swipes s
       where s.swiper = new.target and s.target = new.swiper and s.kind = 'spot'
    ) then
      insert into public.matches (user_a, user_b)
      values (least(new.swiper, new.target), greatest(new.swiper, new.target))
      on conflict do nothing;
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger fitder_handle_swipe
  after insert or update or delete on public.swipes
  for each row execute function private.handle_swipe();

-- ---------------------------------------------------------------------
-- 5. Equipment Incident Reports (anonymous to other members)
-- ---------------------------------------------------------------------
create table public.incidents (
  id             bigint generated always as identity primary key,
  author         uuid default auth.uid() references auth.users (id) on delete set null,
  equipment      text not null check (char_length(equipment) between 1 and 40),
  happened       text not null default '' check (char_length(happened) <= 60),
  message        text not null check (char_length(message) between 1 and 400),
  endorse_count  integer not null default 0,
  created_at     timestamptz not null default now()
);
alter table public.incidents enable row level security;

create policy "members can read reports" on public.incidents
  for select to authenticated using (true);
create policy "file own reports" on public.incidents
  for insert to authenticated with check ((select auth.uid()) = author);
create policy "delete own reports" on public.incidents
  for delete to authenticated using ((select auth.uid()) = author);

create table public.endorsements (
  incident_id bigint not null references public.incidents (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (incident_id, user_id)
);
alter table public.endorsements enable row level security;

create policy "see own endorsements" on public.endorsements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "endorse as yourself" on public.endorsements
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "remove own endorsement" on public.endorsements
  for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function private.count_endorsements()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.incidents set endorse_count = endorse_count + 1 where id = new.incident_id;
  else
    update public.incidents set endorse_count = greatest(endorse_count - 1, 0) where id = old.incident_id;
  end if;
  return null;
end;
$$;

create trigger fitder_count_endorsements
  after insert or delete on public.endorsements
  for each row execute function private.count_endorsements();

-- ---------------------------------------------------------------------
-- 6. Profile reports (safety). Members can submit, nobody can read
--    them through the website. Review them in the Supabase dashboard.
-- ---------------------------------------------------------------------
create table public.reports (
  id         bigint generated always as identity primary key,
  reporter   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target     uuid not null references public.profiles (id) on delete cascade,
  reason     text not null check (char_length(reason) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;

create policy "submit reports as yourself" on public.reports
  for insert to authenticated with check ((select auth.uid()) = reporter);

-- ---------------------------------------------------------------------
-- 7. Grants: exactly what the website needs, nothing more.
--    Column-level grants stop users from setting fields like author,
--    endorse_count or match pairs themselves.
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.swipes, public.matches,
              public.incidents, public.endorsements, public.reports
  from anon, authenticated;

grant select, delete on public.profiles to authenticated;
grant insert (id, name, headline, gym, open_to, split, take, green, red, badges),
      update (name, headline, gym, open_to, split, take, green, red, badges)
  on public.profiles to authenticated;

grant select, delete on public.swipes to authenticated;
grant insert (target, kind) on public.swipes to authenticated;

grant select on public.matches to authenticated;
grant update (plan) on public.matches to authenticated;

grant select (id, equipment, happened, message, endorse_count, created_at),
      delete
  on public.incidents to authenticated;
grant insert (equipment, happened, message) on public.incidents to authenticated;

grant select, delete on public.endorsements to authenticated;
grant insert (incident_id) on public.endorsements to authenticated;

grant insert (target, reason) on public.reports to authenticated;

-- ---------------------------------------------------------------------
-- 8. Starter incident reports so the board is not empty
-- ---------------------------------------------------------------------
insert into public.incidents (author, equipment, happened, message, endorse_count) values
  (null, 'Leg press',  'Tuesday, 3 PM',    'To whoever left 6 plates on the leg press: we need to talk. I am not mad. I am disappointed, and also I could not move it.', 41),
  (null, 'Squat rack', 'Monday, 5 PM',     'To the man doing curls in the squat rack during peak hours: I saw you. HR has been notified.', 88),
  (null, 'Dumbbells',  'Since September',  'To the 25 lb dumbbell that has been missing since September: come home. No questions asked.', 63),
  (null, 'Treadmill',  'Every morning',    'Whoever keeps setting the treadmill to 15% incline and walking away: Gary, we know it is you.', 29),
  (null, 'Bench',      'Thursday, 7 PM',   'To the person who "wiped down" the bench with their own sweaty towel: that is redistribution, not cleaning.', 52),
  (null, 'Barbell',    'Saturday, noon',   'To the guy who said "all you, bro" while lifting 80% of the weight: it was not all me. Thank you though.', 47);
