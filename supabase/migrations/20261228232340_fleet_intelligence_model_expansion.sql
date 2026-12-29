begin;

alter table public.equipment
  rename column status_date to status_effective_at;

alter table public.equipment_status_history
  add column status_effective_at timestamptz,
  add column actor_role text,
  add column reason text;

update public.equipment_status_history
set status_effective_at = changed_at,
    actor_role = 'system'
where status_effective_at is null
   or actor_role is null;

alter table public.equipment_status_history
  alter column status_effective_at set default now(),
  alter column status_effective_at set not null,
  alter column actor_role set default 'system',
  alter column actor_role set not null;

create type public.work_order_status as enum (
  'open',
  'closed',
  'cancelled'
);

create type public.system_setting_scope as enum (
  'operational',
  'admin',
  'report',
  'system'
);

create type public.report_format as enum (
  'xlsx',
  'csv',
  'pdf'
);

create type public.report_export_status as enum (
  'requested',
  'generated',
  'failed'
);

alter table public.system_settings
  add column scope public.system_setting_scope not null default 'operational',
  add column category text not null default 'general',
  add column is_active boolean not null default true,
  add column version integer not null default 1 check (version >= 1);

create table public.maintenance_work_orders (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null
    references public.equipment(id) on delete restrict,
  code text not null,
  description text,
  status public.work_order_status not null default 'open',
  opened_at timestamptz not null default now(),
  expected_release_at timestamptz,
  expected_release_note text,
  closed_at timestamptz,
  observations text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint maintenance_work_orders_code_not_blank
    check (btrim(code) <> ''),
  constraint maintenance_work_orders_equipment_code_unique
    unique (equipment_id, code),
  constraint maintenance_work_orders_expected_release_check
    check (
      expected_release_at is null
      or expected_release_at >= opened_at
    ),
  constraint maintenance_work_orders_closed_at_check
    check (
      (status = 'open' and closed_at is null)
      or (status in ('closed', 'cancelled') and closed_at is not null)
    )
);

create table public.maintenance_work_order_history (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null
    references public.maintenance_work_orders(id) on delete restrict,
  change_type text not null,
  before_values jsonb,
  after_values jsonb,
  changed_at timestamptz not null default now(),
  source public.status_change_origin not null default 'system',
  actor_role text not null default 'system'
);

create table public.equipment_operational_history (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null
    references public.equipment(id) on delete restrict,
  field_name text not null,
  previous_value jsonb,
  new_value jsonb,
  changed_at timestamptz not null default now(),
  source public.status_change_origin not null default 'system',
  actor_role text not null default 'system',
  constraint equipment_operational_history_field_not_blank
    check (btrim(field_name) <> '')
);

create table public.fleet_update_schedule_versions (
  id uuid primary key default gen_random_uuid(),
  interval_minutes integer not null check (interval_minutes > 0),
  day_start_time time not null,
  day_end_time time not null,
  timezone text not null,
  effective_from timestamptz not null,
  effective_to timestamptz,
  source public.status_change_origin not null default 'system',
  actor_role text not null default 'system',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fleet_update_schedule_versions_day_check
    check (day_end_time > day_start_time),
  constraint fleet_update_schedule_versions_effective_range_check
    check (effective_to is null or effective_to > effective_from)
);

create unique index fleet_update_schedule_versions_current_idx
  on public.fleet_update_schedule_versions((1))
  where effective_to is null;

create table public.fleet_update_evaluations (
  id uuid primary key default gen_random_uuid(),
  schedule_version_id uuid not null
    references public.fleet_update_schedule_versions(id) on delete restrict,
  scheduled_for timestamptz not null,
  effective_at timestamptz,
  recorded_by text,
  observations text,
  total_considered integer not null check (total_considered >= 0),
  unavailable_count integer not null check (unavailable_count >= 0),
  source public.status_change_origin not null default 'system',
  actor_role text not null default 'system',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fleet_update_evaluations_unavailable_check
    check (unavailable_count <= total_considered),
  constraint fleet_update_evaluations_recorded_by_check
    check (
      effective_at is null
      or (recorded_by is not null and btrim(recorded_by) <> '')
    ),
  constraint fleet_update_evaluations_schedule_slot_unique
    unique (schedule_version_id, scheduled_for)
);

create table public.fleet_update_evaluation_unavailable_items (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null
    references public.fleet_update_evaluations(id) on delete restrict,
  equipment_id uuid
    references public.equipment(id) on delete set null,
  original_code text not null,
  manufacturer_name text,
  status_name text not null,
  status_availability public.availability_class not null,
  created_at timestamptz not null default now(),
  constraint fleet_update_evaluation_unavailable_items_code_check
    check (btrim(original_code) <> ''),
  constraint fleet_update_evaluation_unavailable_items_availability_check
    check (status_availability = 'unavailable'),
  constraint fleet_update_evaluation_unavailable_items_unique
    unique (evaluation_id, original_code)
);

create table public.report_exports (
  id uuid primary key default gen_random_uuid(),
  generated_at timestamptz not null default now(),
  format public.report_format not null,
  filters jsonb not null default '{}'::jsonb,
  generated_by_role text not null,
  status public.report_export_status not null default 'requested',
  created_at timestamptz not null default now()
);

create index maintenance_work_orders_equipment_status_idx
  on public.maintenance_work_orders(equipment_id, status);

create index maintenance_work_orders_opened_at_idx
  on public.maintenance_work_orders(opened_at desc);

create index maintenance_work_orders_expected_release_at_idx
  on public.maintenance_work_orders(expected_release_at)
  where expected_release_at is not null;

create index maintenance_work_order_history_work_order_changed_at_idx
  on public.maintenance_work_order_history(work_order_id, changed_at desc);

create index equipment_operational_history_equipment_changed_at_idx
  on public.equipment_operational_history(equipment_id, changed_at desc);

create index fleet_update_schedule_versions_effective_range_idx
  on public.fleet_update_schedule_versions(effective_from, effective_to);

create index fleet_update_evaluations_scheduled_for_idx
  on public.fleet_update_evaluations(scheduled_for desc);

create index fleet_update_evaluation_unavailable_items_evaluation_idx
  on public.fleet_update_evaluation_unavailable_items(evaluation_id);

create index report_exports_generated_at_idx
  on public.report_exports(generated_at desc);

create trigger maintenance_work_orders_set_updated_at
before update on public.maintenance_work_orders
for each row execute function public.set_updated_at();

create trigger fleet_update_schedule_versions_set_updated_at
before update on public.fleet_update_schedule_versions
for each row execute function public.set_updated_at();

create trigger fleet_update_evaluations_set_updated_at
before update on public.fleet_update_evaluations
for each row execute function public.set_updated_at();

create function public.record_work_order_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  change_source text;
  actor_role text;
begin
  change_source := lower(
    coalesce(
      pg_catalog.current_setting('app.fleet_change_origin', true),
      'system'
    )
  );

  if change_source not in ('operational', 'admin', 'migration', 'system') then
    change_source := 'system';
  end if;

  actor_role := coalesce(public.fleet_role(), 'system');

  insert into public.maintenance_work_order_history (
    work_order_id,
    change_type,
    before_values,
    after_values,
    source,
    actor_role
  )
  values (
    new.id,
    tg_op,
    case when tg_op = 'UPDATE' then to_jsonb(old) else null end,
    to_jsonb(new),
    change_source::public.status_change_origin,
    actor_role
  );

  return new;
end;
$$;

create trigger maintenance_work_orders_record_change
after insert or update on public.maintenance_work_orders
for each row execute function public.record_work_order_change();

create function public.record_equipment_operational_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  change_source text;
  actor_role text;
begin
  change_source := lower(
    coalesce(
      pg_catalog.current_setting('app.fleet_change_origin', true),
      'system'
    )
  );

  if change_source not in ('operational', 'admin', 'migration', 'system') then
    change_source := 'system';
  end if;

  actor_role := coalesce(public.fleet_role(), 'system');

  if new.observations is distinct from old.observations then
    insert into public.equipment_operational_history (
      equipment_id,
      field_name,
      previous_value,
      new_value,
      source,
      actor_role
    )
    values (
      new.id,
      'observations',
      to_jsonb(old.observations),
      to_jsonb(new.observations),
      change_source::public.status_change_origin,
      actor_role
    );
  end if;

  return new;
end;
$$;

create trigger equipment_record_operational_change
after update of observations on public.equipment
for each row execute function public.record_equipment_operational_change();

create or replace function public.record_equipment_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  change_source text;
  actor_role text;
begin
  change_source := lower(
    coalesce(
      pg_catalog.current_setting('app.fleet_change_origin', true),
      'system'
    )
  );

  if change_source not in ('operational', 'admin', 'migration', 'system') then
    change_source := 'system';
  end if;

  actor_role := coalesce(public.fleet_role(), 'system');

  if tg_op = 'INSERT' then
    insert into public.equipment_status_history (
      equipment_id,
      previous_status_id,
      new_status_id,
      status_effective_at,
      source,
      actor_role
    )
    values (
      new.id,
      null,
      new.operational_status_id,
      coalesce(new.status_effective_at, pg_catalog.now()),
      change_source::public.status_change_origin,
      actor_role
    );
  elsif new.operational_status_id is distinct from old.operational_status_id then
    insert into public.equipment_status_history (
      equipment_id,
      previous_status_id,
      new_status_id,
      status_effective_at,
      source,
      actor_role
    )
    values (
      new.id,
      old.operational_status_id,
      new.operational_status_id,
      coalesce(new.status_effective_at, pg_catalog.now()),
      change_source::public.status_change_origin,
      actor_role
    );
  end if;

  return new;
end;
$$;

create or replace function public.fleet_role()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'fleet_role',
    ''
  );
$$;

drop function public.fleet_update_operational_equipment(
  uuid,
  uuid,
  timestamptz,
  text,
  text,
  text
);

create function public.fleet_update_operational_equipment(
  p_equipment_id uuid,
  p_operational_status_id uuid,
  p_status_effective_at timestamptz,
  p_observations text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.fleet_role() not in ('operational', 'admin') then
    raise exception 'Acesso operacional não autorizado.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.equipment
    where id = p_equipment_id
      and is_active
  ) then
    raise exception 'Equipamento inexistente ou inativo.'
      using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.operational_statuses
    where id = p_operational_status_id
      and is_active
  ) then
    raise exception 'Status operacional inexistente ou inativo.'
      using errcode = 'P0002';
  end if;

  perform pg_catalog.set_config(
    'app.fleet_change_origin',
    'operational',
    true
  );

  update public.equipment
  set
    operational_status_id = p_operational_status_id,
    status_effective_at = p_status_effective_at,
    observations = p_observations
  where id = p_equipment_id
    and is_active;
end;
$$;

drop function public.fleet_admin_upsert_equipment(
  uuid,
  text,
  uuid,
  text,
  uuid,
  uuid,
  timestamptz,
  text,
  text,
  text,
  boolean
);

create function public.fleet_admin_upsert_equipment(
  p_id uuid,
  p_original_code text,
  p_manufacturer_id uuid,
  p_model text,
  p_equipment_type_id uuid,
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
    raise exception 'Acesso administrativo não autorizado.'
      using errcode = '42501';
  end if;

  if p_manufacturer_id is not null and not exists (
    select 1
    from public.manufacturers
    where id = p_manufacturer_id
      and is_active
  ) then
    raise exception 'Fabricante inexistente ou inativo.'
      using errcode = 'P0002';
  end if;

  if p_equipment_type_id is not null and not exists (
    select 1
    from public.equipment_types
    where id = p_equipment_type_id
      and is_active
  ) then
    raise exception 'Tipo de equipamento inexistente ou inativo.'
      using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.operational_statuses
    where id = p_operational_status_id
      and is_active
  ) then
    raise exception 'Status operacional inexistente ou inativo.'
      using errcode = 'P0002';
  end if;

  perform pg_catalog.set_config(
    'app.fleet_change_origin',
    'admin',
    true
  );

  if p_id is null then
    insert into public.equipment (
      original_code,
      manufacturer_id,
      model,
      equipment_type_id,
      operational_status_id,
      status_effective_at,
      observations,
      is_active
    )
    values (
      p_original_code,
      p_manufacturer_id,
      p_model,
      p_equipment_type_id,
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
      manufacturer_id = p_manufacturer_id,
      model = p_model,
      equipment_type_id = p_equipment_type_id,
      operational_status_id = p_operational_status_id,
      status_effective_at = p_status_effective_at,
      observations = p_observations,
      is_active = p_is_active
    where id = p_id
    returning id into result_id;

    if result_id is null then
      raise exception 'Equipamento inexistente.'
        using errcode = 'P0002';
    end if;
  end if;

  return result_id;
end;
$$;

create function public.fleet_admin_upsert_work_order(
  p_id uuid,
  p_equipment_id uuid,
  p_code text,
  p_description text,
  p_status public.work_order_status,
  p_opened_at timestamptz,
  p_expected_release_at timestamptz,
  p_expected_release_note text,
  p_closed_at timestamptz,
  p_observations text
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
    raise exception 'Acesso administrativo não autorizado.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.equipment
    where id = p_equipment_id
  ) then
    raise exception 'Equipamento inexistente.'
      using errcode = 'P0002';
  end if;

  perform pg_catalog.set_config(
    'app.fleet_change_origin',
    'admin',
    true
  );

  if p_id is null then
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
    values (
      p_equipment_id,
      p_code,
      p_description,
      p_status,
      p_opened_at,
      p_expected_release_at,
      p_expected_release_note,
      p_closed_at,
      p_observations
    )
    returning id into result_id;
  else
    update public.maintenance_work_orders
    set
      equipment_id = p_equipment_id,
      code = p_code,
      description = p_description,
      status = p_status,
      opened_at = p_opened_at,
      expected_release_at = p_expected_release_at,
      expected_release_note = p_expected_release_note,
      closed_at = p_closed_at,
      observations = p_observations
    where id = p_id
    returning id into result_id;

    if result_id is null then
      raise exception 'Ordem de serviço inexistente.'
        using errcode = 'P0002';
    end if;
  end if;

  return result_id;
end;
$$;

create function public.fleet_admin_close_work_order(
  p_id uuid,
  p_closed_at timestamptz,
  p_observations text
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
    raise exception 'Acesso administrativo não autorizado.'
      using errcode = '42501';
  end if;

  perform pg_catalog.set_config(
    'app.fleet_change_origin',
    'admin',
    true
  );

  update public.maintenance_work_orders
  set
    status = 'closed',
    closed_at = p_closed_at,
    observations = p_observations
  where id = p_id
  returning id into result_id;

  if result_id is null then
    raise exception 'Ordem de serviço inexistente.'
      using errcode = 'P0002';
  end if;

  return result_id;
end;
$$;

create function public.fleet_admin_upsert_schedule_version(
  p_interval_minutes integer,
  p_day_start_time time,
  p_day_end_time time,
  p_timezone text,
  p_effective_from timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_version_id uuid;
  current_effective_from timestamptz;
  result_id uuid;
begin
  if public.fleet_role() <> 'admin' then
    raise exception 'Acesso administrativo não autorizado.'
      using errcode = '42501';
  end if;

  if p_interval_minutes <= 0 then
    raise exception 'Intervalo inválido.'
      using errcode = '22023';
  end if;

  if p_day_end_time <= p_day_start_time then
    raise exception 'Horário final deve ser posterior ao inicial.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_timezone_names
    where name = p_timezone
  ) then
    raise exception 'Timezone inválido.'
      using errcode = '22023';
  end if;

  select id, effective_from
  into current_version_id, current_effective_from
  from public.fleet_update_schedule_versions
  where effective_to is null
  order by effective_from desc
  limit 1;

  if current_version_id is not null
     and p_effective_from <= current_effective_from then
    raise exception 'A nova vigência deve ser posterior à vigência atual.'
      using errcode = '22023';
  end if;

  if current_version_id is not null then
    update public.fleet_update_schedule_versions
    set effective_to = p_effective_from
    where id = current_version_id;
  end if;

  insert into public.fleet_update_schedule_versions (
    interval_minutes,
    day_start_time,
    day_end_time,
    timezone,
    effective_from,
    source,
    actor_role
  )
  values (
    p_interval_minutes,
    p_day_start_time,
    p_day_end_time,
    p_timezone,
    p_effective_from,
    'admin',
    public.fleet_role()
  )
  returning id into result_id;

  return result_id;
end;
$$;

create function public.fleet_get_update_schedule_day(p_day date)
returns table (
  schedule_version_id uuid,
  scheduled_for timestamptz,
  evaluation_id uuid,
  effective_at timestamptz,
  recorded_by text,
  observations text,
  state text
)
language sql
stable
set search_path = ''
as $$
  with versions as (
    select
      v.id,
      v.interval_minutes,
      v.day_start_time,
      v.day_end_time,
      v.timezone,
      v.effective_from,
      v.effective_to
    from public.fleet_update_schedule_versions v
    where v.effective_from < ((p_day + 1)::timestamp at time zone v.timezone)
      and (
        v.effective_to is null
        or v.effective_to > (p_day::timestamp at time zone v.timezone)
      )
  ),
  slot_candidates as (
    select
      v.id as schedule_version_id,
      (
        p_day::timestamp
        + v.day_start_time
        + (n * pg_catalog.make_interval(mins => v.interval_minutes))
      ) at time zone v.timezone as scheduled_for,
      v.effective_from,
      v.effective_to
    from versions v
    cross join lateral pg_catalog.generate_series(
      0,
      floor(
        extract(
          epoch from (v.day_end_time - v.day_start_time)
        ) / (v.interval_minutes * 60)
      )::integer
    ) as n
  ),
  slots as (
    select
      schedule_version_id,
      scheduled_for
    from slot_candidates
    where scheduled_for >= effective_from
      and (effective_to is null or scheduled_for < effective_to)
  )
  select
    s.schedule_version_id,
    s.scheduled_for,
    e.id as evaluation_id,
    e.effective_at,
    e.recorded_by,
    e.observations,
    case
      when e.effective_at is not null then 'completed'
      when pg_catalog.now() > s.scheduled_for + interval '10 minutes' then 'overdue'
      else 'pending'
    end as state
  from slots s
  left join public.fleet_update_evaluations e
    on e.schedule_version_id = s.schedule_version_id
   and e.scheduled_for = s.scheduled_for
  order by s.scheduled_for;
$$;

create function public.fleet_get_update_schedule_status(
  p_now timestamptz default pg_catalog.now()
)
returns table (
  last_scheduled_for timestamptz,
  last_effective_at timestamptz,
  last_recorded_by text,
  next_scheduled_for timestamptz,
  seconds_remaining integer,
  state text
)
language sql
stable
set search_path = ''
as $$
  with last_evaluation as (
    select
      e.scheduled_for,
      e.effective_at,
      e.recorded_by
    from public.fleet_update_evaluations e
    where e.effective_at is not null
      and e.effective_at <= p_now
    order by e.effective_at desc
    limit 1
  ),
  current_slot as (
    select
      d.scheduled_for,
      d.effective_at,
      d.state
    from public.fleet_get_update_schedule_day(p_now::date) d
    where d.scheduled_for <= p_now
    order by d.scheduled_for desc
    limit 1
  ),
  next_slot as (
    select d.scheduled_for
    from public.fleet_get_update_schedule_day(p_now::date) d
    where d.scheduled_for > p_now
    union all
    select d.scheduled_for
    from public.fleet_get_update_schedule_day((p_now::date + 1)) d
    where d.scheduled_for > p_now
    order by scheduled_for
    limit 1
  )
  select
    le.scheduled_for,
    le.effective_at,
    le.recorded_by,
    ns.scheduled_for,
    floor(extract(epoch from (ns.scheduled_for - p_now)))::integer,
    case
      when cs.effective_at is not null
       and cs.effective_at <= cs.scheduled_for + interval '10 minutes'
        then 'on_time'
      when cs.effective_at is not null
        then 'overdue'
      when cs.state = 'overdue'
        then 'overdue'
      else 'pending'
    end
  from last_evaluation le
  full join next_slot ns on true
  left join current_slot cs on true;
$$;

create function public.fleet_register_evaluation(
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
    item->>'equipment_id',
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

create function public.fleet_record_report_export(
  p_format public.report_format,
  p_filters jsonb,
  p_status public.report_export_status,
  p_generated_by_role text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  result_id uuid;
begin
  if public.fleet_role() not in ('operational', 'admin') then
    raise exception 'Acesso não autorizado.'
      using errcode = '42501';
  end if;

  insert into public.report_exports (
    format,
    filters,
    status,
    generated_by_role
  )
  values (
    p_format,
    p_filters,
    p_status,
    p_generated_by_role
  )
  returning id into result_id;

  return result_id;
end;
$$;

create view public.v_fleet_equipment
with (security_invoker = true)
as
select
  e.id,
  e.original_code,
  m.name as manufacturer_name,
  e.model,
  et.name as equipment_type_name,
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

create view public.v_fleet_summary
with (security_invoker = true)
as
select
  count(*)::integer as total_fleet,
  count(*) filter (where availability = 'available')::integer as available_count,
  count(*) filter (where availability = 'unavailable')::integer as unavailable_count,
  count(*) filter (where availability = 'no_status')::integer as no_status_count,
  case
    when count(*) = 0 then 0::numeric
    else round(
      (count(*) filter (where availability = 'available')::numeric / count(*)::numeric) * 100,
      2
    )
  end as availability_rate
from public.v_fleet_equipment
where is_active;

create view public.v_fleet_status_distribution
with (security_invoker = true)
as
select
  operational_status_name as status_name,
  availability,
  count(*)::integer as count,
  case
    when sum(count(*)) over () = 0 then 0::numeric
    else round(
      count(*)::numeric / sum(count(*)) over () * 100,
      2
    )
  end as percentage
from public.v_fleet_equipment
where is_active
group by operational_status_name, availability;

create view public.v_fleet_by_manufacturer
with (security_invoker = true)
as
select
  coalesce(manufacturer_name, 'Não informado') as manufacturer_name,
  count(*)::integer as total,
  count(*) filter (where availability = 'available')::integer as available,
  count(*) filter (where availability = 'unavailable')::integer as unavailable,
  count(*) filter (where availability = 'no_status')::integer as no_status,
  case
    when count(*) = 0 then 0::numeric
    else round(
      (
        count(*) filter (where availability = 'available')::numeric
        / count(*)::numeric
      ) * 100,
      2
    )
  end as availability_rate
from public.v_fleet_equipment
where is_active
group by coalesce(manufacturer_name, 'Não informado');

alter table public.maintenance_work_orders enable row level security;
alter table public.maintenance_work_order_history enable row level security;
alter table public.equipment_operational_history enable row level security;
alter table public.fleet_update_schedule_versions enable row level security;
alter table public.fleet_update_evaluations enable row level security;
alter table public.fleet_update_evaluation_unavailable_items enable row level security;
alter table public.report_exports enable row level security;

create policy "Admin reads all work orders"
on public.maintenance_work_orders
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active equipment work orders"
on public.maintenance_work_orders
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and exists (
    select 1
    from public.equipment
    where equipment.id = maintenance_work_orders.equipment_id
      and equipment.is_active
  )
);

create policy "Admin reads all work order history"
on public.maintenance_work_order_history
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active work order history"
on public.maintenance_work_order_history
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and exists (
    select 1
    from public.maintenance_work_orders work_order
    join public.equipment equipment
      on equipment.id = work_order.equipment_id
    where work_order.id = maintenance_work_order_history.work_order_id
      and equipment.is_active
  )
);

create policy "Admin reads all operational history"
on public.equipment_operational_history
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads active operational history"
on public.equipment_operational_history
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and exists (
    select 1
    from public.equipment
    where equipment.id = equipment_operational_history.equipment_id
      and equipment.is_active
  )
);

create policy "Fleet roles read schedule versions"
on public.fleet_update_schedule_versions
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles read evaluations"
on public.fleet_update_evaluations
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles read unavailable evaluation items"
on public.fleet_update_evaluation_unavailable_items
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles read report exports"
on public.report_exports
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

drop policy "Fleet roles can read system settings" on public.system_settings;

create policy "Admin reads all system settings"
on public.system_settings
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Operational reads operational settings"
on public.system_settings
for select
to authenticated
using (
  public.fleet_role() = 'operational'
  and scope = 'operational'
  and is_active
);

revoke all on table
  public.maintenance_work_orders,
  public.maintenance_work_order_history,
  public.equipment_operational_history,
  public.fleet_update_schedule_versions,
  public.fleet_update_evaluations,
  public.fleet_update_evaluation_unavailable_items,
  public.report_exports
from anon, authenticated;

grant select on table
  public.maintenance_work_orders,
  public.maintenance_work_order_history,
  public.equipment_operational_history,
  public.fleet_update_schedule_versions,
  public.fleet_update_evaluations,
  public.fleet_update_evaluation_unavailable_items,
  public.report_exports
to authenticated;

grant select on table
  public.v_fleet_equipment,
  public.v_fleet_summary,
  public.v_fleet_status_distribution,
  public.v_fleet_by_manufacturer
to authenticated;

revoke all on function public.fleet_update_operational_equipment(
  uuid,
  uuid,
  timestamptz,
  text
) from public, anon;

grant execute on function public.fleet_update_operational_equipment(
  uuid,
  uuid,
  timestamptz,
  text
) to authenticated;

revoke all on function public.fleet_admin_upsert_equipment(
  uuid,
  text,
  uuid,
  text,
  uuid,
  uuid,
  timestamptz,
  text,
  boolean
) from public, anon;

grant execute on function public.fleet_admin_upsert_equipment(
  uuid,
  text,
  uuid,
  text,
  uuid,
  uuid,
  timestamptz,
  text,
  boolean
) to authenticated;

revoke all on function public.fleet_admin_upsert_work_order(
  uuid,
  uuid,
  text,
  text,
  public.work_order_status,
  timestamptz,
  timestamptz,
  text,
  timestamptz,
  text
) from public, anon;

grant execute on function public.fleet_admin_upsert_work_order(
  uuid,
  uuid,
  text,
  text,
  public.work_order_status,
  timestamptz,
  timestamptz,
  text,
  timestamptz,
  text
) to authenticated;

revoke all on function public.fleet_admin_close_work_order(
  uuid,
  timestamptz,
  text
) from public, anon;

grant execute on function public.fleet_admin_close_work_order(
  uuid,
  timestamptz,
  text
) to authenticated;

revoke all on function public.fleet_admin_upsert_schedule_version(
  integer,
  time,
  time,
  text,
  timestamptz
) from public, anon;

grant execute on function public.fleet_admin_upsert_schedule_version(
  integer,
  time,
  time,
  text,
  timestamptz
) to authenticated;

revoke all on function public.fleet_register_evaluation(
  uuid,
  timestamptz,
  timestamptz,
  text,
  text,
  integer,
  integer,
  jsonb
) from public, anon;

grant execute on function public.fleet_register_evaluation(
  uuid,
  timestamptz,
  timestamptz,
  text,
  text,
  integer,
  integer,
  jsonb
) to authenticated;

revoke all on function public.fleet_record_report_export(
  public.report_format,
  jsonb,
  public.report_export_status,
  text
) from public, anon;

grant execute on function public.fleet_record_report_export(
  public.report_format,
  jsonb,
  public.report_export_status,
  text
) to authenticated;

revoke all on function public.fleet_get_update_schedule_day(date)
from public, anon;

grant execute on function public.fleet_get_update_schedule_day(date)
to authenticated;

revoke all on function public.fleet_get_update_schedule_status(timestamptz)
from public, anon;

grant execute on function public.fleet_get_update_schedule_status(timestamptz)
to authenticated;

revoke all on function public.record_work_order_change()
from public, anon, authenticated;

revoke all on function public.record_equipment_operational_change()
from public, anon, authenticated;

commit;
