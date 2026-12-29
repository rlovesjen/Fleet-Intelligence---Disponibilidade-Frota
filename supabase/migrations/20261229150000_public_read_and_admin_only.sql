begin;

create policy "Public reads active manufacturers"
on public.manufacturers
for select
to anon
using (is_active);

create policy "Public reads active equipment types"
on public.equipment_types
for select
to anon
using (is_active);

create policy "Public reads active operational statuses"
on public.operational_statuses
for select
to anon
using (is_active);

create policy "Public reads active equipment"
on public.equipment
for select
to anon
using (is_active);

grant select on table
  public.manufacturers,
  public.equipment_types,
  public.operational_statuses,
  public.equipment
to anon;

grant select on table
  public.v_fleet_equipment,
  public.v_fleet_summary,
  public.v_fleet_status_distribution,
  public.v_fleet_by_manufacturer
to anon;

commit;
