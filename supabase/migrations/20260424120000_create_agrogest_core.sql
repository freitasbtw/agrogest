create type public.farm_culture_type as enum (
  'soja',
  'milho',
  'cafe',
  'cana',
  'algodao',
  'pastagem',
  'misto',
  'outro'
);

create type public.animal_species as enum (
  'bovino',
  'suino',
  'ovino',
  'caprino',
  'equino',
  'aves',
  'outro'
);

create type public.animal_health_status as enum (
  'saudavel',
  'observacao',
  'tratamento',
  'quarentena'
);

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  location text not null check (char_length(location) between 2 and 160),
  area_hectares numeric(12, 2) not null check (area_hectares >= 0),
  culture_type public.farm_culture_type not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.animals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  tag text not null check (char_length(tag) between 2 and 80),
  species public.animal_species not null,
  age_months integer not null check (age_months >= 0),
  weight_kg numeric(10, 2) not null check (weight_kg > 0),
  health_status public.animal_health_status not null default 'saudavel',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index farms_user_id_created_at_idx on public.farms (user_id, created_at desc);
create index farms_user_id_culture_type_idx on public.farms (user_id, culture_type);
create index animals_farm_id_idx on public.animals (farm_id);
create index animals_user_id_created_at_idx on public.animals (user_id, created_at desc);
create index animals_user_id_farm_id_idx on public.animals (user_id, farm_id);
create index animals_user_id_health_status_idx on public.animals (user_id, health_status);
create index animals_user_id_species_idx on public.animals (user_id, species);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger farms_set_updated_at
before update on public.farms
for each row execute function public.set_updated_at();

create trigger animals_set_updated_at
before update on public.animals
for each row execute function public.set_updated_at();

alter table public.farms enable row level security;
alter table public.animals enable row level security;

create policy "Users can read their farms"
on public.farms for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their farms"
on public.farms for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update their farms"
on public.farms for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users can delete their farms"
on public.farms for delete
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can read their animals"
on public.animals for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their animals"
on public.animals for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and (
    farm_id is null
    or exists (
      select 1
      from public.farms
      where farms.id = animals.farm_id
        and farms.user_id = (select auth.uid())
    )
  )
);

create policy "Users can update their animals"
on public.animals for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (
    farm_id is null
    or exists (
      select 1
      from public.farms
      where farms.id = animals.farm_id
        and farms.user_id = (select auth.uid())
    )
  )
);

create policy "Users can delete their animals"
on public.animals for delete
to authenticated
using (user_id = (select auth.uid()));
