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
- Dados demonstrativos em memória.
- Persistência local em IndexedDB.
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
- Modo operacional é compartilhado.
- Modo administrativo é protegido por senha validada no backend.
- Sessão operacional não expira por inatividade.
- Sessão administrativa expira após uma hora de inatividade.
- Dados demonstrativos não devem ser misturados com dados reais.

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
    storage/
    reports/
    supabase/
  types/
  data/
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

- uso de `fleetService` pelo `useFleetData`;
- substituição controlada dos dados demonstrativos;
- remoção gradual do IndexedDB;
- integração visual do painel administrativo;
- integração da exportação Excel;
- integração da programação e avaliações na interface.

## Pendências confirmadas

- `FLEET_OPERATIONAL_PASSWORD` ainda não está configurado.
- Não foi testada uma sessão administrativa real com a senha correta.
- Não foi realizado teste em dois navegadores.
- A verificação global TypeScript possui erros preexistentes fora da integração Supabase.
- O frontend atual ainda depende do IndexedDB e dos dados demonstrativos.
