-- Incremental migration only: adds the Offers feature to the already-installed
-- Ayan Movers schema. Do NOT re-run supabase/schema.sql for this change.
begin;

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  description text check (description is null or char_length(description) <= 600),
  badge text check (badge is null or char_length(badge) <= 60),
  cta_text text not null default 'Get a quote' check (char_length(cta_text) <= 60),
  cta_url text not null default '/quote.html' check (char_length(cta_url) <= 500),
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_valid_window check (starts_at is null or ends_at is null or ends_at > starts_at)
);

create index if not exists offers_active_window_idx on public.offers (active, starts_at, ends_at, sort_order);
alter table public.offers enable row level security;

drop policy if exists offers_public_read_active on public.offers;
drop policy if exists offers_owner_manage on public.offers;
create policy offers_public_read_active
on public.offers for select
using (
  (active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
  or (select public.current_role()) = 'owner'
);
create policy offers_owner_manage
on public.offers for all
to authenticated
using ((select public.current_role()) = 'owner')
with check ((select public.current_role()) = 'owner');

revoke all on table public.offers from anon, authenticated;
grant select on table public.offers to anon, authenticated;
grant insert, update, delete on table public.offers to authenticated;

drop trigger if exists offers_touch_updated_at on public.offers;
create trigger offers_touch_updated_at
before update on public.offers
for each row execute function public.touch_updated_at();

commit;
