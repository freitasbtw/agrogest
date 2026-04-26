create table public.animal_breeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  species public.animal_species not null,
  name text not null check (char_length(name) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index animal_breeds_user_species_name_idx
on public.animal_breeds (user_id, species, lower(name));

create index animal_breeds_user_id_created_at_idx
on public.animal_breeds (user_id, created_at desc);

create trigger animal_breeds_set_updated_at
before update on public.animal_breeds
for each row execute function public.set_updated_at();

alter table public.animal_breeds enable row level security;

create policy "Users can read their animal breeds"
on public.animal_breeds for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their animal breeds"
on public.animal_breeds for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update their animal breeds"
on public.animal_breeds for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users can delete their animal breeds"
on public.animal_breeds for delete
to authenticated
using (user_id = (select auth.uid()));

insert into public.animal_breeds (user_id, species, name)
select distinct user_id, species, breed
from public.animal_lots
where breed is not null
  and btrim(breed) <> ''
on conflict do nothing;

alter table public.animals
add column breed_id uuid references public.animal_breeds(id) on delete restrict,
add column age_range public.animal_lot_age_range,
add column entry_type public.animal_lot_entry_type,
add column entry_date date;

update public.animals
set age_range = case
  when age_months <= 4 then '0_4'::public.animal_lot_age_range
  when age_months <= 12 then '5_12'::public.animal_lot_age_range
  when age_months <= 24 then '13_24'::public.animal_lot_age_range
  when age_months <= 36 then '25_36'::public.animal_lot_age_range
  else '36_plus'::public.animal_lot_age_range
end,
entry_type = 'compra'::public.animal_lot_entry_type,
entry_date = created_at::date
where age_range is null
   or entry_type is null
   or entry_date is null;

alter table public.animals
alter column age_range set not null,
alter column entry_type set not null,
alter column entry_type set default 'compra',
alter column entry_date set not null,
alter column entry_date set default current_date;

alter table public.animals
drop column age_months;

alter table public.animal_lots
add column breed_id uuid references public.animal_breeds(id) on delete restrict,
add column entry_weight_kg numeric(10, 2);

update public.animal_lots
set breed_id = animal_breeds.id
from public.animal_breeds
where animal_lots.breed_id is null
  and animal_breeds.user_id = animal_lots.user_id
  and animal_breeds.species = animal_lots.species
  and lower(animal_breeds.name) = lower(animal_lots.breed);

update public.animal_lots
set entry_weight_kg = 1
where entry_weight_kg is null;

alter table public.animal_lots
alter column breed_id set not null,
alter column entry_weight_kg set not null;

alter table public.animal_lots
add constraint animal_lots_entry_weight_kg_positive
check (entry_weight_kg > 0);

alter table public.animal_lots
drop column breed;

create index animals_user_id_breed_id_idx
on public.animals (user_id, breed_id);

create index animals_user_id_entry_date_idx
on public.animals (user_id, entry_date desc);

create index animal_lots_user_id_breed_id_idx
on public.animal_lots (user_id, breed_id);

drop policy "Users can create their animals" on public.animals;
drop policy "Users can update their animals" on public.animals;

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
  and (
    breed_id is null
    or exists (
      select 1
      from public.animal_breeds
      where animal_breeds.id = animals.breed_id
        and animal_breeds.user_id = (select auth.uid())
        and animal_breeds.species = animals.species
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
  and (
    breed_id is null
    or exists (
      select 1
      from public.animal_breeds
      where animal_breeds.id = animals.breed_id
        and animal_breeds.user_id = (select auth.uid())
        and animal_breeds.species = animals.species
    )
  )
);

drop policy "Users can create their animal lots" on public.animal_lots;
drop policy "Users can update their animal lots" on public.animal_lots;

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
  and exists (
    select 1
    from public.animal_breeds
    where animal_breeds.id = animal_lots.breed_id
      and animal_breeds.user_id = (select auth.uid())
      and animal_breeds.species = animal_lots.species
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
  and exists (
    select 1
    from public.animal_breeds
    where animal_breeds.id = animal_lots.breed_id
      and animal_breeds.user_id = (select auth.uid())
      and animal_breeds.species = animal_lots.species
  )
);
