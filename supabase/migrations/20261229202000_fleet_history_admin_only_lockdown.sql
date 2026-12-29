begin;

-- Migration posterior à última versão remota registrada (20261229193140).
-- Objetivo: restringir leitura das tabelas de histórico exclusivamente a
-- administradores autenticados e revogar privilégios excedentes (TRUNCATE,
-- TRIGGER, REFERENCES, MAINTAIN, INSERT, UPDATE, DELETE) de public, anon e
-- authenticated, preservando tabelas, colunas, dados e RPCs existentes.
--
-- Nota sobre privilégios de escrita automática:
--   - public.record_equipment_status_change() (trigger em public.equipment) e
--     public.fleet_admin_apply_operational_updates(jsonb) são SECURITY DEFINER,
--     pertencem a postgres e usam search_path = ''. Portanto, continuam
--     inserindo em equipment_status_history / fleet_update_batches /
--     fleet_update_batch_items mesmo após o revoke abaixo.
--   - force row level security permanece desabilitado (false) nas três tabelas.

-- 1. Lotes de atualização (tabelas preservadas, acesso restrito a admin)
alter table public.fleet_update_batches enable row level security;
alter table public.fleet_update_batch_items enable row level security;

drop policy if exists "Public reads fleet update history"
  on public.fleet_update_batches;
drop policy if exists "Public reads fleet update history items"
  on public.fleet_update_batch_items;

drop policy if exists "Admin reads fleet update history"
  on public.fleet_update_batches;
drop policy if exists "Admin reads fleet update history items"
  on public.fleet_update_batch_items;

revoke all on table
  public.fleet_update_batches,
  public.fleet_update_batch_items
from public, anon, authenticated;

grant select on table
  public.fleet_update_batches,
  public.fleet_update_batch_items
to authenticated;

create policy "Admin reads fleet update history"
on public.fleet_update_batches
for select
to authenticated
using (public.fleet_role() = 'admin');

create policy "Admin reads fleet update history items"
on public.fleet_update_batch_items
for select
to authenticated
using (public.fleet_role() = 'admin');

-- 2. Histórico oficial de alterações efetivas de status (fonte da Etapa 4)
alter table public.equipment_status_history enable row level security;

drop policy if exists "Fleet roles can read equipment status history"
  on public.equipment_status_history;
drop policy if exists "Admin reads all equipment status history"
  on public.equipment_status_history;
drop policy if exists "Operational reads active equipment status history"
  on public.equipment_status_history;
drop policy if exists "Fleet roles read equipment status history"
  on public.equipment_status_history;
drop policy if exists "Admin reads equipment status history"
  on public.equipment_status_history;

revoke all on table public.equipment_status_history
from public, anon, authenticated;

grant select on table public.equipment_status_history
to authenticated;

create policy "Admin reads equipment status history"
on public.equipment_status_history
for select
to authenticated
using (public.fleet_role() = 'admin');

commit;
