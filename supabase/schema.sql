-- KOH Speakers — Supabase schema
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Then add yourself as an admin (see bottom of file).

-- ───────────────────────── Admins ─────────────────────────
-- Only users listed here can manage content and read bookings.
-- (Any signed-up user is "authenticated", so we never trust that role alone.)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins read self" on public.admins;
create policy "admins read self" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ───────────────────────── Content (games + resources) ─────────────────────────
create table if not exists public.content_items (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  section       text not null check (section in ('games', 'resources')),
  title         text not null,
  description   text,
  level         text not null default 'All Levels',
  resource_type text not null,
  file_url      text,          -- public URL of the uploaded file, or a bundle's entry file (Storage)
  file_path     text,          -- path inside the "materials" bucket (for deletes)
  bundle_prefix text,          -- "bundles/<uuid>" folder for multi-file projects (for deletes)
  repo_url      text,          -- GitHub source repository, if any
  external_url  text,          -- pasted link, used when no file is uploaded
  cover_url     text,
  cover_path    text,
  published     boolean not null default true
);
alter table public.content_items enable row level security;

-- Migration for databases created before bundles/zip/GitHub support (safe to re-run).
alter table public.content_items add column if not exists bundle_prefix text;
alter table public.content_items add column if not exists repo_url text;
alter table public.content_items drop constraint if exists content_items_resource_type_check;
alter table public.content_items add constraint content_items_resource_type_check
  check (resource_type in ('html', 'bundle', 'zip', 'pdf', 'audio', 'video', 'link'));

drop policy if exists "public reads published content" on public.content_items;
create policy "public reads published content" on public.content_items
  for select using (published or public.is_admin());

drop policy if exists "admins manage content" on public.content_items;
create policy "admins manage content" on public.content_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Bookings ─────────────────────────
create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  tutor       text not null,
  name        text not null,
  email       text not null,
  lesson_time timestamptz,
  level       text,
  goal        text,
  status      text not null default 'new' check (status in ('new', 'contacted', 'scheduled'))
);
alter table public.bookings enable row level security;

drop policy if exists "anyone can request a lesson" on public.bookings;
create policy "anyone can request a lesson" on public.bookings
  for insert to anon, authenticated with check (status = 'new');

drop policy if exists "admins read bookings" on public.bookings;
create policy "admins read bookings" on public.bookings
  for select to authenticated using (public.is_admin());

drop policy if exists "admins update bookings" on public.bookings;
create policy "admins update bookings" on public.bookings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete bookings" on public.bookings;
create policy "admins delete bookings" on public.bookings
  for delete to authenticated using (public.is_admin());

-- ───────────────────────── Storage bucket ─────────────────────────
insert into storage.buckets (id, name, public)
values ('materials', 'materials', true)
on conflict (id) do update set public = true;

drop policy if exists "public read materials" on storage.objects;
create policy "public read materials" on storage.objects
  for select using (bucket_id = 'materials');

drop policy if exists "admins write materials" on storage.objects;
create policy "admins write materials" on storage.objects
  for insert to authenticated with check (bucket_id = 'materials' and public.is_admin());

drop policy if exists "admins update materials" on storage.objects;
create policy "admins update materials" on storage.objects
  for update to authenticated using (bucket_id = 'materials' and public.is_admin());

drop policy if exists "admins delete materials" on storage.objects;
create policy "admins delete materials" on storage.objects
  for delete to authenticated using (bucket_id = 'materials' and public.is_admin());

-- ───────────────────────── Homework ─────────────────────────
-- A teacher assigns a game/resource to a student and shares a private link (/homework/<code>).
-- Students need no account: the unguessable code is the key, and they can only reach their own
-- assignment through the two functions below. Only admins can read or manage the table directly.
create table if not exists public.homework (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  code         text not null unique,
  item_id      uuid references public.content_items (id) on delete set null,
  local_slug   text,            -- for games bundled with the site (public/games/<slug>.html)
  item_title   text not null,   -- kept so the record survives if the item is deleted
  student_name text not null,
  instructions text,
  due_date     date,
  opened_at    timestamptz,
  status       text not null default 'assigned' check (status in ('assigned', 'completed')),
  completed_at timestamptz,
  student_note text
);
alter table public.homework enable row level security;

drop policy if exists "admins manage homework" on public.homework;
create policy "admins manage homework" on public.homework
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Student view of one assignment. Records the first time it was opened.
create or replace function public.get_homework(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  h  public.homework;
  it public.content_items;
begin
  select * into h from public.homework where code = upper(trim(p_code));
  if not found then return null; end if;
  if h.opened_at is null then
    update public.homework set opened_at = now() where id = h.id;
  end if;
  if h.item_id is not null then
    select * into it from public.content_items where id = h.item_id and published;
  end if;
  return json_build_object(
    'code', h.code,
    'item_title', h.item_title,
    'student_name', h.student_name,
    'instructions', h.instructions,
    'due_date', h.due_date,
    'status', h.status,
    'completed_at', h.completed_at,
    'local_slug', h.local_slug,
    'item', case when it.id is null then null else json_build_object(
      'id', it.id, 'section', it.section, 'title', it.title, 'description', it.description,
      'level', it.level, 'resource_type', it.resource_type, 'file_url', it.file_url,
      'external_url', it.external_url, 'cover_url', it.cover_url, 'repo_url', it.repo_url
    ) end
  );
end;
$$;

-- Student marks their own assignment as done (optionally leaving a short note).
create or replace function public.complete_homework(p_code text, p_note text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.homework
     set status = 'completed',
         completed_at = now(),
         student_note = nullif(left(trim(coalesce(p_note, '')), 500), '')
   where code = upper(trim(p_code)) and status = 'assigned';
  return found;
end;
$$;

grant execute on function public.get_homework(text) to anon, authenticated;
grant execute on function public.complete_homework(text, text) to anon, authenticated;

-- ───────────────────────── Make yourself an admin ─────────────────────────
-- 1. Authentication → Users → "Add user" (email + password, auto-confirm).
-- 2. Run (replace the email):
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'you@example.com';
