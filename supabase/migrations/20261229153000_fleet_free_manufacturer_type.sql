begin;

alter table public.equipment
  add column if not exists manufacturer_text text,
  add column if not exists equipment_type_text text;

update public.equipment equipment
set manufacturer_text = manufacturer.name
from public.manufacturers manufacturer
where equipment.manufacturer_id = manufacturer.id
  and equipment.manufacturer_text is null;

update public.equipment equipment
set equipment_type_text = equipment_type.name
from public.equipment_types equipment_type
where equipment.equipment_type_id = equipment_type.id
  and equipment.equipment_type_text is null;

create or replace view public.v_fleet_equipment
with (security_invoker = true)
as
select
  e.id,
  e.original_code,
  coalesce(e.manufacturer_text, m.name) as manufacturer_name,
  e.model,
  coalesce(e.equipment_type_text, et.name) as equipment_type_name,
  os.name as operational_status_name,
  os.availability,
  e.status_effective_at,
  e.observations,
  e.is_active,
  e.created_at,
  e.updated_at
from public.equipment e
left join public.manufacturers m on m.id = e.manufacturer_id
left join public.equipment_types et on et.id = e.equipment_type_id
join public.operational_statuses os on os.id = e.operational_status_id;

grant select on table public.v_fleet_equipment to anon, authenticated;

create function public.fleet_admin_upsert_equipment_free_fields(
  p_id uuid,
  p_original_code text,
  p_manufacturer_text text,
  p_model text,
  p_equipment_type_text text,
  p_operational_status_id uuid,
  p_status_effective_at timestamptz,
  p_observations text,
  p_is_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  result_id uuid;
begin
  if public.fleet_role() <> 'admin' then
    raise exception 'Acesso administrativo não autorizado.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.operational_statuses
    where id = p_operational_status_id and is_active
  ) then
    raise exception 'Status operacional inexistente ou inativo.' using errcode = 'P0002';
  end if;

  perform pg_catalog.set_config('app.fleet_change_origin', 'admin', true);

  if p_id is null then
    insert into public.equipment (
      original_code,
      manufacturer_text,
      model,
      equipment_type_text,
      operational_status_id,
      status_effective_at,
      observations,
      is_active
    )
    values (
      p_original_code,
      nullif(btrim(p_manufacturer_text), ''),
      nullif(btrim(p_model), ''),
      nullif(btrim(p_equipment_type_text), ''),
      p_operational_status_id,
      p_status_effective_at,
      p_observations,
      p_is_active
    )
    returning id into result_id;
  else
    update public.equipment
    set
      original_code = p_original_code,
      manufacturer_text = nullif(btrim(p_manufacturer_text), ''),
      manufacturer_id = null,
      model = nullif(btrim(p_model), ''),
      equipment_type_text = nullif(btrim(p_equipment_type_text), ''),
      equipment_type_id = null,
      operational_status_id = p_operational_status_id,
      status_effective_at = p_status_effective_at,
      observations = p_observations,
      is_active = p_is_active
    where id = p_id
    returning id into result_id;

    if result_id is null then
      raise exception 'Equipamento não encontrado.' using errcode = 'P0002';
    end if;
  end if;

  return result_id;
end;
$$;

revoke all on function public.fleet_admin_upsert_equipment_free_fields(
  uuid, text, text, text, text, uuid, timestamptz, text, boolean
) from public, anon, authenticated;
grant execute on function public.fleet_admin_upsert_equipment_free_fields(
  uuid, text, text, text, text, uuid, timestamptz, text, boolean
) to authenticated;

commit;
