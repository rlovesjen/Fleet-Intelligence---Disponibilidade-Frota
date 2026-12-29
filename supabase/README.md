# Supabase — Fleet Intelligence

## Ambiente de desenvolvimento

O projeto de desenvolvimento é `fleet-intelligence-dev`.

O frontend usa:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Essas variáveis ficam em `.env.local` e não devem ser versionadas.

## Migrations

Os arquivos em `supabase/migrations` são versionados e devem ser aplicados em
ordem crescente.

Não editar ou remover migrations já aplicadas. Correções devem ser criadas
como novas migrations.

Os arquivos com timestamps históricos antigos são marcadores no-op. As
migrations aplicadas no ambiente de desenvolvimento estão representadas pelos
arquivos com os timestamps registrados no histórico do Supabase.

## Carga inicial

O arquivo `supabase/seeds/20261228_initial_fleet.sql` contém a carga inicial de
desenvolvimento:

- dois fabricantes;
- seis status operacionais;
- 78 equipamentos;
- uma programação inicial de 30 minutos.

O seed é idempotente e não sobrescreve registros existentes.

Não executar o seed em produção antes de confirmar a carga oficial.

## Secrets da Edge Function

A Edge Function `fleet-session` exige secrets no Supabase Dashboard:

- `FLEET_ADMIN_PASSWORD`
- `FLEET_OPERATIONAL_PASSWORD`

Não versionar valores de senha.

Os secrets padrão do Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY` e
`SUPABASE_SERVICE_ROLE_KEY`) são disponibilizados pela plataforma.

## Execução de testes

Testes de banco devem ser feitos em ambiente de desenvolvimento:

- consultar tabelas e views;
- executar RPCs com claims `operational` e `admin`;
- testar acesso sem sessão;
- testar escrita direta bloqueada;
- verificar histórico;
- verificar consistência de avaliações;
- verificar persistência em consultas separadas;
- limpar dados fictícios de teste.

Não usar dados reais da empresa em testes externos.

## Preparação para produção

Antes de publicar:

1. revisar o histórico de migrations;
2. aplicar migrations em um projeto de staging;
3. executar o seed somente quando a carga oficial estiver aprovada;
4. configurar os secrets;
5. revisar RLS e grants;
6. executar os testes obrigatórios;
7. confirmar a configuração de timezone;
8. aplicar as migrations em produção sem usar o seed de desenvolvimento.
