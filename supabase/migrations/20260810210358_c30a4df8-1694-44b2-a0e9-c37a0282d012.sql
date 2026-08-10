create type public.app_role as enum ('admin','user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users can view their own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);
create policy "Admins can view all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(),'admin'));

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  profession text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users can view their own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "Users can insert their own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles
  for update to authenticated using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, profession)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'profession')
  on conflict (id) do nothing;

  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.specialties (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  icon text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.specialties to authenticated;
grant all on public.specialties to service_role;
alter table public.specialties enable row level security;
create policy "Signed-in users can view specialties" on public.specialties
  for select to authenticated using (true);
create policy "Admins can manage specialties" on public.specialties
  for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.guidelines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text,
  specialty_id uuid references public.specialties(id) on delete set null,
  tags text[] not null default '{}',
  version text,
  year int,
  publisher text,
  file_path text not null,
  file_size bigint,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.guidelines to authenticated;
grant all on public.guidelines to service_role;
alter table public.guidelines enable row level security;
create policy "Signed-in users can view guidelines" on public.guidelines
  for select to authenticated using (true);
create policy "Admins can manage guidelines" on public.guidelines
  for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create index guidelines_specialty_idx on public.guidelines (specialty_id);
create index guidelines_tags_idx on public.guidelines using gin (tags);

create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  guideline_id uuid not null references public.guidelines(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, guideline_id)
);
grant select, insert, delete on public.favourites to authenticated;
grant all on public.favourites to service_role;
alter table public.favourites enable row level security;
create policy "Users manage their own favourites" on public.favourites
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger guidelines_updated_at before update on public.guidelines
  for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

insert into public.specialties (name, slug, description, icon, sort_order) values
  ('Internal Medicine','internal-medicine','General medical management and inpatient care','Stethoscope',1),
  ('Cardiology','cardiology','Heart failure, arrhythmias, acute coronary syndromes','HeartPulse',2),
  ('Respiratory','respiratory','Asthma, COPD, pneumonia and oxygen therapy','Wind',3),
  ('Neurology','neurology','Stroke, seizures, headache and neuromuscular disease','Brain',4),
  ('General Surgery','general-surgery','Perioperative care and acute surgical presentations','Scissors',5),
  ('Orthopaedics','orthopaedics','Fractures, joint disease and musculoskeletal trauma','Bone',6),
  ('Obstetrics & Gynaecology','obstetrics-gynaecology','Antenatal, intrapartum and gynaecological care','Baby',7),
  ('Paediatrics','paediatrics','Neonatal and childhood conditions','Blocks',8),
  ('Emergency Medicine','emergency-medicine','Resuscitation, triage and acute presentations','Siren',9),
  ('Anaesthesia & ICU','anaesthesia-icu','Sedation, ventilation and critical care','Activity',10),
  ('Infectious Diseases','infectious-diseases','Antimicrobial stewardship and infection control','Bug',11),
  ('Endocrinology','endocrinology','Diabetes, thyroid and metabolic disorders','Droplets',12),
  ('Pharmacy & Therapeutics','pharmacy-therapeutics','Dosing, interactions and medicines management','Pill',13),
  ('Nursing & Allied Health','nursing-allied-health','Wound care, nutrition, physiotherapy and rehabilitation','HandHeart',14);