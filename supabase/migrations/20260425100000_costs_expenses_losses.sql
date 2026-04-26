create type public.animal_loss_type as enum (
  'perda',
  'morte'
);

create type public.expense_allocation_method as enum (
  'cabecas',
  'peso'
);

alter table public.animal_lots
add column initial_quantity integer,
add column price_per_kg numeric(10, 2) not null default 0,
add column initial_cost numeric(14, 2)
generated always as ((initial_quantity * entry_weight_kg * price_per_kg)) stored;

update public.animal_lots
set initial_quantity = quantity
where initial_quantity is null;

alter table public.animal_lots
alter column initial_quantity set not null,
add constraint animal_lots_initial_quantity_positive
check (initial_quantity > 0),
add constraint animal_lots_quantity_non_negative
check (quantity >= 0),
add constraint animal_lots_price_per_kg_non_negative
check (price_per_kg >= 0),
add constraint animal_lots_quantity_not_above_initial
check (quantity <= initial_quantity);

alter table public.animals
add column dia text,
add column lot_id uuid references public.animal_lots(id) on delete set null,
add column price_per_kg numeric(10, 2) not null default 0,
add column initial_cost numeric(14, 2)
generated always as ((weight_kg * price_per_kg)) stored;

update public.animals
set dia = tag
where dia is null;

alter table public.animals
alter column dia set not null,
add constraint animals_dia_length
check (char_length(dia) between 2 and 80),
add constraint animals_price_per_kg_non_negative
check (price_per_kg >= 0);

create unique index animals_user_id_dia_idx
on public.animals (user_id, dia);

create index animals_user_id_lot_id_idx
on public.animals (user_id, lot_id);

create table public.animal_lot_losses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lot_id uuid not null references public.animal_lots(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  loss_type public.animal_loss_type not null,
  reason text not null check (char_length(reason) between 2 and 240),
  occurred_on date not null,
  created_at timestamptz not null default now()
);

create index animal_lot_losses_user_id_created_at_idx
on public.animal_lot_losses (user_id, created_at desc);

create index animal_lot_losses_user_id_lot_id_idx
on public.animal_lot_losses (user_id, lot_id);

alter table public.animal_lot_losses enable row level security;

create policy "Users can read their animal lot losses"
on public.animal_lot_losses for select
to authenticated
using (user_id = (select auth.uid()));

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

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null check (char_length(description) between 2 and 160),
  expense_date date not null,
  amount numeric(14, 2) not null check (amount > 0),
  allocation_method public.expense_allocation_method not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger expenses_set_updated_at
before update on public.expenses
for each row execute function public.set_updated_at();

create index expenses_user_id_expense_date_idx
on public.expenses (user_id, expense_date desc);

alter table public.expenses enable row level security;

create policy "Users can read their expenses"
on public.expenses for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their expenses"
on public.expenses for insert
to authenticated
with check (user_id = (select auth.uid()));

create table public.expense_allocations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expense_id uuid not null references public.expenses(id) on delete cascade,
  lot_id uuid not null references public.animal_lots(id) on delete restrict,
  basis_value numeric(14, 2) not null check (basis_value > 0),
  allocated_amount numeric(14, 2) not null check (allocated_amount >= 0),
  created_at timestamptz not null default now()
);

create index expense_allocations_user_id_expense_id_idx
on public.expense_allocations (user_id, expense_id);

create index expense_allocations_user_id_lot_id_idx
on public.expense_allocations (user_id, lot_id);

alter table public.expense_allocations enable row level security;

create policy "Users can read their expense allocations"
on public.expense_allocations for select
to authenticated
using (user_id = (select auth.uid()));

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
