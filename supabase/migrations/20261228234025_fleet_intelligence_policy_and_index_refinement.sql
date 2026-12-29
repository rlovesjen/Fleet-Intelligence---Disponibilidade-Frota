begin;

drop policy "Admin reads all work orders" on public.maintenance_work_orders;
drop policy "Operational reads active equipment work orders"
  on public.maintenance_work_orders;

create policy "Fleet roles read work orders"
on public.maintenance_work_orders
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and exists (
      select 1
      from public.equipment
      where equipment.id = maintenance_work_orders.equipment_id
        and equipment.is_active
    )
  )
);

drop policy "Admin reads all work order history"
  on public.maintenance_work_order_history;
drop policy "Operational reads active work order history"
  on public.maintenance_work_order_history;

create policy "Fleet roles read work order history"
on public.maintenance_work_order_history
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and exists (
      select 1
      from public.maintenance_work_orders work_order
      join public.equipment equipment
        on equipment.id = work_order.equipment_id
      where work_order.id = maintenance_work_order_history.work_order_id
        and equipment.is_active
    )
  )
);

drop policy "Admin reads all operational history"
  on public.equipment_operational_history;
drop policy "Operational reads active operational history"
  on public.equipment_operational_history;

create policy "Fleet roles read operational history"
on public.equipment_operational_history
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and exists (
      select 1
      from public.equipment
      where equipment.id = equipment_operational_history.equipment_id
        and equipment.is_active
    )
  )
);

drop policy "Admin reads all system settings" on public.system_settings;
drop policy "Operational reads operational settings" on public.system_settings;

create policy "Fleet roles read system settings"
on public.system_settings
for select
to authenticated
using (
  public.fleet_role() = 'admin'
  or (
    public.fleet_role() = 'operational'
    and scope = 'operational'
    and is_active
  )
);

create index fleet_update_evaluation_unavailable_items_equipment_id_idx
  on public.fleet_update_evaluation_unavailable_items(equipment_id);

commit;
