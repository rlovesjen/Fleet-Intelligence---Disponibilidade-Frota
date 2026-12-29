begin;

drop policy "Fleet roles can read manufacturers" on public.manufacturers;
drop policy "Fleet roles can read equipment types" on public.equipment_types;
drop policy "Fleet roles can read operational statuses" on public.operational_statuses;
drop policy "Fleet roles can read equipment" on public.equipment;
drop policy "Fleet roles can read equipment status history"
  on public.equipment_status_history;
drop policy "Fleet roles can read system settings" on public.system_settings;

create policy "Admin reads all manufacturers"
on public.manufacturers
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active manufacturers"
on public.manufacturers
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and is_active
);

create policy "Admin reads all equipment types"
on public.equipment_types
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active equipment types"
on public.equipment_types
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and is_active
);

create policy "Admin reads all operational statuses"
on public.operational_statuses
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active operational statuses"
on public.operational_statuses
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and is_active
);

create policy "Admin reads all equipment"
on public.equipment
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active equipment"
on public.equipment
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and is_active
);

create policy "Admin reads all equipment status history"
on public.equipment_status_history
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active equipment status history"
on public.equipment_status_history
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and exists (
    select 1
    from public.equipment
    where equipment.id = equipment_status_history.equipment_id
      and equipment.is_active
  )
);

create policy "Fleet roles can read system settings"
on public.system_settings
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

commit;
