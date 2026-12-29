begin;

update public.equipment_status_history
set actor_role = 'system'
where actor_role = '';

update public.maintenance_work_order_history
set actor_role = 'system'
where actor_role = '';

update public.equipment_operational_history
set actor_role = 'system'
where actor_role = '';

create or replace function public.record_work_order_change()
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

  actor_role := coalesce(nullif(public.fleet_role(), ''), 'system');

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

create or replace function public.record_equipment_operational_change()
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

  actor_role := coalesce(nullif(public.fleet_role(), ''), 'system');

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

  actor_role := coalesce(nullif(public.fleet_role(), ''), 'system');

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

commit;
