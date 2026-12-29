begin;

create type public.availability_class as enum (
  'available',
  'unavailable',
  'no_status'
);

create type public.status_change_origin as enum (
  'operational',
  'admin',
  'migration',
  'system'
);

create table public.manufacturers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint manufacturers_name_not_blank check (btrim(name) <> ''),
  constraint manufacturers_name_unique unique (name)
);

create table public.equipment_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equipment_types_name_not_blank check (btrim(name) <> ''),
  constraint equipment_types_name_unique unique (name)
);

create table public.operational_statuses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  availability public.availability_class not null,
  is_active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint operational_statuses_name_not_blank check (btrim(name) <> ''),
  constraint operational_statuses_name_unique unique (name)
);

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  original_code text not null,
  manufacturer_id uuid references public.manufacturers(id) on delete restrict,
  model text,
  equipment_type_id uuid references public.equipment_types(id) on delete restrict,
  operational_status_id uuid not null references public.operational_statuses(id) on delete restrict,
  status_date timestamptz,
  work_order text,
  expected_release text,
  observations text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equipment_original_code_not_blank check (btrim(original_code) <> ''),
  constraint equipment_original_code_unique unique (original_code)
);

create table public.equipment_status_history (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  previous_status_id uuid references public.operational_statuses(id) on delete restrict,
  new_status_id uuid not null references public.operational_statuses(id) on delete restrict,
  changed_at timestamptz not null default now(),
  source public.status_change_origin not null default 'system'
);

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint system_settings_key_not_blank check (btrim(key) <> '')
);

create index equipment_manufacturer_id_idx
  on public.equipment(manufacturer_id);

create index equipment_equipment_type_id_idx
  on public.equipment(equipment_type_id);

create index equipment_operational_status_id_idx
  on public.equipment(operational_status_id);

create index equipment_is_active_idx
  on public.equipment(is_active);

create index equipment_status_history_equipment_changed_at_idx
  on public.equipment_status_history(equipment_id, changed_at desc);

create index manufacturers_active_sort_idx
  on public.manufacturers(is_active, sort_order);

create index equipment_types_active_sort_idx
  on public.equipment_types(is_active, sort_order);

create index operational_statuses_active_sort_idx
  on public.operational_statuses(is_active, sort_order);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create trigger manufacturers_set_updated_at
before update on public.manufacturers
for each row execute function public.set_updated_at();

create trigger equipment_types_set_updated_at
before update on public.equipment_types
for each row execute function public.set_updated_at();

create trigger operational_statuses_set_updated_at
before update on public.operational_statuses
for each row execute function public.set_updated_at();

create trigger equipment_set_updated_at
before update on public.equipment
for each row execute function public.set_updated_at();

create trigger system_settings_set_updated_at
before update on public.system_settings
for each row execute function public.set_updated_at();

create function public.record_equipment_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  change_source text;
begin
  change_source := lower(
    coalesce(
      pg_catalog.current_setting('app.equipment_status_change_origin', true),
      'system'
    )
  );

  if change_source not in ('operational', 'admin', 'migration', 'system') then
    change_source := 'system';
  end if;

  if tg_op = 'INSERT' then
    insert into public.equipment_status_history (
      equipment_id,
      previous_status_id,
      new_status_id,
      source
    )
    values (
      new.id,
      null,
      new.operational_status_id,
      change_source::public.status_change_origin
    );
  elsif new.operational_status_id is distinct from old.operational_status_id then
    insert into public.equipment_status_history (
      equipment_id,
      previous_status_id,
      new_status_id,
      source
    )
    values (
      new.id,
      old.operational_status_id,
      new.operational_status_id,
      change_source::public.status_change_origin
    );
  end if;

  return new;
end;
$$;

create trigger equipment_record_status_change
after insert or update of operational_status_id on public.equipment
for each row execute function public.record_equipment_status_change();

create function public.fleet_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'fleet_role',
    ''
  );
$$;

create function public.fleet_update_operational_equipment(
  p_equipment_id uuid,
  p_operational_status_id uuid,
  p_status_date timestamptz,
  p_work_order text,
  p_expected_release text,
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
    'app.equipment_status_change_origin',
    'operational',
    true
  );

  update public.equipment
  set
    operational_status_id = p_operational_status_id,
    status_date = p_status_date,
    work_order = p_work_order,
    expected_release = p_expected_release,
    observations = p_observations
  where id = p_equipment_id
    and is_active;
end;
$$;

create function public.fleet_admin_upsert_equipment(
  p_id uuid,
  p_original_code text,
  p_manufacturer_id uuid,
  p_model text,
  p_equipment_type_id uuid,
  p_operational_status_id uuid,
  p_status_date timestamptz,
  p_work_order text,
  p_expected_release text,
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
    'app.equipment_status_change_origin',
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
      status_date,
      work_order,
      expected_release,
      observations,
      is_active
    )
    values (
      p_original_code,
      p_manufacturer_id,
      p_model,
      p_equipment_type_id,
      p_operational_status_id,
      p_status_date,
      p_work_order,
      p_expected_release,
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
      status_date = p_status_date,
      work_order = p_work_order,
      expected_release = p_expected_release,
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

create function public.fleet_admin_upsert_manufacturer(
  p_id uuid,
  p_name text,
  p_is_active boolean,
  p_sort_order integer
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

  if p_id is null then
    insert into public.manufacturers (name, is_active, sort_order)
    values (p_name, p_is_active, p_sort_order)
    returning id into result_id;
  else
    update public.manufacturers
    set
      name = p_name,
      is_active = p_is_active,
      sort_order = p_sort_order
    where id = p_id
    returning id into result_id;

    if result_id is null then
      raise exception 'Fabricante inexistente.'
        using errcode = 'P0002';
    end if;
  end if;

  return result_id;
end;
$$;

create function public.fleet_admin_upsert_equipment_type(
  p_id uuid,
  p_name text,
  p_is_active boolean,
  p_sort_order integer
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

  if p_id is null then
    insert into public.equipment_types (name, is_active, sort_order)
    values (p_name, p_is_active, p_sort_order)
    returning id into result_id;
  else
    update public.equipment_types
    set
      name = p_name,
      is_active = p_is_active,
      sort_order = p_sort_order
    where id = p_id
    returning id into result_id;

    if result_id is null then
      raise exception 'Tipo de equipamento inexistente.'
        using errcode = 'P0002';
    end if;
  end if;

  return result_id;
end;
$$;

create function public.fleet_admin_upsert_operational_status(
  p_id uuid,
  p_name text,
  p_availability public.availability_class,
  p_is_active boolean,
  p_sort_order integer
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

  if p_id is null then
    insert into public.operational_statuses (
      name,
      availability,
      is_active,
      sort_order
    )
    values (
      p_name,
      p_availability,
      p_is_active,
      p_sort_order
    )
    returning id into result_id;
  else
    update public.operational_statuses
    set
      name = p_name,
      availability = p_availability,
      is_active = p_is_active,
      sort_order = p_sort_order
    where id = p_id
    returning id into result_id;

    if result_id is null then
      raise exception 'Status operacional inexistente.'
        using errcode = 'P0002';
    end if;
  end if;

  return result_id;
end;
$$;

create function public.fleet_admin_upsert_system_setting(
  p_key text,
  p_value jsonb,
  p_description text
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

  insert into public.system_settings (key, value, description)
  values (p_key, p_value, p_description)
  on conflict (key)
  do update
  set
    value = excluded.value,
    description = excluded.description;

  return p_key;
end;
$$;

alter table public.manufacturers enable row level security;
alter table public.equipment_types enable row level security;
alter table public.operational_statuses enable row level security;
alter table public.equipment enable row level security;
alter table public.equipment_status_history enable row level security;
alter table public.system_settings enable row level security;

create policy "Fleet roles can read manufacturers"
on public.manufacturers
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles can read equipment types"
on public.equipment_types
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles can read operational statuses"
on public.operational_statuses
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles can read equipment"
on public.equipment
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles can read equipment status history"
on public.equipment_status_history
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

create policy "Fleet roles can read system settings"
on public.system_settings
for select
to authenticated
using (public.fleet_role() in ('operational', 'admin'));

revoke all on table
  public.manufacturers,
  public.equipment_types,
  public.operational_statuses,
  public.equipment,
  public.equipment_status_history,
  public.system_settings
from anon, authenticated;

grant select on table
  public.manufacturers,
  public.equipment_types,
  public.operational_statuses,
  public.equipment,
  public.equipment_status_history,
  public.system_settings
to authenticated;

revoke all on function public.fleet_role() from public, anon;
grant execute on function public.fleet_role() to authenticated;

revoke all on function public.fleet_update_operational_equipment(
  uuid,
  uuid,
  timestamptz,
  text,
  text,
  text
) from public, anon;

grant execute on function public.fleet_update_operational_equipment(
  uuid,
  uuid,
  timestamptz,
  text,
  text,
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
  text,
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
  text,
  text,
  boolean
) to authenticated;

revoke all on function public.fleet_admin_upsert_manufacturer(
  uuid,
  text,
  boolean,
  integer
) from public, anon;

grant execute on function public.fleet_admin_upsert_manufacturer(
  uuid,
  text,
  boolean,
  integer
) to authenticated;

revoke all on function public.fleet_admin_upsert_equipment_type(
  uuid,
  text,
  boolean,
  integer
) from public, anon;

grant execute on function public.fleet_admin_upsert_equipment_type(
  uuid,
  text,
  boolean,
  integer
) to authenticated;

revoke all on function public.fleet_admin_upsert_operational_status(
  uuid,
  text,
  public.availability_class,
  boolean,
  integer
) from public, anon;

grant execute on function public.fleet_admin_upsert_operational_status(
  uuid,
  text,
  public.availability_class,
  boolean,
  integer
) to authenticated;

revoke all on function public.fleet_admin_upsert_system_setting(
  text,
  jsonb,
  text
) from public, anon;

grant execute on function public.fleet_admin_upsert_system_setting(
  text,
  jsonb,
  text
) to authenticated;

commit;
