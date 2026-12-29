# Frontend

## Entrada e composição

- `src/main.tsx`: monta React.
- `src/App.tsx`: navegação entre páginas, sessão administrativa e feedback de erro do Supabase.
- `src/components/layout/AppShell.tsx`, `TopHeader.tsx` e `Sidebar.tsx`: estrutura principal, cabeçalho, tema e acesso administrativo.

## Páginas

- `OverviewPage`: KPIs principais, Fleet Map, distribuição por status, lista de indisponíveis, disponibilidade por fabricante e alertas operacionais.
- `FleetPage`: consulta, busca, cadastro, edição, inativação lógica, alteração em massa de status, gestão de campos personalizados e botão **Exportar frota** (Excel com fotografia atual da tabela exibida).
- `AnalyticsPage`: dashboard gerencial com filtros dinâmicos (fabricante, modelo, status e disponibilidade), proporção visual, distribuição por status, disponibilidade por modelo (com concentração de indisponibilidade), comparativo por fabricante e exportações (**Relatório gerencial (PDF)**, **Relatório analítico (PDF)** e **Exportar frota (Excel)**).
- `UpdatesReportsPage`: histórico objetivo de alterações efetivas de status (restrito a administradores), exibindo apenas Equipamento, Data (`dd/MM/yyyy`), Horário (`HH:mm`, `America/Sao_Paulo`), Status anterior e Status atual, com filtro de período e botão único **Exportar histórico**.
- `SettingsPage`: regras de disponibilidade e mapeamento legado de Excel (alvo de refinamentos na Etapa 6).

## Estado da frota

`src/hooks/useFleetData.ts`:

- consulta equipamentos, status reais (`operational_statuses`), OS abertas e campos personalizados no Supabase;
- filtra `is_active === true` para que os indicadores e visões operacionais reflitam apenas a frota ativa tanto para visitantes quanto para administradores;
- calcula `summary` via `buildFleetSummary(equipments, statusCatalog)`;
- formata datas e horários no fuso `America/Sao_Paulo`;
- recebe atualizações via Realtime e exibe falhas de conexão sem fallback local.

## Análises e relatórios

- `src/services/analytics/fleetAnalytics.ts`: calcula totais, taxa de disponibilidade, distribuição usando status reais do banco, comparativo por fabricante e comparativo por modelo (ordenado por maior indisponibilidade).
- `src/services/reports/dateFormat.ts`: formatação centralizada no fuso `America/Sao_Paulo`.
- `src/services/reports/fleetReportExportService.ts`:
  - `exportFleetSnapshotExcel`: fotografia atual da frota em `.xlsx`.
  - `exportManagementReportPdf`: Relatório Gerencial em PDF (Página 1: dashboard com KPIs, distribuição por status e gráfico de disponibilidade por modelo; Página 2+: relação completa da frota com paginação automática e espaço reservado para logotipo).
  - `exportAnalyticalReportPdf`: Relatório Analítico em PDF respeitando os filtros ativos (resumo do recorte, indisponibilidade por modelo, comparativo por fabricante, distribuição por status e detalhamento dos indisponíveis).
- `src/services/reports/reportExportContract.ts`: reexporta os contratos de `fleetReportExportService.ts`.

## Cronograma (removido)

Todos os componentes, hooks e rotas da antiga página de Cronograma foram removidos do frontend.

## Importação antiga

`src/components/import/ExcelImportModal.tsx` e `src/services/excel/*` permanecem preservados no repositório. Atualmente `npx.cmd tsc --noEmit` passa sem erros.
