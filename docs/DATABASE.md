# Banco de dados

## Ambiente

Projeto de desenvolvimento: `fleet-intelligence-dev`.

O banco foi consultado diretamente e possui tabelas, views, funções, triggers, índices e políticas aplicados.

## Tabelas

### `manufacturers`

- `id uuid` PK.
- `name text` obrigatório, único e não vazio.
- `is_active boolean`.
- `sort_order integer`.
- `created_at`, `updated_at timestamptz`.

### `equipment_types`

Mesma estrutura de `manufacturers`.

### `operational_statuses`

- `id uuid` PK.
- `name text` obrigatório e único.
- `availability availability_class`.
- `is_active boolean`.
- `sort_order integer`.
- `created_at`, `updated_at`.

`availability_class`: `available`, `unavailable`, `no_status`.

### `equipment`

- `id uuid` PK interno.
- `original_code text` obrigatório e único.
- `manufacturer_id uuid` FK nullable.
- `model text` nullable.
- `equipment_type_id uuid` FK nullable.
- `operational_status_id uuid` FK obrigatória.
- `status_effective_at timestamptz` nullable.
- `observations text` nullable.
- `is_active boolean`.
- `created_at`, `updated_at`.

### `equipment_status_history`

- `id uuid` PK.
- `equipment_id uuid` FK.
- `previous_status_id uuid` FK nullable.
- `new_status_id uuid` FK.
- `status_effective_at timestamptz`.
- `changed_at timestamptz`.
- `source status_change_origin`.
- `actor_role text`.
- `reason text` nullable.

### `maintenance_work_orders`

- `id uuid` PK.
- `equipment_id uuid` FK.
- `code text`.
- `description text` nullable.
- `status work_order_status`.
- `opened_at timestamptz`.
- `expected_release_at timestamptz` nullable.
- `expected_release_note text` nullable.
- `closed_at timestamptz` nullable.
- `observations text` nullable.
- `created_at`, `updated_at`.

`work_order_status`: `open`, `closed`, `cancelled`.

Não existe limite de uma OS aberta por equipamento.

### `maintenance_work_order_history`

Registra snapshots `before_values` e `after_values` em JSONB, origem e papel.

### `equipment_operational_history`

Registra alterações de campos operacionais. Atualmente o trigger registra alterações de `observations`.

### `fleet_update_schedule_versions`

- Intervalo em minutos.
- Horário inicial e final do dia.
- Timezone.
- Vigência inicial e final.
- Origem e papel.
- Datas de criação e atualização.

### `fleet_update_evaluations`

- Versão da programação.
- Horário previsto.
- Horário efetivo.
- Responsável.
- Observações.
- Total considerado.
- Quantidade indisponível.
- Origem e papel.

### `fleet_update_evaluation_unavailable_items`

Snapshot histórico dos equipamentos indisponíveis:

- UUID do equipamento, nullable.
- Código original preservado.
- Fabricante histórico.
- Status histórico.
- Disponibilidade histórica.

### `system_settings`

- `key text` PK.
- `value jsonb`.
- `description text`.
- `scope system_setting_scope`.
- `category text`.
- `is_active boolean`.
- `version integer`.
- Datas de criação e atualização.

### `report_exports`

Metadados de exportação:

- formato;
- filtros;
- papel do gerador;
- status;
- data de geração.

## Views

- `v_fleet_equipment`: equipamentos com nomes relacionados e disponibilidade.
- `v_fleet_summary`: totais e taxa de disponibilidade.
- `v_fleet_status_distribution`: contagens e percentuais por status.
- `v_fleet_by_manufacturer`: indicadores por fabricante.

As views usam `security_invoker`.

## RPCs principais

- `fleet_update_operational_equipment`
- `fleet_admin_upsert_equipment`
- `fleet_admin_upsert_manufacturer`
- `fleet_admin_upsert_equipment_type`
- `fleet_admin_upsert_operational_status`
- `fleet_admin_upsert_system_setting`
- `fleet_admin_upsert_work_order`
- `fleet_admin_close_work_order`
- `fleet_admin_upsert_schedule_version`
- `fleet_get_update_schedule_day`
- `fleet_get_update_schedule_status`
- `fleet_register_evaluation`
- `fleet_record_report_export`
- `fleet_role`

## Integridade

- FKs usam `ON DELETE RESTRICT`, exceto o vínculo histórico de avaliação com equipamento, que usa `ON DELETE SET NULL`.
- Código original é único.
- Status obrigatório em equipamentos.
- OS permite várias abertas por equipamento.
- Avaliação rejeita indisponíveis acima do total.
- Quantidade de itens indisponíveis deve corresponder ao total informado.
- Equipamentos são desativados logicamente.
- Histórico não é apagado por operações comuns.
- Disponibilidade não é editável manualmente.

## Segurança

- RLS habilitada nas tabelas.
- `anon` não possui leitura ou escrita.
- Escrita direta está revogada para `authenticated`.
- Escritas são realizadas por RPCs.
- RPCs validam `app_metadata.fleet_role`.
- Operacional lê apenas registros ativos.
- Administrador lê registros ativos e inativos.
- Configurações administrativas não são visíveis ao modo operacional.
- Funções internas de trigger não são executáveis pela API.

O Advisor do Supabase ainda sinaliza funções `SECURITY DEFINER` executáveis por `authenticated`; esse aviso é esperado quando a função valida o claim internamente.

## Histórico das migrations

Migrations aplicadas no desenvolvimento:

- `20261228215104_fleet_intelligence_foundation`
- `20261228215801_fleet_intelligence_rls_refinement`
- `20261228222328_fleet_intelligence_security_performance`
- `20261228232340_fleet_intelligence_model_expansion`
- `20261228232545_fleet_intelligence_work_order_normalization`
- `20261228233321_fleet_intelligence_actor_role_fix`
- `20261228233614_fleet_intelligence_evaluation_cast_fix`
- `20261228234025_fleet_intelligence_policy_and_index_refinement`
- `20261228235407_fleet_intelligence_schedule_status_fix`

Arquivos com timestamps antigos foram mantidos como marcadores no-op para não remover histórico local.

## Seed

`supabase/seeds/20261228_initial_fleet.sql` contém:

- YALE e TOYOTA;
- seis status;
- 78 equipamentos;
- programação inicial de 30 minutos.

O seed é idempotente e não sobrescreve registros existentes.
