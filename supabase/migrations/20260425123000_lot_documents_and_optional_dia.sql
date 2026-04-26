alter table public.animals
alter column dia drop not null;

alter table public.animals
drop constraint if exists animals_dia_length;

alter table public.animals
add constraint animals_dia_length
check (dia is null or char_length(dia) between 2 and 80);

alter table public.animals
add column if not exists gta text,
add column if not exists invoice_number text;

alter table public.animals
drop constraint if exists animals_gta_length;

alter table public.animals
add constraint animals_gta_length
check (gta is null or char_length(gta) between 1 and 80);

alter table public.animals
drop constraint if exists animals_invoice_number_length;

alter table public.animals
add constraint animals_invoice_number_length
check (invoice_number is null or char_length(invoice_number) between 1 and 80);

alter table public.animal_lots
add column if not exists gta text,
add column if not exists invoice_number text;

alter table public.animal_lots
drop constraint if exists animal_lots_gta_length;

alter table public.animal_lots
add constraint animal_lots_gta_length
check (gta is null or char_length(gta) between 1 and 80);

alter table public.animal_lots
drop constraint if exists animal_lots_invoice_number_length;

alter table public.animal_lots
add constraint animal_lots_invoice_number_length
check (invoice_number is null or char_length(invoice_number) between 1 and 80);

alter table public.animal_losses
alter column dia drop not null;
