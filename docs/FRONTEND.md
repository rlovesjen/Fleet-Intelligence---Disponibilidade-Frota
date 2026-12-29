# Frontend

## Entrada e composição

- `src/main.tsx`: monta React.
- `src/App.tsx`: estado de página, modal de importação e composição.
- `src/components/layout/AppShell.tsx`: shell principal.
- `src/components/layout/TopHeader.tsx`: cabeçalho, tema e botão de importação.
- `src/components/navigation/Sidebar.tsx`: navegação.

## Páginas

- `OverviewPage`: KPIs, Fleet Map e cards.
- `FleetPage`: consulta e filtro da frota.
- `AnalyticsPage`: distribuição e fabricante.
- `UpdatesReportsPage`: histórico antigo de importações.
- `SettingsPage`: regras e configuração antiga de Excel.

## Estado da frota

`src/hooks/useFleetData.ts`:

- inicia com dados demonstrativos;
- tenta carregar snapshot do IndexedDB;
- carrega mapeamentos e histórico de importação;
- calcula `summary`;
- altera status somente no estado React;
- confirma importações no IndexedDB.

O hook ainda não consulta o Supabase.

## Dados demonstrativos

`src/data/demoFleetData.ts` contém dados fictícios do frontend.

Eles continuam sendo usados como fallback e não devem ser misturados com dados reais.

## Persistência local

`src/services/storage/indexedDbRepository.ts` mantém:

- último dataset;
- mapeamento de colunas;
- mapeamento de status;
- histórico de importações.

Essa persistência continua ativa no frontend atual.

## Importação antiga

Os arquivos `src/components/import/ExcelImportModal.tsx` e `src/services/excel/*` permanecem.

Estado conhecido:

- o modal espera uma propriedade `workbook`;
- o leitor atual retorna `rawText`;
- existem três erros TypeScript relacionados a essa divergência;
- o fluxo antigo não foi removido nesta etapa.

Essa funcionalidade não é parte da direção futura de integração.

## Fleet Map

`src/components/fleet-map/FleetMap.tsx`:

- filtra por status;
- seleciona equipamentos;
- exibe detalhes;
- permite simular alteração de status.

Os filtros e o comportamento visual permanecem intactos.

## Analytics

`src/services/analytics/fleetAnalytics.ts` calcula:

- totais;
- disponibilidade;
- distribuição;
- por fabricante;
- alertas.

`availabilityRules.ts` deriva disponibilidade pelo status.

## Exportação

`src/services/reports/reportExportContract.ts` é apenas um contrato de prévia.

Nenhuma exportação Excel foi implementada.

## Tipos frontend

- `src/types/fleet.ts`: modelo atual usado pelos componentes.
- `src/types/integration.ts`: contratos da importação.
- `src/types/navigation.ts`: navegação e tema.
- `src/types/database.ts`: contrato tipado do banco.

O modelo atual usa o código original como `Equipment.id`. O UUID interno do banco ainda não é usado pelo frontend.
