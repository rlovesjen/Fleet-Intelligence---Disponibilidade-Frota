begin;

create or replace function public.fleet_register_evaluation(
  p_schedule_version_id uuid,
  p_scheduled_for timestamptz,
  p_effective_at timestamptz,
  p_recorded_by text,
  p_observations text,
  p_total_considered integer,
  p_unavailable_count integer,
  p_unavailable_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  result_id uuid;
  item_count integer;
begin
  if public.fleet_role() not in ('operational', 'admin') then
    raise exception 'Acesso operacional não autorizado.'
      using errcode = '42501';
  end if;

  if p_recorded_by is null or btrim(p_recorded_by) = '' then
    raise exception 'Nome do responsável é obrigatório.'
      using errcode = '22023';
  end if;

  if p_total_considered < 0
     or p_unavailable_count < 0
     or p_unavailable_count > p_total_considered then
    raise exception 'Totais da avaliação são inválidos.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_unavailable_items) <> 'array' then
    raise exception 'Itens indisponíveis devem ser uma lista.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_unavailable_items) item
    where item->>'equipment_id' is null
       or item->>'original_code' is null
       or item->>'status_name' is null
       or item->>'status_availability' <> 'unavailable'
  ) then
    raise exception 'Itens indisponíveis estão incompletos ou inválidos.'
      using errcode = '22023';
  end if;

  item_count := jsonb_array_length(p_unavailable_items);
  if item_count <> p_unavailable_count then
    raise exception 'Quantidade de itens indisponíveis não corresponde ao total informado.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.fleet_get_update_schedule_day(p_scheduled_for::date)
    where schedule_version_id = p_schedule_version_id
      and scheduled_for = p_scheduled_for
  ) then
    raise exception 'Horário previsto inválido para a versão da programação.'
      using errcode = 'P0002';
  end if;

  insert into public.fleet_update_evaluations (
    schedule_version_id,
    scheduled_for,
    effective_at,
    recorded_by,
    observations,
    total_considered,
    unavailable_count,
    source,
    actor_role
  )
  values (
    p_schedule_version_id,
    p_scheduled_for,
    p_effective_at,
    p_recorded_by,
    p_observations,
    p_total_considered,
    p_unavailable_count,
    'operational',
    public.fleet_role()
  )
  returning id into result_id;

  insert into public.fleet_update_evaluation_unavailable_items (
    evaluation_id,
    equipment_id,
    original_code,
    manufacturer_name,
    status_name,
    status_availability
  )
  select
    result_id,
    (item->>'equipment_id')::uuid,
    item->>'original_code',
    item->>'manufacturer_name',
    item->>'status_name',
    (item->>'status_availability')::public.availability_class
  from jsonb_array_elements(p_unavailable_items) item
  where item->>'status_availability' = 'unavailable';

  if (
    select count(*)
    from public.fleet_update_evaluation_unavailable_items
    where evaluation_id = result_id
  ) <> p_unavailable_count then
    raise exception 'Todos os itens devem estar marcados como indisponíveis.'
      using errcode = '22023';
  end if;

  return result_id;
end;
$$;

commit;
