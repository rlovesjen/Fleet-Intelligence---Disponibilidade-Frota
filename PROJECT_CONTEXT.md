# Contexto do projeto

## Objetivo

Fleet Intelligence é um sistema operacional de gestão de disponibilidade de frota. A interface atual apresenta visão geral, cadastro de frota, análises, atualizações/importações, configurações e Fleet Map.

O objetivo futuro é usar o Supabase como fonte oficial de dados, mantendo a interface existente e migrando gradualmente o frontend.

## Arquitetura atual

### Frontend

- React 19 com TypeScript.
- Vite como servidor e empacotador.
- Tailwind CSS 4.
- Estado da frota centralizado em `useFleetData`.
- Consulta exclusiva de dados operacionais ao Supabase.
- Importação antiga mantida para compatibilidade.
- Indicadores calculados no frontend.

### Supabase

- Cliente tipado em `src/services/supabase/client.ts`.
- Serviços em `src/services/supabase/fleetService.ts`.
- Mapper em `src/services/supabase/fleetDataMapper.ts`.
- Sessão em `src/services/supabase/authSessionService.ts`.
- Edge Function `fleet-session`.
- Banco PostgreSQL com RLS, RPCs, triggers e views.

## Decisões técnicas importantes

- `equipment.id` no banco é UUID interno.
- `equipment.original_code` preserva o código original da empresa.
- Disponibilidade é derivada do status, não armazenada como campo editável.
- Equipamentos são desativados logicamente.
- Histórico operacional é append-only.
- Escrita direta nas tabelas é bloqueada.
- Operações são protegidas por RPCs e claims `fleet_role`.
- Modo administrativo é protegido por senha validada no backend.
- Sessão administrativa permanece válida enquanto a sessão Supabase Auth estiver válida.
- Falhas de conexão não são tratadas como banco vazio.

## Estrutura atual

```text
src/
  App.tsx
  hooks/
  pages/
  components/
  services/
    analytics/
    excel/
    reports/
    supabase/
  types/
supabase/
  migrations/
  seeds/
  functions/fleet-session/
docs/
```

## Estado de integração

Implementado no backend:

- tabelas operacionais;
- ordens de serviço;
- históricos;
- programação de atualizações;
- avaliações;
- views analíticas;
- RPCs;
- RLS;
- autenticação compartilhada;
- seed de desenvolvimento.

Pendente no frontend:

- integração visual do painel administrativo;
- integração da exportação Excel;
- integração da programação e avaliações na interface.

## Pendências confirmadas

- Não foi testada uma sessão administrativa real com a senha correta.
- Não foi realizado teste em dois navegadores.
- O frontend utiliza o Supabase como única fonte operacional.
