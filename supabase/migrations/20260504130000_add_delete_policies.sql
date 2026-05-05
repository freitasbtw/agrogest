-- Add missing DELETE RLS policies for tables used in the user-data clear endpoint.

create policy "Users can delete their animal losses"
  on public.animal_losses for delete
  using (auth.uid() = user_id);

create policy "Users can delete their animal lot losses"
  on public.animal_lot_losses for delete
  using (auth.uid() = user_id);

create policy "Users can delete their expense allocations"
  on public.expense_allocations for delete
  using (auth.uid() = user_id);

create policy "Users can delete their activity logs"
  on public.activity_logs for delete
  using (auth.uid() = user_id);
