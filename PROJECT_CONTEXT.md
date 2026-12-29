# Contexto do projeto

## Objetivo

Fleet Intelligence é um sistema web de gestão e acompanhamento operacional de disponibilidade de uma frota de empilhadeiras, com visão geral, gestão da frota, análises/relatórios gerenciais e histórico objetivo de alterações de status.

O Supabase é a única fonte oficial dos dados operacionais. Não há fallback local ou uso de dados simulados no fluxo da aplicação.

## Arquitetura atual

### Frontend

- React 19 com TypeScript e Vite 8.
- Tailwind CSS 4.
- `useFleetData` centraliza frota ativa (`is_active = true`), catálogo real de `operational_statuses`, OS abertas, campos personalizados e assinatura Realtime.
- `useAuth` controla a sessão administrativa obtida pela Edge Function `fleet-session`.
- `buildFleetSummary` (`src/services/analytics/fleetAnalytics.ts`) calcula indicadores dinâmicos por status, modelo e fabricante usando `operational_statuses` do banco.
- `fleetReportExportService.ts` gera Relatório Gerencial em PDF (`jspdf` + `jspdf-autotable`), Relatório Analítico em PDF e exportação da frota atual em Excel (`xlsx`).
- `UpdatesReportsPage.tsx` exibe exclusivamente alterações efetivas de status (`equipment_status_history`), com acesso restrito ao modo administrador e exportação Excel fiel aos registros filtrados.

### Supabase

- Cliente tipado em `src/services/supabase/client.ts`.
- Serviços em `src/services/supabase/fleetService.ts`.
- Mapper em `src/services/supabase/fleetDataMapper.ts`.
- Sessão administrativa em `src/services/supabase/authSessionService.ts`.
- Edge Function `supabase/functions/fleet-session/index.ts`.
- Banco PostgreSQL com RLS, triggers, views (`security_invoker`) e RPCs `SECURITY DEFINER`.

## Decisões técnicas consolidadas

- `equipment.id` no banco é UUID interno; `equipment.original_code` preserva o código da empresa.
- Disponibilidade (`available`, `unavailable`, `no_status`) é derivada do status operacional configurado em `operational_statuses`.
- Equipamentos são inativados logicamente (`is_active = false`). Indicadores, gráficos, mapas e relatórios gerenciais consideram apenas equipamentos ativos.
- O Cronograma (Etapa 3) foi removido completamente do frontend e não deve ser reintroduzido. Estruturas legadas no banco permanecem intactas, mas sem uso na interface.
- A tela de histórico exibe apenas **Equipamento**, **Data**, **Horário**, **Status anterior** e **Status atual** para mudanças efetivas de status (`previous_status_id` não nulo e diferente de `new_status_id`), restrita a administradores autenticados.
- `equipment_status_history` é alimentada pelo trigger `equipment_record_status_change` (`SECURITY DEFINER`, dono `postgres`) em todos os caminhos de escrita (atualização individual, Fleet Map, alteração em massa e modal de edição).
- `fleet_update_batches` e `fleet_update_batch_items` permanecem preservadas no banco (sem uso na tela simplificada), e a migration `20261229202000_fleet_history_admin_only_lockdown.sql` revoga leitura pública e privilégios excedentes em todas as três tabelas de histórico.
- Falhas de conexão com o Supabase são exibidas ao usuário e não são tratadas como base vazia.

## Etapas do projeto

- **Etapa 1 — Autenticação e estrutura:** concluída.
- **Etapa 2 — Gestão da frota:** concluída.
- **Etapa 3 — Cronograma:** removida do frontend.
- **Etapa 4 — Histórico e relatórios operacionais:** implementada localmente; pendente aplicação remota da migration `20261229202000_fleet_history_admin_only_lockdown.sql` e validação com sessão real.
- **Etapa 5 — Análises e relatórios gerenciais:** implementada localmente; pendente validação visual/download em navegador com dados reais.
- **Etapa 6 — Refinamentos:** próxima etapa (logotipo, identidade visual definitiva, layout, configurações administrativas e responsividade).
- **Etapa final — Testes e publicação:** validação completa, desempenho, segurança e deploy (Vercel).

## Pendências externas confirmadas

- Aplicar `supabase/migrations/20261229202000_fleet_history_admin_only_lockdown.sql` no Supabase remoto.
- Alinhar no repositório (se desejado para reprodutibilidade de staging/produção) as 6 migrations registradas no remoto que não possuem arquivo local.
- Validar fluxo administrativo completo no navegador (sem login, login admin, alterações individuais/massa/modal, ausência de registro quando status não muda, filtros e downloads XLSX/PDF).
- Revisar segurança da Edge Function `fleet-session` (CORS, rate limiting) e versão de `xlsx` antes da publicação.
