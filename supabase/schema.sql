-- Dynex schema. Paste into Supabase → SQL Editor → Run. Safe to re-run.

-- ───────── profiles ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  business_name text,
  owner_name text,
  phone text,
  address text,
  gstin text,
  upi_id text,
  upi_name text,
  bank jsonb,                                   -- {account_name, account_no, ifsc}
  logo_url text,
  accent_color text default '#111827',
  template text default 'clean' check (template in ('clean','bold','compact')),
  business_type text check (business_type in ('tutor','photographer','shop','freelancer','other')),
  custom_fields jsonb default '[]' check (jsonb_typeof(custom_fields) = 'array' and jsonb_array_length(custom_fields) <= 5),
  std_fields jsonb default '{"address":true,"gstin":false,"due_date":false,"terms":true}',
  default_terms text,
  onboarding_step int default 0,
  onboarded_at timestamptz,
  plan text default 'free',
  pro_until timestamptz,
  invoice_seq int default 0,
  created_at timestamptz default now()
);

-- ───────── invoices ─────────
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  number int not null,
  customer text,
  items jsonb not null default '[]',
  custom_values jsonb default '{}',
  total numeric not null default 0,
  payment_mode text,
  notes text,
  due_date date,
  status text default 'unpaid' check (status in ('unpaid','paid')),
  raw_input text,
  created_at timestamptz default now(),
  unique (user_id, number)
);

-- ───────── payments / api_calls / waitlist ─────────
create table if not exists public.payments (
  event_id text primary key,
  user_id uuid references public.profiles on delete set null,
  amount numeric,
  created_at timestamptz default now()
);

create table if not exists public.api_calls (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  route text not null,
  created_at timestamptz default now()
);
create index if not exists api_calls_user_time on public.api_calls (user_id, created_at desc);

create table if not exists public.waitlist (
  id bigserial primary key,
  email text unique not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer text,
  created_at timestamptz default now()
);

-- ───────── create a profile on sign-up ─────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── atomic invoice numbering (server only) ─────────
create or replace function public.next_invoice_number(uid uuid)
returns int language sql security definer set search_path = '' as $$
  update public.profiles set invoice_seq = invoice_seq + 1 where id = uid returning invoice_seq;
$$;
revoke execute on function public.next_invoice_number(uuid) from public, anon, authenticated;
grant execute on function public.next_invoice_number(uuid) to service_role;

-- ───────── plans: credits (invoice packs) and the free-invoice footer ─────────
alter table public.profiles add column if not exists invoice_credits int not null default 0 check (invoice_credits >= 0);
alter table public.invoices add column if not exists show_badge boolean not null default false; -- "Made with Dynex" on free invoices

create or replace function public.add_credits(uid uuid, n int)
returns int language sql security definer set search_path = '' as $$
  update public.profiles set invoice_credits = invoice_credits + n where id = uid returning invoice_credits;
$$;

-- Uses one pack credit if there is one. Returns false when the balance is 0.
create or replace function public.use_credit(uid uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set invoice_credits = invoice_credits - 1 where id = uid and invoice_credits > 0;
  return found;
end $$;
revoke execute on function public.add_credits(uuid, int), public.use_credit(uuid) from public, anon, authenticated;
grant execute on function public.add_credits(uuid, int), public.use_credit(uuid) to service_role;

-- ───────── Pro: called by the Razorpay webhook (server only) ─────────
-- pro_until = greatest(now(), pro_until) + days, in one statement so repeat payments stack correctly.
create or replace function public.extend_pro(uid uuid, days int default 30)
returns timestamptz language sql security definer set search_path = '' as $$
  update public.profiles
     set plan = 'pro', pro_until = greatest(now(), coalesce(pro_until, now())) + make_interval(days => days)
   where id = uid
  returning pro_until;
$$;
revoke execute on function public.extend_pro(uuid, int) from public, anon, authenticated;
grant execute on function public.extend_pro(uuid, int) to service_role;

-- ───────── row level security ─────────
alter table public.profiles  enable row level security;
alter table public.invoices  enable row level security;
alter table public.payments  enable row level security;
alter table public.api_calls enable row level security;
alter table public.waitlist  enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Users may edit their own business details, but never plan, pro_until, invoice_seq or invoice_credits.
revoke update on public.profiles from anon, authenticated;
grant update (business_name, owner_name, phone, address, gstin, upi_id, upi_name, bank, logo_url, accent_color,
              template, business_type, custom_fields, std_fields, default_terms, onboarding_step, onboarded_at)
  on public.profiles to authenticated;

-- Invoices: users read/update/delete their own. New invoices are created only by /api/invoices
-- (service role) after the plan check, so there is no insert policy.
drop policy if exists "own invoices read" on public.invoices;
create policy "own invoices read" on public.invoices for select to authenticated using (user_id = auth.uid());
drop policy if exists "own invoices update" on public.invoices;
create policy "own invoices update" on public.invoices for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own invoices delete" on public.invoices;
create policy "own invoices delete" on public.invoices for delete to authenticated using (user_id = auth.uid());
revoke update on public.invoices from anon, authenticated;
grant update (customer, items, custom_values, total, payment_mode, notes, due_date, status, raw_input)
  on public.invoices to authenticated;

drop policy if exists "own payments read" on public.payments;
create policy "own payments read" on public.payments for select to authenticated using (user_id = auth.uid());
drop policy if exists "own api_calls read" on public.api_calls;
create policy "own api_calls read" on public.api_calls for select to authenticated using (user_id = auth.uid());
-- waitlist: no policies at all, so anon/authenticated can't touch it. /api/waitlist uses the service role.
revoke all on public.waitlist from anon, authenticated;

-- ───────── storage: logos ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 1048576, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "logos own insert" on storage.objects;
create policy "logos own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "logos own update" on storage.objects;
create policy "logos own update" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "logos own delete" on storage.objects;
create policy "logos own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
