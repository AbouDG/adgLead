-- adgLead initial schema, RLS policies, triggers, atomic credit RPCs, and Realtime

create extension if not exists pgcrypto;

-- 1. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  company_name text,
  offer_description text,
  sender_name text,
  tone text not null default 'chaleureux',
  default_language text not null default 'fr' check (default_language in ('fr', 'en', 'pt')),
  credits integer not null default 20 check (credits >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null,
  location text not null,
  country_code text not null,
  max_results integer not null check (max_results > 0 and max_results <= 200),
  language text not null default 'fr' check (language in ('fr', 'en', 'pt')),
  status text not null default 'pending' check (status in ('pending', 'running', 'succeeded', 'failed')),
  apify_run_id text,
  apify_dataset_id text,
  results_count integer not null default 0,
  credits_reserved integer not null default 0,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references public.searches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id text not null,
  name text not null,
  category text,
  address text,
  city text,
  country_code text,
  phone_raw text,
  phone_e164 text,
  website text,
  email text,
  facebook_url text,
  instagram_url text,
  rating numeric(3, 2),
  reviews_count integer,
  maps_url text,
  lat double precision,
  lng double precision,
  raw jsonb,
  created_at timestamptz not null default now(),
  unique (search_id, place_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'sms', 'facebook')),
  content text not null,
  status text not null default 'generated' check (status in ('generated', 'edited', 'sent')),
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, channel)
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  type text not null check (type in ('bonus', 'purchase', 'scrape_reserve', 'scrape_refund', 'generation')),
  reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'paydunya',
  provider_token text unique,
  amount_xof integer not null check (amount_xof > 0),
  credits integer not null check (credits > 0),
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'cancelled')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Indexes
create index if not exists idx_leads_search_id on public.leads (search_id);
create index if not exists idx_leads_user_id on public.leads (user_id);
create index if not exists idx_messages_lead_id on public.messages (lead_id);
create index if not exists idx_searches_user_created on public.searches (user_id, created_at desc);
create index if not exists idx_searches_apify_run_id on public.searches (apify_run_id) where apify_run_id is not null;
create index if not exists idx_credit_transactions_user_created on public.credit_transactions (user_id, created_at desc);
create index if not exists idx_payments_user_created on public.payments (user_id, created_at desc);

-- 3. Row-Level Security
alter table public.profiles enable row level security;
alter table public.searches enable row level security;
alter table public.leads enable row level security;
alter table public.messages enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.payments enable row level security;

-- Profiles: authenticated users can read & update their own profile fields (credits column protected below)
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Prevent authenticated clients from modifying credits directly via PostgREST
revoke update on public.profiles from authenticated;
grant update (full_name, company_name, offer_description, sender_name, tone, default_language, updated_at)
  on public.profiles to authenticated;

-- Searches: users can view, create, and delete their own searches
create policy "searches_select_own"
  on public.searches for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "searches_insert_own"
  on public.searches for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "searches_delete_own"
  on public.searches for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Leads: users can view and delete their own leads (webhook inserts via service_role)
create policy "leads_select_own"
  on public.leads for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "leads_delete_own"
  on public.leads for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Messages: users can view, insert, and update their own messages
create policy "messages_select_own"
  on public.messages for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "messages_insert_own"
  on public.messages for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "messages_update_own"
  on public.messages for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Credit transactions: read-only for owner
create policy "credit_transactions_select_own"
  on public.credit_transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Payments: read-only for owner
create policy "payments_select_own"
  on public.payments for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Triggers (updated_at & new user signup bonus)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_messages_updated_at
  before update on public.messages
  for each row execute function public.set_updated_at();

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, full_name, sender_name, credits)
  values (new.id, nullif(v_full_name, ''), nullif(v_full_name, ''), 20)
  on conflict (id) do nothing;

  insert into public.credit_transactions (user_id, amount, type, reference)
  values (new.id, 20, 'bonus', 'welcome_bonus');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Atomic Credit RPCs (service_role only)
create or replace function public.reserve_credits(
  p_user_id uuid,
  p_amount integer,
  p_reference text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_remaining integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be positive';
  end if;

  update public.profiles
  set credits = credits - p_amount
  where id = p_user_id
    and credits >= p_amount
  returning credits into v_remaining;

  if not found then
    raise exception 'INSUFFICIENT_CREDITS';
  end if;

  insert into public.credit_transactions (user_id, amount, type, reference)
  values (p_user_id, -p_amount, 'scrape_reserve', p_reference);

  return v_remaining;
end;
$$;

create or replace function public.refund_credits(
  p_user_id uuid,
  p_amount integer,
  p_reference text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_remaining integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be positive';
  end if;

  update public.profiles
  set credits = credits + p_amount
  where id = p_user_id
  returning credits into v_remaining;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  insert into public.credit_transactions (user_id, amount, type, reference)
  values (p_user_id, p_amount, 'scrape_refund', p_reference);

  return v_remaining;
end;
$$;

create or replace function public.consume_credits(
  p_user_id uuid,
  p_amount integer,
  p_reference text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_remaining integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be positive';
  end if;

  update public.profiles
  set credits = credits - p_amount
  where id = p_user_id
    and credits >= p_amount
  returning credits into v_remaining;

  if not found then
    raise exception 'INSUFFICIENT_CREDITS';
  end if;

  insert into public.credit_transactions (user_id, amount, type, reference)
  values (p_user_id, -p_amount, 'generation', p_reference);

  return v_remaining;
end;
$$;

create or replace function public.add_credits(
  p_user_id uuid,
  p_amount integer,
  p_reference text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_remaining integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be positive';
  end if;

  update public.profiles
  set credits = credits + p_amount
  where id = p_user_id
  returning credits into v_remaining;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  insert into public.credit_transactions (user_id, amount, type, reference)
  values (p_user_id, p_amount, 'purchase', p_reference);

  return v_remaining;
end;
$$;

-- Restrict credit RPC execution to service_role only
revoke all on function public.reserve_credits(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.refund_credits(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.consume_credits(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.add_credits(uuid, integer, text) from public, anon, authenticated;

grant execute on function public.reserve_credits(uuid, integer, text) to service_role;
grant execute on function public.refund_credits(uuid, integer, text) to service_role;
grant execute on function public.consume_credits(uuid, integer, text) to service_role;
grant execute on function public.add_credits(uuid, integer, text) to service_role;

-- 6. Realtime
alter publication supabase_realtime add table public.searches;
alter publication supabase_realtime add table public.leads;
