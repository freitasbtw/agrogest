-- Allow expense maintenance routes and the "clear all data" action to remove
-- expense rows owned by the authenticated user.

drop policy if exists "Users can update their expenses" on public.expenses;
create policy "Users can update their expenses"
  on public.expenses for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete their expenses" on public.expenses;
create policy "Users can delete their expenses"
  on public.expenses for delete
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can delete their expense allocations" on public.expense_allocations;
create policy "Users can delete their expense allocations"
  on public.expense_allocations for delete
  to authenticated
  using (user_id = (select auth.uid()));
