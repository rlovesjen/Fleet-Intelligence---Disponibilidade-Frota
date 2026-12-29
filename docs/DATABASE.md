# Banco de dados

## Ambiente

Projeto de desenvolvimento: `fleet-intelligence-dev`.

O frontend consulta o Supabase como única fonte operacional.

## Tabelas principais utilizadas pelo frontend

- `manufacturers`: fabricantes cadastrados (`id`, `name`, `is_active`, `sort_order`).
- `equipment_types`: tipos de equipamento (`id`, `name`, `is_active`, `sort_order`).
- `operational_statuses`: status reais e sua classificação de disponibilidade (`available`, `unavailable`, `no_status`), `is_active`, `sort_order`.
- `equipment`: cadastro operacional (`id` UUID interno, `original_code` único, `manufacturer_id`/`manufacturer_text`, `model`, `equipment_type_id`/`equipment_type_text`, `operational_status_id`, `status_effective_at`, `observations`, `is_active`).
- `equipment_status_history`: fonte oficial do histórico da Etapa 4 (`equipment_id`, `previous_status_id`, `new_status_id`, `changed_at`, `status_effective_at`, `source`, `actor_role`). Alimentada automaticamente pelo trigger `equipment_record_status_change` somente em `INSERT` ou quando `new.operational_status_id is distinct from old.operational_status_id`.
- `maintenance_work_orders`: ordens de serviço (`equipment_id`, `code`, `status`, `opened_at`, `expected_release_at`, `expected_release_note`, `closed_at`, `observations`).
- `maintenance_work_order_history`: snapshots JSONB de alterações de OS.
- `equipment_operational_history`: alterações de `observations` via trigger.
- `equipment_custom_fields` e `equipment_custom_field_values`: campos personalizados da frota.
- `system_settings`: configurações do sistema.
- `report_exports`: metadados de exportações.

## Tabelas preservadas como legado / sem uso atual na tela simplificada

- `fleet_update_batches` e `fleet_update_batch_items`: criadas em `20261229160000_fleet_update_history`. Continuam preservadas sem alterações destrutivas. Na auditoria remota foram identificadas policies públicas (`anon`, `USING (true)`) e privilégios excedentes (`TRUNCATE`, `TRIGGER`, `REFERENCES`, `MAINTAIN`) que são corrigidos pela migration local `20261229202000_fleet_history_admin_only_lockdown.sql`.
- `fleet_update_schedule_versions`, `fleet_update_evaluations`, `fleet_update_evaluation_unavailable_items`: tabelas legadas do cronograma removido do frontend; mantidas no banco sem uso pela interface.

## Views (`security_invoker = true`)

- `v_fleet_equipment`: equipamentos com fabricante, tipo (`coalesce` entre texto livre e catálogo), status e disponibilidade.
- `v_fleet_summary`
- `v_fleet_status_distribution`
- `v_fleet_by_manufacturer`

## RPCs principais

- `fleet_role()` — `SECURITY INVOKER`, `STABLE`, `search_path = ''`, lê `auth.jwt()->'app_metadata'->>'fleet_role'`.
- `fleet_admin_apply_operational_updates(p_items jsonb)` — `SECURITY DEFINER`, `owner = postgres`, `search_path = ''`, valida `fleet_role() = 'admin'`.
- `fleet_admin_upsert_equipment_free_fields(...)` — `SECURITY DEFINER`, valida `fleet_role() = 'admin'`.
- `fleet_admin_upsert_equipment(...)`, `fleet_update_operational_equipment(...)`
- `fleet_admin_upsert_manufacturer(...)`, `fleet_admin_upsert_equipment_type(...)`, `fleet_admin_upsert_operational_status(...)`, `fleet_admin_upsert_system_setting(...)`
- `fleet_admin_upsert_work_order(...)`, `fleet_admin_close_work_order(...)`, `fleet_admin_clear_work_order(...)`
- `fleet_admin_upsert_custom_field(...)`, `fleet_admin_upsert_custom_field_value(...)`, `fleet_admin_delete_custom_field(...)`

## Triggers relevantes

- `equipment_record_status_change` → `record_equipment_status_change()` (`SECURITY DEFINER`, `owner = postgres`, `search_path = ''`): insere em `equipment_status_history` em `INSERT` ou quando `operational_status_id` muda efetivamente.
- `equipment_record_operational_change` → `record_equipment_operational_change()` (`UPDATE OF observations`).
- `equipment_set_updated_at` e `maintenance_work_orders_set_updated_at` → `set_updated_at()`.
- `maintenance_work_orders_record_change` → `record_work_order_change()`.

## Segurança e RLS

- Visitantes sem login (`anon`): leitura apenas de registros **ativos** em `manufacturers`, `equipment_types`, `operational_statuses`, `equipment`, `equipment_custom_fields`, `equipment_custom_field_values`, `maintenance_work_orders` (conforme policies existentes) e views com `security_invoker`. **Não** devem ter leitura em tabelas de histórico.
- Administradores (`authenticated` com `app_metadata.fleet_role = 'admin'`): leitura completa (ativos e inativos) e escrita apenas via RPCs `SECURITY DEFINER`.
- Tabelas de histórico (`fleet_update_batches`, `fleet_update_batch_items`, `equipment_status_history`): a migration `20261229202000_fleet_history_admin_only_lockdown.sql` garante RLS ativo, revoga todos os privilégios de `public`/`anon`/`authenticated`, concede apenas `SELECT` para `authenticated` e restringe a policy a `public.fleet_role() = 'admin'`. Como `record_equipment_status_change()` e `fleet_admin_apply_operational_updates()` são `SECURITY DEFINER` com owner `postgres`, continuam registrando normalmente após o `REVOKE`.

## Histórico de migrations (local × remoto)

Última versão registrada no Supabase remoto (conforme auditoria de 29/12/2026): **`20261229193140`** (`20261229161000_fleet_history_authenticated_read`).

### Migrations registradas no remoto com arquivo local

- `20261228215104_fleet_intelligence_foundation`
- `20261228215801_fleet_intelligence_rls_refinement`
- `20261228222328_fleet_intelligence_security_performance`
- `20261228232340_fleet_intelligence_model_expansion`
- `20261228232545_fleet_intelligence_work_order_normalization`
- `20261228233321_fleet_intelligence_actor_role_fix`
- `20261228233614_fleet_intelligence_evaluation_cast_fix`
- `20261228234025_fleet_intelligence_policy_and_index_refinement`
- `20261228235407_fleet_intelligence_schedule_status_fix`
- `20261229150000_public_read_and_admin_only` (remoto: `20261229173849`)
- `20261229153000_fleet_free_manufacturer_type` (remoto: `20261229182326`)
- `20261229161000_fleet_history_authenticated_read` (remoto: `20261229193140`)

### Migrations registradas no remoto sem arquivo local

- `20261229180528` — `20261229151500_fleet_custom_fields`
- `20261229180618` — `20261229152000_fleet_clear_work_order`
- `20261229183802` — `20261229154000_schedule_public_read`
- `20261229184358` — `20261229154500_public_schedule_slots`
- `20261229184657` — `20261229155000_revoke_unneeded_schedule_grants`
- `20261229191829` — `20261229160000_fleet_update_history`

### Nova migration local pendente de aplicação manual

- `20261229202000_fleet_history_admin_only_lockdown.sql` (posterior a `20261229193140`) — **não aplicada no remoto**.
