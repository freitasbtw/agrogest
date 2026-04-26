create table public.lot_sales (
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

create trigger lot_sales_set_updated_at
before update on public.lot_sales
for each row execute function public.set_updated_at();

create index lot_sales_user_id_sale_date_idx
on public.lot_sales (user_id, sale_date desc);

create index lot_sales_user_id_lot_id_idx
on public.lot_sales (user_id, lot_id);

alter table public.lot_sales enable row level security;

create policy "Users can read their lot sales"
on public.lot_sales for select
to authenticated
using (user_id = (select auth.uid()));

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

create policy "Users can delete their lot sales"
on public.lot_sales for delete
to authenticated
using (user_id = (select auth.uid()));
