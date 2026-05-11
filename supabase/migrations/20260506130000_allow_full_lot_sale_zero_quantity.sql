-- Repair remote projects where the old animal_lots.quantity > 0 constraint survived.
-- Whole-lot sales must be allowed to leave the lot with zero remaining animals.

alter table public.animal_lots
drop constraint if exists animal_lots_quantity_check;

alter table public.animal_lots
drop constraint if exists animal_lots_quantity_non_negative;

alter table public.animal_lots
add constraint animal_lots_quantity_non_negative
check (quantity >= 0);

alter table public.animal_lots
drop constraint if exists animal_lots_quantity_not_above_initial;

alter table public.animal_lots
add constraint animal_lots_quantity_not_above_initial
check (quantity <= initial_quantity);
