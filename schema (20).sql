-- ============================================================================
-- AYAN MOVERS & PACKERS — Supabase schema
-- Canonical application schema: supabase/schema.sql
-- Derived from the supplied application code in this project archive:
--   public/admin/admin.js
--   public/admin/dashboard.html
--   public/assets/js/site.js
--   public/assets/js/content-pages.js
--   netlify/functions/*.mjs
--
-- Safe to re-run for this application's existing schema. This script does not
-- create Auth users, promote an Owner, or contain any project credentials.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Profiles: one row per Supabase Auth user.
--    New users are always Editor by default. Promote the first trusted account
--    to Owner manually using the UUID procedure in the setup instructions.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'editor' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text,
  add column if not exists display_name text,
  add column if not exists role text not null default 'editor',
  add column if not exists created_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_role_allowed_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_allowed_check check (role in ('owner', 'editor'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Posts: exact fields written/read by admin.js and content-pages.js.
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text check (category is null or char_length(category) <= 80),
  excerpt text check (excerpt is null or char_length(excerpt) <= 300),
  body text not null,
  cover_image text,
  seo_title text check (seo_title is null or char_length(seo_title) <= 180),
  seo_description text check (seo_description is null or char_length(seo_description) <= 300),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  scheduled_at timestamptz,
  published_at timestamptz,
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_scheduled_requires_time check (status <> 'scheduled' or scheduled_at is not null)
);

-- Additive compatibility for a project where the earlier starter schema ran.
alter table public.posts
  add column if not exists category text,
  add column if not exists excerpt text,
  add column if not exists body text,
  add column if not exists cover_image text,
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists status text not null default 'draft',
  add column if not exists scheduled_at timestamptz,
  add column if not exists published_at timestamptz,
  add column if not exists author_id uuid references auth.users(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ---------------------------------------------------------------------------
-- 3. Enquiries: matches the quote form's FormData property names exactly.
--    Public users may submit only pending enquiries. Staff can read them;
--    staff may change only the status field through the browser client.
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  phone text not null check (char_length(phone) between 5 and 40),
  email text check (email is null or email = '' or (char_length(email) <= 200 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  moving_from text not null check (char_length(moving_from) between 1 and 200),
  moving_to text not null check (char_length(moving_to) between 1 and 200),
  moving_date date,
  property_type text check (property_type is null or property_type in ('Apartment', 'House', 'Villa', 'Office', 'Other')),
  required_services text[] not null default '{}',
  message text check (message is null or char_length(message) <= 3000),
  status text not null default 'pending' check (status in ('pending', 'contacted', 'completed')),
  created_at timestamptz not null default now(),
  constraint enquiries_services_limit check (cardinality(required_services) <= 20)
);

-- ---------------------------------------------------------------------------
-- 4. Services: fields used by serviceForm and loadServices.
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (description is null or char_length(description) <= 400),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. Site settings: admin.js reads/writes key='public_contact' with JSON value:
--    { business_name, business_email, phone }.
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

-- Ensure constraints are also present when upgrading the earlier starter SQL,
-- because CREATE TABLE IF NOT EXISTS does not alter an existing table.
do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.posts'::regclass and conname='posts_category_length_check') then
    alter table public.posts add constraint posts_category_length_check check (category is null or char_length(category) <= 80);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.posts'::regclass and conname='posts_seo_title_length_check') then
    alter table public.posts add constraint posts_seo_title_length_check check (seo_title is null or char_length(seo_title) <= 180);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.posts'::regclass and conname='posts_seo_description_length_check') then
    alter table public.posts add constraint posts_seo_description_length_check check (seo_description is null or char_length(seo_description) <= 300);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.posts'::regclass and conname='posts_scheduled_requires_time') then
    alter table public.posts add constraint posts_scheduled_requires_time check (status <> 'scheduled' or scheduled_at is not null);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.enquiries'::regclass and conname='enquiries_email_format_check') then
    alter table public.enquiries add constraint enquiries_email_format_check check (email is null or email = '' or (char_length(email) <= 200 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.enquiries'::regclass and conname='enquiries_property_type_check') then
    alter table public.enquiries add constraint enquiries_property_type_check check (property_type is null or property_type in ('Apartment', 'House', 'Villa', 'Office', 'Other'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.enquiries'::regclass and conname='enquiries_services_limit') then
    alter table public.enquiries add constraint enquiries_services_limit check (cardinality(required_services) <= 20);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.services'::regclass and conname='services_description_length_check') then
    alter table public.services add constraint services_description_length_check check (description is null or char_length(description) <= 400);
  end if;
end $$;

-- Query indexes used by the dashboard, public blog and hourly publisher.
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists posts_status_published_at_idx on public.posts (status, published_at desc);
create index if not exists posts_scheduled_at_idx on public.posts (scheduled_at) where status = 'scheduled';
create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_status_idx on public.enquiries (status);
create index if not exists services_active_sort_order_idx on public.services (active, sort_order);

-- ---------------------------------------------------------------------------
-- 6. Shared helpers and Auth profile lifecycle.
-- ---------------------------------------------------------------------------
create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1;
$$;

revoke all on function public.current_role() from public;
grant execute on function public.current_role() to anon, authenticated;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    'editor'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.sync_auth_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function public.sync_auth_user_email();

drop trigger if exists posts_touch_updated_at on public.posts;
create trigger posts_touch_updated_at
before update on public.posts
for each row execute function public.touch_updated_at();

drop trigger if exists services_touch_updated_at on public.services;
create trigger services_touch_updated_at
before update on public.services
for each row execute function public.touch_updated_at();

drop trigger if exists site_settings_touch_updated_at on public.site_settings;
create trigger site_settings_touch_updated_at
before update on public.site_settings
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Enable RLS and reset policies from the earlier starter SQL.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.enquiries enable row level security;
alter table public.services enable row level security;
alter table public.site_settings enable row level security;

-- Profiles: users can read their own profile; Owner can read all profiles.
-- No browser role/profile writes are granted. Role changes are privileged setup
-- operations; this prevents a user from promoting themselves to Owner.
drop policy if exists "read own or owner profiles" on public.profiles;
drop policy if exists "owner update profiles" on public.profiles;
drop policy if exists profiles_select_self_or_owner on public.profiles;
create policy profiles_select_self_or_owner
on public.profiles for select
to authenticated
using (id = (select auth.uid()) or (select public.current_role()) = 'owner');

-- Posts: visitors read published posts. Editors see published posts plus their
-- own drafts, and can create/edit only their own drafts. Owner has full access.
drop policy if exists "published posts are public" on public.posts;
drop policy if exists "staff create drafts" on public.posts;
drop policy if exists "staff update permitted posts" on public.posts;
drop policy if exists "owner deletes posts" on public.posts;
drop policy if exists posts_select_published_or_staff on public.posts;
drop policy if exists posts_insert_owner_or_editor_draft on public.posts;
drop policy if exists posts_update_owner_or_own_draft on public.posts;
drop policy if exists posts_delete_owner_only on public.posts;

create policy posts_select_published_or_staff
on public.posts for select
using (
  status = 'published'
  or (select public.current_role()) = 'owner'
  or (
    (select public.current_role()) = 'editor'
    and author_id = (select auth.uid())
    and status = 'draft'
  )
);

create policy posts_insert_owner_or_editor_draft
on public.posts for insert
to authenticated
with check (
  (select public.current_role()) = 'owner'
  or (
    (select public.current_role()) = 'editor'
    and author_id = (select auth.uid())
    and status = 'draft'
  )
);

create policy posts_update_owner_or_own_draft
on public.posts for update
to authenticated
using (
  (select public.current_role()) = 'owner'
  or (
    (select public.current_role()) = 'editor'
    and author_id = (select auth.uid())
    and status = 'draft'
  )
)
with check (
  (select public.current_role()) = 'owner'
  or (
    (select public.current_role()) = 'editor'
    and author_id = (select auth.uid())
    and status = 'draft'
  )
);

create policy posts_delete_owner_only
on public.posts for delete
to authenticated
using ((select public.current_role()) = 'owner');

-- Enquiries: anonymous visitors can submit, but cannot read or alter records.
-- Authenticated Owner/Editor accounts can read and update the status only.
drop policy if exists "public submit enquiry" on public.enquiries;
drop policy if exists "staff read enquiries" on public.enquiries;
drop policy if exists "staff update enquiries" on public.enquiries;
drop policy if exists "owner delete enquiries" on public.enquiries;
drop policy if exists enquiries_public_insert_pending on public.enquiries;
drop policy if exists enquiries_staff_read on public.enquiries;
drop policy if exists enquiries_staff_update on public.enquiries;
drop policy if exists enquiries_owner_delete on public.enquiries;

create policy enquiries_public_insert_pending
on public.enquiries for insert
to anon, authenticated
with check (status = 'pending');

create policy enquiries_staff_read
on public.enquiries for select
to authenticated
using ((select public.current_role()) in ('owner', 'editor'));

create policy enquiries_staff_update
on public.enquiries for update
to authenticated
using ((select public.current_role()) in ('owner', 'editor'))
with check ((select public.current_role()) in ('owner', 'editor'));

create policy enquiries_owner_delete
on public.enquiries for delete
to authenticated
using ((select public.current_role()) = 'owner');

-- Services: public sees active rows; only Owner can manage the catalogue.
drop policy if exists "public read active services" on public.services;
drop policy if exists "owner manages services" on public.services;
drop policy if exists services_public_read_active on public.services;
drop policy if exists services_owner_manage on public.services;

create policy services_public_read_active
on public.services for select
using (active = true or (select public.current_role()) = 'owner');

create policy services_owner_manage
on public.services for all
to authenticated
using ((select public.current_role()) = 'owner')
with check ((select public.current_role()) = 'owner');

-- Settings: only the public_contact row is visible to visitors. Owner manages
-- all settings; the browser dashboard writes only this public_contact key.
drop policy if exists "public read public settings" on public.site_settings;
drop policy if exists "owner manages settings" on public.site_settings;
drop policy if exists site_settings_public_contact_read on public.site_settings;
drop policy if exists site_settings_owner_manage on public.site_settings;

create policy site_settings_public_contact_read
on public.site_settings for select
using (key = 'public_contact');

create policy site_settings_owner_manage
on public.site_settings for all
to authenticated
using ((select public.current_role()) = 'owner')
with check ((select public.current_role()) = 'owner');

-- ---------------------------------------------------------------------------
-- 8. Explicit table privileges. RLS remains the row-level security boundary.
--    In particular, public clients receive no SELECT on enquiries and staff
--    browser clients can update only enquiries.status, not customer details.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.posts from anon, authenticated;
revoke all on table public.enquiries from anon, authenticated;
revoke all on table public.services from anon, authenticated;
revoke all on table public.site_settings from anon, authenticated;

grant select on table public.profiles to authenticated;

grant select on table public.posts to anon, authenticated;
grant insert, update, delete on table public.posts to authenticated;

grant insert (customer_name, phone, email, moving_from, moving_to, moving_date,
              property_type, required_services, message, status)
on public.enquiries to anon, authenticated;
grant select on table public.enquiries to authenticated;
grant update (status) on table public.enquiries to authenticated;
grant delete on table public.enquiries to authenticated;

grant select on table public.services to anon, authenticated;
grant insert, update, delete on table public.services to authenticated;

grant select on table public.site_settings to anon, authenticated;
grant insert, update, delete on table public.site_settings to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Supabase Storage bucket used by admin.js: storage.from('site-media').
--    Public read is intentional because public blog/gallery pages display media.
--    Uploads are limited to signed-in Owner/Editor accounts and 25 MB.
--    The UI accepts image/* and MP4/WebM/QuickTime videos; the Storage policy
--    validates the stored MIME metadata rather than trusting the browser alone.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  26214400,
  null
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public view site media" on storage.objects;
drop policy if exists "staff upload site media" on storage.objects;
drop policy if exists "staff update site media" on storage.objects;
drop policy if exists "owner delete site media" on storage.objects;
drop policy if exists site_media_public_read on storage.objects;
drop policy if exists site_media_staff_upload on storage.objects;
drop policy if exists site_media_staff_update on storage.objects;
drop policy if exists site_media_owner_delete on storage.objects;

create policy site_media_public_read
on storage.objects for select
using (bucket_id = 'site-media');

create policy site_media_staff_upload
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'site-media'
  and (select public.current_role()) in ('owner', 'editor')
  and (
    coalesce(metadata ->> 'mimetype', '') like 'image/%'
    or coalesce(metadata ->> 'mimetype', '') in ('video/mp4', 'video/webm', 'video/quicktime')
  )
);

create policy site_media_staff_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'site-media'
  and (select public.current_role()) in ('owner', 'editor')
)
with check (
  bucket_id = 'site-media'
  and (select public.current_role()) in ('owner', 'editor')
  and (
    coalesce(metadata ->> 'mimetype', '') like 'image/%'
    or coalesce(metadata ->> 'mimetype', '') in ('video/mp4', 'video/webm', 'video/quicktime')
  )
);

create policy site_media_owner_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'site-media'
  and (select public.current_role()) = 'owner'
);

-- Seed the seven service rows that correspond to the current public service
-- pages. Existing Owner-edited rows are preserved by ON CONFLICT DO NOTHING.
insert into public.services (name, slug, description, sort_order)
values
  ('House Moving', 'house-moving', 'Household relocation services.', 1),
  ('Apartment Moving', 'apartment-moving', 'Apartment relocation support.', 2),
  ('Villa Moving', 'villa-moving', 'Villa and larger home moves.', 3),
  ('Office Relocation', 'office-relocation', 'Office and workplace moves.', 4),
  ('Packing & Unpacking', 'packing', 'Packing and unpacking support.', 5),
  ('Loading & Unloading', 'loading', 'Moving labour support.', 6),
  ('Pickup & Truck Rental', 'truck-rental', 'Pickup and truck transport options.', 7)
on conflict (slug) do nothing;

commit;

-- FIRST OWNER SETUP (run separately after creating/inviting your own Auth user):
-- 1. Supabase Dashboard -> Authentication -> Users -> open your user.
-- 2. Copy the user's UUID (not the email).
-- 3. Run this separately in SQL Editor, replacing the placeholder:
--    update public.profiles
--    set role = 'owner'
--    where id = 'YOUR_AUTH_USER_UUID';
--
-- IMPORTANT APPLICATION-CODE ALIGNMENT:
-- The current public/admin/admin.js explicitly blocks Editor publish/schedule
-- actions and permits Editors to save drafts only. This schema enforces that
-- same behavior. If the application is later changed so Editors may publish
-- approved content, revise the UI and these policies together.
