alter table public.animals
add column if not exists is_active boolean not null default true,
add column if not exists exit_type public.animal_loss_type,
add column if not exists exit_date date,
add column if not exists exit_reason text;

alter table public.animals
drop constraint if exists animals_exit_reason_length;

alter table public.animals
add constraint animals_exit_reason_length
check (exit_reason is null or char_length(exit_reason) between 2 and 240);

create index if not exists animals_user_id_is_active_idx
on public.animals (user_id, is_active);

create table if not exists public.animal_losses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  animal_id uuid references public.animals(id) on delete set null,
  lot_id uuid references public.animal_lots(id) on delete set null,
  dia text not null,
  tag text not null,
  loss_type public.animal_loss_type not null,
  occurred_on date not null,
  reason text not null check (char_length(reason) between 2 and 240),
  created_at timestamptz not null default now()
);

create index if not exists animal_losses_user_id_created_at_idx
on public.animal_losses (user_id, created_at desc);

create index if not exists animal_losses_user_id_animal_id_idx
on public.animal_losses (user_id, animal_id);

create index if not exists animal_losses_user_id_lot_id_idx
on public.animal_losses (user_id, lot_id);

alter table public.animal_losses enable row level security;

drop policy if exists "Users can read their animal losses" on public.animal_losses;
create policy "Users can read their animal losses"
on public.animal_losses for select
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their animal losses" on public.animal_losses;
create policy "Users can create their animal losses"
on public.animal_losses for insert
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
