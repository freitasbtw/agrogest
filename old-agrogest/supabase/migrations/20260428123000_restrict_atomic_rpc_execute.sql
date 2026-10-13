revoke execute on function public.create_animal_lot_with_animals(
  public.animal_lot_age_range,
  uuid,
  date,
  public.animal_lot_entry_type,
  numeric,
  uuid,
  text,
  public.animal_health_status,
  text,
  text,
  numeric,
  integer,
  public.animal_lot_sex,
  public.animal_species
) from public;
revoke execute on function public.create_animal_lot_with_animals(
  public.animal_lot_age_range,
  uuid,
  date,
  public.animal_lot_entry_type,
  numeric,
  uuid,
  text,
  public.animal_health_status,
  text,
  text,
  numeric,
  integer,
  public.animal_lot_sex,
  public.animal_species
) from anon;
grant execute on function public.create_animal_lot_with_animals(
  public.animal_lot_age_range,
  uuid,
  date,
  public.animal_lot_entry_type,
  numeric,
  uuid,
  text,
  public.animal_health_status,
  text,
  text,
  numeric,
  integer,
  public.animal_lot_sex,
  public.animal_species
) to authenticated;

revoke execute on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) from public;
revoke execute on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) from anon;
grant execute on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) to authenticated;

revoke execute on function public.record_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) from public;
revoke execute on function public.record_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) from anon;
grant execute on function public.record_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) to authenticated;

revoke execute on function public.record_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) from public;
revoke execute on function public.record_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) from anon;
grant execute on function public.record_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) to authenticated;
