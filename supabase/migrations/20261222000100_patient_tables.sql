begin;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 100),
  email text not null check (btrim(email) <> ''),
  avatar_url text check (avatar_url like 'https://%' and length(avatar_url) <= 2048),
  date_of_birth date check (date_of_birth between date '1900-01-01' and current_date),
  phone text check (phone ~ '^[+]?[0-9]{7,15}$'),
  gender text check (char_length(btrim(gender)) between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.health_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  record_type text not null check (char_length(btrim(record_type)) between 1 and 80),
  description text check (length(description) <= 4000),
  provider_name text check (length(provider_name) <= 200),
  record_date date not null,
  storage_path text check (storage_path like user_id::text || '/%' and length(storage_path) <= 1024),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  provider_name text check (length(provider_name) <= 200),
  appointment_type text not null check (char_length(btrim(appointment_type)) between 1 and 80),
  appointment_at timestamptz not null,
  location text check (length(location) <= 300),
  notes text check (length(notes) <= 4000),
  status text not null default 'scheduled' check (status in ('scheduled','completed','cancelled','missed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  dosage text not null check (char_length(btrim(dosage)) between 1 and 120),
  frequency text not null check (char_length(btrim(frequency)) between 1 and 120),
  schedule_details jsonb not null default '{}'::jsonb check (jsonb_typeof(schedule_details) = 'object'),
  start_date date not null,
  end_date date check (end_date >= start_date),
  notes text check (length(notes) <= 4000),
  status text not null default 'active' check (status in ('active','paused','completed','stopped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index records_by_owner_date on public.health_records(user_id, record_date desc);
create index visits_by_owner_time on public.appointments(user_id, appointment_at);
create index medications_by_owner_status on public.medications(user_id, status, start_date);

-- Lock down all four tables in the same transaction that creates them.
alter table public.profiles enable row level security;
alter table public.health_records enable row level security;
alter table public.appointments enable row level security;
alter table public.medications enable row level security;
revoke all on public.profiles, public.health_records, public.appointments, public.medications
  from public, anon, authenticated;

create function public.medibridge_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := statement_timestamp();
  return new;
end;
$$;
revoke all on function public.medibridge_touch_updated_at() from public, anon, authenticated;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.medibridge_touch_updated_at();
create trigger records_touch before update on public.health_records
  for each row execute function public.medibridge_touch_updated_at();
create trigger appointments_touch before update on public.appointments
  for each row execute function public.medibridge_touch_updated_at();
create trigger medications_touch before update on public.medications
  for each row execute function public.medibridge_touch_updated_at();
commit;
