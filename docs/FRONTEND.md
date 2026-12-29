# Frontend

## Entrada e composição

- `src/main.tsx`: monta React.
- `src/App.tsx`: estado de página, composição e feedback de acesso ao Supabase.
- `src/components/layout/AppShell.tsx`: shell principal.
- `src/components/layout/TopHeader.tsx`: cabeçalho, tema e acesso administrativo.
- `src/components/navigation/Sidebar.tsx`: navegação.

## Páginas

- `OverviewPage`: KPIs, Fleet Map e cards.
- `FleetPage`: consulta e filtro da frota.
- `AnalyticsPage`: distribuição e fabricante.
- `UpdatesReportsPage`: histórico antigo de importações.
- `SettingsPage`: regras e configuração antiga de Excel.

## Estado da frota

`src/hooks/useFleetData.ts`:

- consulta equipamentos e status no Supabase;
- calcula `summary`;
- mantém estado vazio em caso de falha;
- exibe a falha ao usuário;
- persiste alterações de status por RPC;
- recebe atualizações via Realtime.

## Dados demonstrativos e persistência local

Não há dados demonstrativos ou IndexedDB no fluxo normal da frota.

Falhas de conexão não carregam dados locais antigos ou fictícios.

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
