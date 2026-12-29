# Fleet Intelligence

Fleet Intelligence é uma aplicação web em React, TypeScript e Vite para gestão e acompanhamento operacional da disponibilidade de uma frota de empilhadeiras. O Supabase (PostgreSQL, Auth, RLS e Edge Functions) é a fonte oficial e única dos dados operacionais.

## Estado atual por etapa

- **Etapa 1 — Autenticação e estrutura:** leitura pública de equipamentos ativos e modo administrativo protegido pela Edge Function `fleet-session` + claims `app_metadata.fleet_role = 'admin'`.
- **Etapa 2 — Gestão da frota:** cadastro, edição, inativação lógica, status operacionais, ordens de serviço, previsões, observações, campos personalizados e atualização em massa integrados ao Supabase.
- **Etapa 3 — Cronograma (removida do frontend):** removida da interface e da navegação por decisão de produto. Tabelas e funções antigas no banco permanecem como legado sem uso no frontend.
- **Etapa 4 — Histórico e relatórios operacionais:** implementada localmente com base em `equipment_status_history` (apenas alterações efetivas de status), acesso restrito a administradores, filtros por período `dd/MM/yyyy` e exportação Excel. **Pendente:** aplicar a migration de segurança `20261229202000_fleet_history_admin_only_lockdown.sql` no Supabase e validar em sessão real.
- **Etapa 5 — Análises e relatórios gerenciais:** implementada localmente com dashboard de indicadores, gráficos de distribuição por status e disponibilidade por modelo/fabricante, filtros dinâmicos, Relatório Gerencial em PDF (2+ páginas), Relatório Analítico em PDF e exportação da frota atual em Excel. **Pendente:** validação visual e de download no navegador com dados reais.
- **Etapa 6 — Refinamentos (próxima):** identidade visual definitiva, logotipo, ajustes de layout, configurações administrativas e responsividade.

## Tecnologias

- React 19
- TypeScript 5.7
- Vite 8
- Tailwind CSS 4
- Supabase JS (`@supabase/supabase-js`)
- Supabase PostgreSQL, Auth, RLS e Edge Functions
- `xlsx` (exportação Excel)
- `jspdf` + `jspdf-autotable` (exportação de relatórios PDF)

## Executar localmente

Requisitos:

- Node.js 22
- npm

```bash
npm.cmd install
npm.cmd run dev
```

Build de produção e checagem de tipos:

```bash
npx.cmd tsc --noEmit
npm.cmd run build
```

O servidor Vite usa a porta `8443` por padrão.

## Variáveis de ambiente

Crie `.env.local` na raiz (não versionar):

```env
VITE_SUPABASE_URL=<URL_DO_PROJETO>
VITE_SUPABASE_PUBLISHABLE_KEY=<CHAVE_PUBLICAVEL>
```

O frontend não deve receber `service_role`, `sb_secret`, senhas administrativas ou secrets de Edge Function.

## Estrutura principal

- `src/App.tsx`: composição das páginas e estado de sessão administrativa.
- `src/hooks/useFleetData.ts`: carregamento da frota ativa, catálogo de status, OS, campos personalizados e Realtime.
- `src/hooks/useAuth.tsx`: sessão administrativa via `fleet-session`.
- `src/pages/`: `OverviewPage`, `FleetPage`, `AnalyticsPage`, `UpdatesReportsPage`, `SettingsPage`.
- `src/components/`: Fleet Map, KPIs, gráficos gerenciais, navegação e diálogos.
- `src/services/analytics/`: regras de disponibilidade e cálculo de indicadores (`buildFleetSummary`).
- `src/services/reports/`: formatação de datas (`America/Sao_Paulo`) e exportação Excel/PDF.
- `src/services/supabase/`: cliente tipado, mapper, serviços e sessão.
- `supabase/migrations/`: migrations versionadas.
- `supabase/functions/fleet-session/`: autenticação administrativa compartilhada no backend.

## Documentação

- [Contexto do projeto](PROJECT_CONTEXT.md)
- [Banco de dados](docs/DATABASE.md)
- [Frontend](docs/FRONTEND.md)
- [Integração Supabase](docs/INTEGRATION.md)
- [Regras operacionais](docs/OPERATIONS.md)
- [Implantação](docs/DEPLOYMENT.md)

## Validação conhecida

- `npx.cmd tsc --noEmit` e `npm.cmd run build` passam localmente sem erros.
- Não há suíte de testes automatizados configurada no momento.
- A aplicação remota da migration `20261229202000_fleet_history_admin_only_lockdown.sql` e os testes ponta a ponta no navegador com sessão administrativa real ainda estão pendentes.
