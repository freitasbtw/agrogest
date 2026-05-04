alter table public.lot_sales
add column if not exists quantity_sold integer;

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where connamespace = 'public'::regnamespace
      and conrelid = 'public.animal_lots'::regclass
      and conname = 'animal_lots_quantity_check'
  ) then
    alter table public.animal_lots
      drop constraint animal_lots_quantity_check;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where connamespace = 'public'::regnamespace
      and conrelid = 'public.animal_lots'::regclass
      and conname = 'animal_lots_quantity_non_negative'
  ) then
    alter table public.animal_lots
      add constraint animal_lots_quantity_non_negative check (quantity >= 0);
  end if;
end;
$$;

update public.lot_sales
set quantity_sold = greatest(
  1,
  coalesce(nullif(animal_lots.quantity, 0), animal_lots.initial_quantity)
)
from public.animal_lots
where lot_sales.lot_id = animal_lots.id
  and lot_sales.quantity_sold is null;

update public.lot_sales
set quantity_sold = 1
where quantity_sold is null;

update public.animal_lots
set quantity = 0
where quantity > 0
  and exists (
    select 1
    from public.lot_sales
    where lot_sales.lot_id = animal_lots.id
      and lot_sales.user_id = animal_lots.user_id
  );

alter table public.lot_sales
alter column quantity_sold set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where connamespace = 'public'::regnamespace
      and conrelid = 'public.lot_sales'::regclass
      and conname = 'lot_sales_quantity_sold_positive'
  ) then
    alter table public.lot_sales
      add constraint lot_sales_quantity_sold_positive check (quantity_sold > 0);
  end if;
end;
$$;

create or replace function public.record_lot_sale(
  p_average_weight_kg numeric,
  p_buyer_name text,
  p_disclassification_discount numeric,
  p_lot_id uuid,
  p_price_per_arroba numeric,
  p_sale_date date
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_sale public.lot_sales%rowtype;
  v_gross_revenue numeric;
  v_funrural_amount numeric;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = p_lot_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Lote nao encontrado para a conta atual.';
  end if;

  if v_lot.quantity <= 0 then
    raise exception 'O lote selecionado nao possui saldo de animais.';
  end if;

  if exists (
    select 1
    from public.lot_sales
    where lot_id = v_lot.id
      and user_id = v_user_id
  ) then
    raise exception 'Este lote ja possui uma venda registrada.';
  end if;

  v_gross_revenue :=
    (v_lot.quantity * p_average_weight_kg * p_price_per_arroba) / 15;
  v_funrural_amount := v_gross_revenue * 0.0163;

  if p_disclassification_discount > v_gross_revenue - v_funrural_amount then
    raise exception 'O desconto por desclassificacao nao pode superar o valor apos Funrural.';
  end if;

  insert into public.lot_sales (
    average_weight_kg,
    buyer_name,
    disclassification_discount,
    lot_id,
    price_per_arroba,
    quantity_sold,
    sale_date,
    user_id
  )
  values (
    p_average_weight_kg,
    p_buyer_name,
    p_disclassification_discount,
    v_lot.id,
    p_price_per_arroba,
    v_lot.quantity,
    p_sale_date,
    v_user_id
  )
  returning * into v_sale;

  update public.animal_lots
  set quantity = 0
  where id = v_lot.id
    and user_id = v_user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'lot', to_jsonb(v_updated_lot),
    'sale', to_jsonb(v_sale)
  );
end;
$$;

create or replace function public.undo_lot_sale(p_sale_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_sale public.lot_sales%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_sale
  from public.lot_sales
  where id = p_sale_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Venda nao encontrada para a conta atual.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_sale.lot_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Lote da venda nao encontrado para a conta atual.';
  end if;

  if v_lot.quantity + v_sale.quantity_sold > v_lot.initial_quantity then
    raise exception 'O saldo do lote nao pode ultrapassar a quantidade inicial.';
  end if;

  delete from public.lot_sales
  where id = v_sale.id
    and user_id = v_user_id;

  update public.animal_lots
  set quantity = quantity + v_sale.quantity_sold
  where id = v_lot.id
    and user_id = v_user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'lot', to_jsonb(v_updated_lot),
    'sale', to_jsonb(v_sale)
  );
end;
$$;

revoke all on function public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  date
) from public;
revoke all on function public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  date
) from anon;
grant execute on function public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  date
) to authenticated;

revoke all on function public.undo_lot_sale(uuid) from public;
revoke all on function public.undo_lot_sale(uuid) from anon;
grant execute on function public.undo_lot_sale(uuid) to authenticated;
