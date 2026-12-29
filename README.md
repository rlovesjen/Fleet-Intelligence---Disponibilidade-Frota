# Fleet Intelligence

Fleet Intelligence é uma aplicação React para gestão operacional de disponibilidade de frota. O projeto possui uma interface existente baseada em dados demonstrativos e uma fundação Supabase preparada para integração gradual.

## Estado atual

- Interface React/Vite funcionando localmente.
- Dados demonstrativos e IndexedDB continuam ativos no frontend.
- Serviços Supabase, tipos, migrations e Edge Function estão preparados.
- O frontend ainda não utiliza `fleetService` no `useFleetData`.
- A importação de planilhas permanece no projeto, mas não é parte da direção futura.
- Exportação Excel ainda é apenas um contrato futuro.

## Tecnologias

- React 19
- TypeScript 5.7
- Vite 8
- Tailwind CSS 4
- Supabase JS
- Supabase Postgres
- Supabase Auth
- Supabase Edge Functions
- IndexedDB no frontend atual

## Executar localmente

Requisitos:

- Node.js 22
- npm

Instalação:

```bash
npm.cmd install
```

Execução:

```bash
npm.cmd run dev
```

Build:

```bash
npm.cmd run build
```

O servidor Vite configurado pelo projeto usa a porta `8443` por padrão.

## Configuração do Supabase

Crie `.env.local` na raiz:

```env
VITE_SUPABASE_URL=<URL_DO_PROJETO>
VITE_SUPABASE_PUBLISHABLE_KEY=<CHAVE_PUBLICAVEL>
```

Não versionar `.env.local`.

O frontend não deve receber:

- `service_role`;
- `sb_secret`;
- senhas administrativas;
- secrets de Edge Function.

## Estrutura principal

- `src/App.tsx`: composição das páginas.
- `src/hooks/useFleetData.ts`: estado atual da frota, demonstrativos e IndexedDB.
- `src/pages`: páginas existentes.
- `src/components`: interface e Fleet Map.
- `src/services`: analytics, Excel, armazenamento e Supabase.
- `src/types`: tipos do frontend e do banco.
- `supabase/migrations`: migrations versionadas.
- `supabase/seeds`: carga inicial de desenvolvimento.
- `supabase/functions/fleet-session`: autenticação compartilhada no backend.

## Documentação

- [Contexto do projeto](PROJECT_CONTEXT.md)
- [Banco de dados](docs/DATABASE.md)
- [Frontend](docs/FRONTEND.md)
- [Integração Supabase](docs/INTEGRATION.md)
- [Implantação](docs/DEPLOYMENT.md)
- [Regras operacionais](docs/OPERATIONS.md)

## Validação conhecida

- `npm.cmd run build` foi executado com sucesso.
- A validação isolada dos arquivos Supabase passou.
- A verificação global TypeScript mantém cinco erros preexistentes relacionados à importação antiga, `JSX` e `theme.ts`.
- O banco de desenvolvimento foi testado com operações fictícias e consultas reais.
- A integração visual ainda está pendente.
