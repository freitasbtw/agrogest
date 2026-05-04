create table if not exists public.sale_price_references (
  id uuid primary key default gen_random_uuid(),
  price_per_arroba numeric(12, 2) not null check (price_per_arroba > 0),
  average_weight_kg numeric(12, 2) not null check (average_weight_kg > 0),
  sale_month date not null check (extract(day from sale_month) = 1),
  species public.animal_species not null,
  sex public.animal_lot_sex not null,
  age_range public.animal_lot_age_range not null,
  created_at timestamptz not null default now()
);

create index if not exists sale_price_references_sale_month_idx
on public.sale_price_references (sale_month desc, created_at desc);

create index if not exists sale_price_references_species_sale_month_idx
on public.sale_price_references (species, sale_month desc);

alter table public.sale_price_references enable row level security;

drop policy if exists "Authenticated users can read sale price references"
on public.sale_price_references;
create policy "Authenticated users can read sale price references"
on public.sale_price_references for select
to authenticated
using (true);

create or replace function public.create_sale_price_reference(p_sale_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lot public.animal_lots%rowtype;
  v_reference public.sale_price_references%rowtype;
  v_sale public.lot_sales%rowtype;
begin
  select *
  into v_sale
  from public.lot_sales
  where id = p_sale_id
    and user_id = (select auth.uid());

  if not found then
    raise exception 'Venda nao encontrada para a conta atual.'
      using errcode = 'P0001';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_sale.lot_id
    and user_id = (select auth.uid());

  if not found then
    raise exception 'Lote da venda nao encontrado para a conta atual.'
      using errcode = 'P0001';
  end if;

  insert into public.sale_price_references (
    age_range,
    average_weight_kg,
    price_per_arroba,
    sale_month,
    sex,
    species
  )
  values (
    v_lot.age_range,
    v_sale.average_weight_kg,
    v_sale.price_per_arroba,
    make_date(
      extract(year from v_sale.sale_date)::int,
      extract(month from v_sale.sale_date)::int,
      1
    ),
    v_lot.sex,
    v_lot.species
  )
  returning * into v_reference;

  return jsonb_build_object('reference', to_jsonb(v_reference));
end;
$$;

revoke all on function public.create_sale_price_reference(uuid) from public;
revoke all on function public.create_sale_price_reference(uuid) from anon;
grant execute on function public.create_sale_price_reference(uuid) to authenticated;
