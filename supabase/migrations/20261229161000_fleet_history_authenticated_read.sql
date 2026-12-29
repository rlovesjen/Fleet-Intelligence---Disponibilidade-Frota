begin;

grant select on table
  public.fleet_update_batches,
  public.fleet_update_batch_items
to authenticated;

create policy "Admin reads fleet update history"
on public.fleet_update_batches
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Admin reads fleet update history items"
on public.fleet_update_batch_items
for select
to authenticated
using (public.fleet_role() = 'admin');

commit;
