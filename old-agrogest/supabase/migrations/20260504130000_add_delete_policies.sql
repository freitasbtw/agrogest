-- Add missing DELETE RLS policies for tables used in the user-data clear endpoint.

drop policy if exists "Users can delete their animal losses"
  on public.animal_losses;
create policy "Users can delete their animal losses"
  on public.animal_losses for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their animal lot losses"
  on public.animal_lot_losses;
create policy "Users can delete their animal lot losses"
  on public.animal_lot_losses for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their expense allocations"
  on public.expense_allocations;
create policy "Users can delete their expense allocations"
  on public.expense_allocations for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their activity logs"
  on public.activity_logs;
create policy "Users can delete their activity logs"
  on public.activity_logs for delete
  using (auth.uid() = user_id);
