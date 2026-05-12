do $$
begin
  create type public.farm_culture_type as enum (
    'soja',
    'milho',
    'cafe',
    'cana',
    'algodao',
    'pastagem',
    'misto',
    'outro',
    'recria_engorda'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.animal_species as enum (
    'bovino',
    'suino',
    'ovino',
    'caprino',
    'equino',
    'aves',
    'outro'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.animal_health_status as enum (
    'saudavel',
    'observacao',
    'tratamento',
    'quarentena'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.animal_lot_entry_type as enum (
    'compra',
    'nascimento'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.animal_lot_sex as enum (
    'macho',
    'femea',
    'misto'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.animal_lot_age_range as enum (
    '0_4',
    '5_12',
    '13_24',
    '25_36',
    '36_plus'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.animal_loss_type as enum (
    'perda',
    'morte'
  );
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.expense_allocation_method as enum (
    'cabecas',
    'peso'
  );
exception
  when duplicate_object then null;
end;
$$;

create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  location text not null check (char_length(location) between 2 and 160),
  area_hectares numeric(12, 2) not null check (area_hectares >= 0),
  culture_type public.farm_culture_type not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.animal_breeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  species public.animal_species not null,
  name text not null check (char_length(name) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.animal_lots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  name text not null check (char_length(name) between 2 and 80),
  species public.animal_species not null,
  breed_id uuid not null references public.animal_breeds(id) on delete restrict,
  sex public.animal_lot_sex not null,
  quantity integer not null,
  initial_quantity integer not null,
  entry_type public.animal_lot_entry_type not null,
  age_range public.animal_lot_age_range not null,
  entry_date date not null,
  entry_weight_kg numeric(10, 2) not null,
  price_per_kg numeric(10, 2) not null default 0,
  initial_cost numeric(14, 2)
    generated always as ((initial_quantity * entry_weight_kg * price_per_kg)) stored,
  gta text,
  invoice_number text,
  health_status public.animal_health_status not null default 'saudavel',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint animal_lots_initial_quantity_positive check (initial_quantity > 0),
  constraint animal_lots_quantity_non_negative check (quantity >= 0),
  constraint animal_lots_quantity_not_above_initial check (quantity <= initial_quantity),
  constraint animal_lots_entry_weight_kg_positive check (entry_weight_kg > 0),
  constraint animal_lots_price_per_kg_non_negative check (price_per_kg >= 0),
  constraint animal_lots_gta_length check (gta is null or char_length(gta) between 1 and 80),
  constraint animal_lots_invoice_number_length check (
    invoice_number is null or char_length(invoice_number) between 1 and 80
  )
);

create table if not exists public.animals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  tag text not null check (char_length(tag) between 2 and 80),
  dia text,
  species public.animal_species not null,
  breed_id uuid references public.animal_breeds(id) on delete restrict,
  lot_id uuid references public.animal_lots(id) on delete set null,
  age_range public.animal_lot_age_range not null,
  entry_type public.animal_lot_entry_type not null default 'compra',
  entry_date date not null default current_date,
  weight_kg numeric(10, 2) not null check (weight_kg > 0),
  price_per_kg numeric(10, 2) not null default 0,
  initial_cost numeric(14, 2)
    generated always as ((weight_kg * price_per_kg)) stored,
  gta text,
  invoice_number text,
  health_status public.animal_health_status not null default 'saudavel',
  is_active boolean not null default true,
  exit_type public.animal_loss_type,
  exit_date date,
  exit_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint animals_dia_length check (dia is null or char_length(dia) between 2 and 80),
  constraint animals_price_per_kg_non_negative check (price_per_kg >= 0),
  constraint animals_gta_length check (gta is null or char_length(gta) between 1 and 80),
  constraint animals_invoice_number_length check (
    invoice_number is null or char_length(invoice_number) between 1 and 80
  ),
  constraint animals_exit_reason_length check (
    exit_reason is null or char_length(exit_reason) between 2 and 240
  )
);

create table if not exists public.animal_lot_losses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lot_id uuid not null references public.animal_lots(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  loss_type public.animal_loss_type not null,
  reason text not null check (char_length(reason) between 2 and 240),
  occurred_on date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.animal_losses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  animal_id uuid references public.animals(id) on delete set null,
  lot_id uuid references public.animal_lots(id) on delete set null,
  dia text,
  tag text not null,
  loss_type public.animal_loss_type not null,
  occurred_on date not null,
  reason text not null check (char_length(reason) between 2 and 240),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null check (char_length(description) between 2 and 160),
  expense_date date not null,
  amount numeric(14, 2) not null check (amount > 0),
  allocation_method public.expense_allocation_method not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expense_allocations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expense_id uuid not null references public.expenses(id) on delete cascade,
  lot_id uuid not null references public.animal_lots(id) on delete restrict,
  basis_value numeric(14, 2) not null check (basis_value > 0),
  allocated_amount numeric(14, 2) not null check (allocated_amount >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.lot_sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lot_id uuid not null references public.animal_lots(id) on delete restrict,
  sale_date date not null,
  buyer_name text not null check (char_length(buyer_name) between 2 and 160),
  average_weight_kg numeric(10, 2) not null check (average_weight_kg > 0),
  price_per_arroba numeric(12, 2) not null check (price_per_arroba > 0),
  disclassification_discount numeric(14, 2) not null default 0 check (disclassification_discount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lot_sales_user_lot_unique unique (user_id, lot_id)
);

create index if not exists farms_user_id_created_at_idx on public.farms (user_id, created_at desc);
create index if not exists farms_user_id_culture_type_idx on public.farms (user_id, culture_type);

create unique index if not exists animal_breeds_user_species_name_idx
on public.animal_breeds (user_id, species, lower(name));
create index if not exists animal_breeds_user_id_created_at_idx
on public.animal_breeds (user_id, created_at desc);

create index if not exists animal_lots_user_id_created_at_idx on public.animal_lots (user_id, created_at desc);
create index if not exists animal_lots_user_id_entry_date_idx on public.animal_lots (user_id, entry_date desc);
create index if not exists animal_lots_user_id_farm_id_idx on public.animal_lots (user_id, farm_id);
create index if not exists animal_lots_farm_id_idx on public.animal_lots (farm_id);
create index if not exists animal_lots_user_id_species_idx on public.animal_lots (user_id, species);
create index if not exists animal_lots_user_id_health_status_idx on public.animal_lots (user_id, health_status);
create index if not exists animal_lots_user_id_breed_id_idx on public.animal_lots (user_id, breed_id);

create index if not exists animals_farm_id_idx on public.animals (farm_id);
create index if not exists animals_user_id_created_at_idx on public.animals (user_id, created_at desc);
create index if not exists animals_user_id_farm_id_idx on public.animals (user_id, farm_id);
create index if not exists animals_user_id_health_status_idx on public.animals (user_id, health_status);
create index if not exists animals_user_id_species_idx on public.animals (user_id, species);
create index if not exists animals_user_id_breed_id_idx on public.animals (user_id, breed_id);
create index if not exists animals_user_id_entry_date_idx on public.animals (user_id, entry_date desc);
create unique index if not exists animals_user_id_dia_idx on public.animals (user_id, dia);
create index if not exists animals_user_id_lot_id_idx on public.animals (user_id, lot_id);
create index if not exists animals_user_id_is_active_idx on public.animals (user_id, is_active);

create index if not exists animal_lot_losses_user_id_created_at_idx
on public.animal_lot_losses (user_id, created_at desc);
create index if not exists animal_lot_losses_user_id_lot_id_idx
on public.animal_lot_losses (user_id, lot_id);

create index if not exists animal_losses_user_id_created_at_idx
on public.animal_losses (user_id, created_at desc);
create index if not exists animal_losses_user_id_animal_id_idx
on public.animal_losses (user_id, animal_id);
create index if not exists animal_losses_user_id_lot_id_idx
on public.animal_losses (user_id, lot_id);

create index if not exists expenses_user_id_expense_date_idx
on public.expenses (user_id, expense_date desc);

create index if not exists expense_allocations_user_id_expense_id_idx
on public.expense_allocations (user_id, expense_id);
create index if not exists expense_allocations_user_id_lot_id_idx
on public.expense_allocations (user_id, lot_id);

create index if not exists lot_sales_user_id_sale_date_idx
on public.lot_sales (user_id, sale_date desc);
create index if not exists lot_sales_user_id_lot_id_idx
on public.lot_sales (user_id, lot_id);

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

drop trigger if exists farms_set_updated_at on public.farms;

create trigger farms_set_updated_at
before update on public.farms
for each row execute function public.set_updated_at();

drop trigger if exists animal_breeds_set_updated_at on public.animal_breeds;

create trigger animal_breeds_set_updated_at
before update on public.animal_breeds
for each row execute function public.set_updated_at();

drop trigger if exists animal_lots_set_updated_at on public.animal_lots;

create trigger animal_lots_set_updated_at
before update on public.animal_lots
for each row execute function public.set_updated_at();

drop trigger if exists animals_set_updated_at on public.animals;

create trigger animals_set_updated_at
before update on public.animals
for each row execute function public.set_updated_at();

drop trigger if exists expenses_set_updated_at on public.expenses;

create trigger expenses_set_updated_at
before update on public.expenses
for each row execute function public.set_updated_at();

drop trigger if exists lot_sales_set_updated_at on public.lot_sales;

create trigger lot_sales_set_updated_at
before update on public.lot_sales
for each row execute function public.set_updated_at();

alter table public.farms enable row level security;
alter table public.animal_breeds enable row level security;
alter table public.animal_lots enable row level security;
alter table public.animals enable row level security;
alter table public.animal_lot_losses enable row level security;
alter table public.animal_losses enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_allocations enable row level security;
alter table public.lot_sales enable row level security;

drop policy if exists "Users can read their farms" on public.farms;

create policy "Users can read their farms"
on public.farms for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their farms" on public.farms;

create policy "Users can create their farms"
on public.farms for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their farms" on public.farms;

create policy "Users can update their farms"
on public.farms for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete their farms" on public.farms;

create policy "Users can delete their farms"
on public.farms for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can read their animal breeds" on public.animal_breeds;

create policy "Users can read their animal breeds"
on public.animal_breeds for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their animal breeds" on public.animal_breeds;

create policy "Users can create their animal breeds"
on public.animal_breeds for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their animal breeds" on public.animal_breeds;

create policy "Users can update their animal breeds"
on public.animal_breeds for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete their animal breeds" on public.animal_breeds;

create policy "Users can delete their animal breeds"
on public.animal_breeds for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can read their animal lots" on public.animal_lots;

create policy "Users can read their animal lots"
on public.animal_lots for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their animal lots" on public.animal_lots;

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

drop policy if exists "Users can update their animal lots" on public.animal_lots;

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

drop policy if exists "Users can delete their animal lots" on public.animal_lots;

create policy "Users can delete their animal lots"
on public.animal_lots for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can read their animals" on public.animals;

create policy "Users can read their animals"
on public.animals for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their animals" on public.animals;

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

drop policy if exists "Users can update their animals" on public.animals;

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

drop policy if exists "Users can delete their animals" on public.animals;

create policy "Users can delete their animals"
on public.animals for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can read their animal lot losses" on public.animal_lot_losses;

create policy "Users can read their animal lot losses"
on public.animal_lot_losses for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their animal lot losses" on public.animal_lot_losses;

create policy "Users can create their animal lot losses"
on public.animal_lot_losses for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.animal_lots
    where animal_lots.id = animal_lot_losses.lot_id
      and animal_lots.user_id = (select auth.uid())
  )
);

drop policy if exists "Users can read their animal losses" on public.animal_losses;

create policy "Users can read their animal losses"
on public.animal_losses for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their animal losses" on public.animal_losses;

create policy "Users can create their animal losses"
on public.animal_losses for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and (
    animal_id is null
    or exists (
      select 1
      from public.animals
      where animals.id = animal_losses.animal_id
        and animals.user_id = (select auth.uid())
    )
  )
  and (
    lot_id is null
    or exists (
      select 1
      from public.animal_lots
      where animal_lots.id = animal_losses.lot_id
        and animal_lots.user_id = (select auth.uid())
    )
  )
);

drop policy if exists "Users can read their expenses" on public.expenses;

create policy "Users can read their expenses"
on public.expenses for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their expenses" on public.expenses;

create policy "Users can create their expenses"
on public.expenses for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can read their expense allocations" on public.expense_allocations;

create policy "Users can read their expense allocations"
on public.expense_allocations for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their expense allocations" on public.expense_allocations;

create policy "Users can create their expense allocations"
on public.expense_allocations for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.expenses
    where expenses.id = expense_allocations.expense_id
      and expenses.user_id = (select auth.uid())
  )
  and exists (
    select 1
    from public.animal_lots
    where animal_lots.id = expense_allocations.lot_id
      and animal_lots.user_id = (select auth.uid())
  )
);

drop policy if exists "Users can read their lot sales" on public.lot_sales;

create policy "Users can read their lot sales"
on public.lot_sales for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their lot sales" on public.lot_sales;

create policy "Users can create their lot sales"
on public.lot_sales for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.animal_lots
    where animal_lots.id = lot_sales.lot_id
      and animal_lots.user_id = (select auth.uid())
  )
);

drop policy if exists "Users can update their lot sales" on public.lot_sales;

create policy "Users can update their lot sales"
on public.lot_sales for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.animal_lots
    where animal_lots.id = lot_sales.lot_id
      and animal_lots.user_id = (select auth.uid())
  )
);

drop policy if exists "Users can delete their lot sales" on public.lot_sales;

create policy "Users can delete their lot sales"
on public.lot_sales for delete
to authenticated
using (user_id = (select auth.uid()));
