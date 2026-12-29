begin;

create or replace function public.fleet_get_update_schedule_status(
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
      d.effective_at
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
      when p_now > cs.scheduled_for + interval '10 minutes'
        then 'overdue'
      else 'pending'
    end
  from last_evaluation le
  full join next_slot ns on true
  left join current_slot cs on true;
$$;

commit;
