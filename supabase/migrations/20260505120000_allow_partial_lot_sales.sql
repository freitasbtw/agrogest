alter table public.lot_sales
add column if not exists quantity_sold integer;

update public.lot_sales
set quantity_sold = greatest(
  1,
  coalesce(quantity_sold, animal_lots.initial_quantity)
)
from public.animal_lots
where lot_sales.lot_id = animal_lots.id
  and lot_sales.quantity_sold is null;

update public.lot_sales
set quantity_sold = 1
where quantity_sold is null;

alter table public.lot_sales
alter column quantity_sold set not null;

alter table public.lot_sales
drop constraint if exists lot_sales_user_lot_unique;

create index if not exists lot_sales_user_id_lot_id_sale_date_idx
on public.lot_sales (user_id, lot_id, sale_date desc, created_at desc);

drop function if exists public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  date
);

create or replace function public.record_lot_sale(
  p_average_weight_kg numeric,
  p_buyer_name text,
  p_disclassification_discount numeric,
  p_lot_id uuid,
  p_price_per_arroba numeric,
  p_quantity_sold integer,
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

  if p_quantity_sold is null or p_quantity_sold <= 0 then
    raise exception 'A quantidade vendida deve ser maior que zero.';
  end if;

  if p_quantity_sold > v_lot.quantity then
    raise exception 'A quantidade vendida nao pode superar o saldo do lote.';
  end if;

  v_gross_revenue :=
    (p_quantity_sold * p_average_weight_kg * p_price_per_arroba) / 15;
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
    p_quantity_sold,
    p_sale_date,
    v_user_id
  )
  returning * into v_sale;

  update public.animal_lots
  set quantity = quantity - p_quantity_sold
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
  integer,
  date
) from public;
revoke all on function public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  integer,
  date
) from anon;
grant execute on function public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  integer,
  date
) to authenticated;
