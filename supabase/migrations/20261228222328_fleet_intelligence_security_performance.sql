begin;

drop policy "Admin reads all manufacturers" on public.manufacturers;
drop policy "Operational reads active manufacturers" on public.manufacturers;

create policy "Fleet roles read manufacturers"
on public.manufacturers
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and is_active
  )
);

drop policy "Admin reads all equipment types" on public.equipment_types;
drop policy "Operational reads active equipment types" on public.equipment_types;

create policy "Fleet roles read equipment types"
on public.equipment_types
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and is_active
  )
);

drop policy "Admin reads all operational statuses"
  on public.operational_statuses;
drop policy "Operational reads active operational statuses"
  on public.operational_statuses;

create policy "Fleet roles read operational statuses"
on public.operational_statuses
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and is_active
  )
);

drop policy "Admin reads all equipment" on public.equipment;
drop policy "Operational reads active equipment" on public.equipment;

create policy "Fleet roles read equipment"
on public.equipment
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and is_active
  )
);

drop policy "Admin reads all equipment status history"
  on public.equipment_status_history;
drop policy "Operational reads active equipment status history"
  on public.equipment_status_history;

create policy "Fleet roles read equipment status history"
on public.equipment_status_history
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and exists (
      select 1
      from public.equipment
      where equipment.id = equipment_status_history.equipment_id
        and equipment.is_active
    )
  )
);

create index equipment_status_history_previous_status_id_idx
  on public.equipment_status_history(previous_status_id);

create index equipment_status_history_new_status_id_idx
  on public.equipment_status_history(new_status_id);

revoke all on function public.record_equipment_status_change()
from public, anon, authenticated;

revoke all on function public.set_updated_at()
from public, anon, authenticated;

commit;
