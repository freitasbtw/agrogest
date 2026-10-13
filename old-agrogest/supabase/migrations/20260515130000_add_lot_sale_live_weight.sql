alter table public.lot_sales
add column if not exists average_live_weight_kg numeric(10, 2);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.lot_sales'::regclass
      and conname = 'lot_sales_average_live_weight_kg_positive'
  ) then
    alter table public.lot_sales
      add constraint lot_sales_average_live_weight_kg_positive
      check (
        average_live_weight_kg is null
        or average_live_weight_kg > 0
      );
  end if;
end $$;
