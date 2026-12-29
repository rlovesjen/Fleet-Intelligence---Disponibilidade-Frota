begin;

select pg_catalog.set_config(
  'app.fleet_change_origin',
  'migration',
  true
);

insert into public.manufacturers (name, is_active, sort_order)
values
  ('YALE', true, 10),
  ('TOYOTA', true, 20)
on conflict (name) do nothing;

insert into public.operational_statuses (
  name,
  availability,
  is_active,
  sort_order
)
values
  ('Liberado', 'available', true, 10),
  ('Em preventiva', 'unavailable', true, 20),
  ('Em corretiva', 'unavailable', true, 30),
  ('No lavador', 'unavailable', true, 40),
  ('Aguardando peça', 'unavailable', true, 50),
  ('Sem status', 'no_status', true, 60)
on conflict (name) do nothing;

with seed_codes (original_code, manufacturer_name) as (
  values
    ('EMP1431', 'YALE'),
    ('EMP1432', 'YALE'),
    ('EMP1433', 'YALE'),
    ('EMP1434', 'YALE'),
    ('EMP1435', 'YALE'),
    ('EMP1436', 'YALE'),
    ('EMP1437', 'YALE'),
    ('EMP1438', 'YALE'),
    ('EMP1439', 'YALE'),
    ('EMP1440', 'YALE'),
    ('EMP1441', 'YALE'),
    ('EMP1442', 'YALE'),
    ('EMP1443', 'YALE'),
    ('EMP1444', 'YALE'),
    ('EMP1445', 'YALE'),
    ('EMP1446', 'YALE'),
    ('EMP1447', 'YALE'),
    ('EMP1448', 'YALE'),
    ('EMP1449', 'YALE'),
    ('EMP1450', 'YALE'),
    ('EMP1451', 'YALE'),
    ('EMP2012', 'YALE'),
    ('EMP2013', 'YALE'),
    ('EMP2014', 'YALE'),
    ('EMP2015', 'YALE'),
    ('EMP2016', 'YALE'),
    ('EMP1500', 'TOYOTA'),
    ('EMP1501', 'TOYOTA'),
    ('EMP1502', 'TOYOTA'),
    ('EMP1503', 'TOYOTA'),
    ('EMP1513', 'TOYOTA'),
    ('EMP1514', 'TOYOTA'),
    ('EMP1515', 'TOYOTA'),
    ('EMP1530', 'TOYOTA'),
    ('EMP1598', 'TOYOTA'),
    ('EMP1599', 'TOYOTA'),
    ('EMP1600', 'TOYOTA'),
    ('EMP1601', 'TOYOTA'),
    ('EMP1602', 'TOYOTA'),
    ('EMP1882', 'TOYOTA'),
    ('EMP1883', 'TOYOTA'),
    ('EMP1884', 'TOYOTA'),
    ('EMP1885', 'TOYOTA'),
    ('EMP1886', 'TOYOTA'),
    ('EMP1887', 'TOYOTA'),
    ('EMP1888', 'TOYOTA'),
    ('EMP1889', 'TOYOTA'),
    ('EMP1890', 'TOYOTA'),
    ('EMP1891', 'TOYOTA'),
    ('EMP1893', 'TOYOTA'),
    ('EMP1894', 'TOYOTA'),
    ('EMP1895', 'TOYOTA'),
    ('EMP1896', 'TOYOTA'),
    ('EMP1897', 'TOYOTA'),
    ('EMP1898', 'TOYOTA'),
    ('EMP1899', 'TOYOTA'),
    ('EMP1900', 'TOYOTA'),
    ('EMP1901', 'TOYOTA'),
    ('EMP1912', 'TOYOTA'),
    ('EMP1913', 'TOYOTA'),
    ('EMP1946', 'TOYOTA'),
    ('EMP1947', 'TOYOTA'),
    ('EMP1948', 'TOYOTA'),
    ('EMP1949', 'TOYOTA'),
    ('EMP1950', 'TOYOTA'),
    ('EMP1951', 'TOYOTA'),
    ('EMP1982', 'TOYOTA'),
    ('EMP1983', 'TOYOTA'),
    ('EMP1984', 'TOYOTA'),
    ('EMP1994', 'TOYOTA'),
    ('EMP1995', 'TOYOTA'),
    ('EMP1996', 'TOYOTA'),
    ('EMP2017', 'TOYOTA'),
    ('EMP2018', 'TOYOTA'),
    ('EMP2019', 'TOYOTA'),
    ('EMP2020', 'TOYOTA'),
    ('EMP2021', 'TOYOTA'),
    ('EMP2022', 'TOYOTA')
)
insert into public.equipment (
  original_code,
  manufacturer_id,
  operational_status_id,
  is_active
)
select
  seed.original_code,
  manufacturer.id,
  status.id,
  true
from seed_codes seed
join public.manufacturers manufacturer
  on manufacturer.name = seed.manufacturer_name
 and manufacturer.is_active
join public.operational_statuses status
  on status.name = 'Sem status'
 and status.is_active
on conflict (original_code) do nothing;

insert into public.fleet_update_schedule_versions (
  interval_minutes,
  day_start_time,
  day_end_time,
  timezone,
  effective_from,
  source,
  actor_role
)
select
  30,
  time '00:00',
  time '23:30',
  'America/Sao_Paulo',
  date_trunc(
    'day',
    pg_catalog.now() at time zone 'America/Sao_Paulo'
  ) at time zone 'America/Sao_Paulo',
  'migration',
  'system'
where not exists (
  select 1
  from public.fleet_update_schedule_versions
  where effective_to is null
);

commit;
