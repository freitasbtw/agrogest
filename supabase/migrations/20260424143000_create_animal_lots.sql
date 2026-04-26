alter type public.farm_culture_type add value if not exists 'recria_engorda';

create type public.animal_lot_entry_type as enum (
  'compra',
  'nascimento'
);

create type public.animal_lot_sex as enum (
  'macho',
  'femea',
  'misto'
);

create type public.animal_lot_age_range as enum (
  '0_4',
  '5_12',
  '13_24',
  '25_36',
  '36_plus'
);

create table public.animal_lots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  name text not null check (char_length(name) between 2 and 80),
  species public.animal_species not null,
  breed text not null check (char_length(breed) between 2 and 80),
  sex public.animal_lot_sex not null,
  quantity integer not null check (quantity > 0),
  entry_type public.animal_lot_entry_type not null,
  age_range public.animal_lot_age_range not null,
  entry_date date not null,
  health_status public.animal_health_status not null default 'saudavel',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index animal_lots_user_id_created_at_idx on public.animal_lots (user_id, created_at desc);
create index animal_lots_user_id_entry_date_idx on public.animal_lots (user_id, entry_date desc);
create index animal_lots_user_id_farm_id_idx on public.animal_lots (user_id, farm_id);
create index animal_lots_farm_id_idx on public.animal_lots (farm_id);
create index animal_lots_user_id_species_idx on public.animal_lots (user_id, species);
create index animal_lots_user_id_health_status_idx on public.animal_lots (user_id, health_status);

create trigger animal_lots_set_updated_at
before update on public.animal_lots
for each row execute function public.set_updated_at();

alter table public.animal_lots enable row level security;

create policy "Users can read their animal lots"
on public.animal_lots for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their animal lots"
on public.animal_lots for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and (
    farm_id is null
    or exists (
      select 1
      from public.farms
      where farms.id = animal_lots.farm_id
        and farms.user_id = (select auth.uid())
    )
  )
);

create policy "Users can update their animal lots"
on public.animal_lots for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (
    farm_id is null
    or exists (
      select 1
      from public.farms
      where farms.id = animal_lots.farm_id
        and farms.user_id = (select auth.uid())
    )
  )
);

create policy "Users can delete their animal lots"
on public.animal_lots for delete
to authenticated
using (user_id = (select auth.uid()));

