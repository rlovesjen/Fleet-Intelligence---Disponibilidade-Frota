# Integração frontend e Supabase

## Estado atual

O frontend utiliza o Supabase como fonte única dos dados operacionais. Falhas de conexão exibem erro e não acionam fallback local ou dados demonstrativos.

## Cliente

`src/services/supabase/client.ts`:

- lê `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`;
- valida a configuração antes de criar o cliente tipado;
- habilita persistência de sessão e refresh automático.

## Serviços principais (`fleetService.ts`)

- Leitura de frota (`v_fleet_equipment`), status reais (`operational_statuses`), OS (`maintenance_work_orders`), campos personalizados (`equipment_custom_fields`, `equipment_custom_field_values`) e histórico de status (`equipment_status_history`).
- Operações administrativas via RPCs: `fleet_admin_apply_operational_updates`, `fleet_admin_upsert_equipment_free_fields`, `fleet_admin_upsert_equipment`, `fleet_admin_upsert_work_order`, `fleet_admin_close_work_order`, `fleet_admin_clear_work_order` e RPCs de campos personalizados.
- Assinatura Realtime para `equipment`, `operational_statuses`, `maintenance_work_orders`, `equipment_custom_fields` e `equipment_custom_field_values`.

## Mapper (`fleetDataMapper.ts`)

Converte linhas de `v_fleet_equipment` para `Equipment`, preservando:

- `internalId` (UUID do banco) e `id` (`original_code`);
- `availability` real vinda do banco (`mapAvailabilityClass`);
- `isActive` (`row.is_active`);
- `isDemoData: false`.

## Autenticação administrativa

- `src/services/supabase/authSessionService.ts`: restaura sessão existente, renova quando próxima da expiração, valida `app_metadata.fleet_role === 'admin'`, inicia sessão via Edge Function `fleet-session` e encerra manualmente.
- `supabase/functions/fleet-session/index.ts`: valida `FLEET_ADMIN_PASSWORD` no backend, mantém a conta administrativa compartilhada com `fleet_role: "admin"` e retorna sessão Supabase Auth.
- O acesso de leitura operacional pública não exige login nem usa `FLEET_OPERATIONAL_PASSWORD`.

## Pendências de validação real

- Aplicar `20261229202000_fleet_history_admin_only_lockdown.sql` no Supabase remoto.
- Confirmar bloqueio de leitura para `anon` nas tabelas de histórico (`fleet_update_batches`, `fleet_update_batch_items`, `equipment_status_history`).
- Validar ponta a ponta no navegador com sessão administrativa real: cadastro, edição pelo modal, atualização individual, atualização em massa, registro apenas de mudanças efetivas de status, filtros e exportações Excel/PDF.
- Revisar CORS e rate limiting da Edge Function `fleet-session` antes de produção.
