begin;

select pg_catalog.set_config(
  'app.fleet_change_origin',
  'migration',
  true
);

insert into public.maintenance_work_orders (
  equipment_id,
  code,
  description,
  status,
  opened_at,
  expected_release_at,
  expected_release_note,
  closed_at,
  observations
)
select
  equipment.id,
  case
    when equipment.work_order is not null
     and btrim(equipment.work_order) <> ''
      then equipment.work_order
    else 'LEGACY-' || equipment.original_code
  end,
  null,
  'open',
  equipment.created_at,
  null,
  equipment.expected_release,
  null,
  null
from public.equipment
where equipment.work_order is not null
   or equipment.expected_release is not null
on conflict (equipment_id, code) do nothing;

alter table public.equipment
  drop column work_order,
  drop column expected_release;

drop function public.fleet_admin_upsert_system_setting(
  text,
  jsonb,
  text
);

create function public.fleet_admin_upsert_system_setting(
  p_key text,
  p_value jsonb,
  p_description text,
  p_scope public.system_setting_scope,
  p_category text,
  p_is_active boolean,
  p_version integer
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.fleet_role() <> 'admin' then
    raise exception 'Acesso administrativo não autorizado.'
      using errcode = '42501';
  end if;

  if p_key is null or btrim(p_key) = '' then
    raise exception 'Chave de configuração inválida.'
      using errcode = '22023';
  end if;

  if p_category is null or btrim(p_category) = '' then
    raise exception 'Categoria de configuração inválida.'
      using errcode = '22023';
  end if;

  if p_version < 1 then
    raise exception 'Versão de configuração inválida.'
      using errcode = '22023';
  end if;

  insert into public.system_settings (
    key,
    value,
    description,
    scope,
    category,
    is_active,
    version
  )
  values (
    p_key,
    p_value,
    p_description,
    p_scope,
    p_category,
    p_is_active,
    p_version
  )
  on conflict (key)
  do update
  set
    value = excluded.value,
    description = excluded.description,
    scope = excluded.scope,
    category = excluded.category,
    is_active = excluded.is_active,
    version = excluded.version;

  return p_key;
end;
$$;

revoke all on function public.fleet_admin_upsert_system_setting(
  text,
  jsonb,
  text,
  public.system_setting_scope,
  text,
  boolean,
  integer
) from public, anon;

grant execute on function public.fleet_admin_upsert_system_setting(
  text,
  jsonb,
  text,
  public.system_setting_scope,
  text,
  boolean,
  integer
) to authenticated;

commit;
