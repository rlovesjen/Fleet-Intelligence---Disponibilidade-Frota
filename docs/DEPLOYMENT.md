# Implantação

## Requisitos

- Node.js 22.
- npm.
- Projeto Supabase ativo.
- URL e chave publicável do projeto.
- Secrets da Edge Function.
- Hospedagem de arquivos estáticos para o build Vite.

## Variáveis do frontend

```env
VITE_SUPABASE_URL=<URL_DO_PROJETO>
VITE_SUPABASE_PUBLISHABLE_KEY=<CHAVE_PUBLICAVEL>
```

Não usar:

- `service_role`;
- `sb_secret`;
- senhas;
- secrets de Edge Function.

## Build

```bash
npm.cmd install
npm.cmd run build
```

O resultado fica em `dist`.

## Supabase

Antes da publicação:

1. confirmar o projeto de desenvolvimento;
2. revisar migrations;
3. aplicar migrations em staging;
4. validar RLS e RPCs;
5. configurar secrets;
6. testar autenticação;
7. executar seed somente quando aprovado;
8. aplicar migrations em produção;
9. não executar o seed de desenvolvimento em produção.

## Edge Function

`fleet-session` deve estar implantada com `verify_jwt=false`, pois ela valida a senha compartilhada antes de emitir uma sessão Supabase Auth.

Secrets necessários:

- `FLEET_ADMIN_PASSWORD`;
- `FLEET_OPERATIONAL_PASSWORD`.

Os secrets padrão do Supabase são fornecidos pela plataforma.

## Hospedagem

O projeto gera arquivos estáticos.

A hospedagem deve:

- servir `index.html`;
- entregar os assets do `dist`;
- configurar SPA fallback para `index.html`;
- usar HTTPS;
- configurar as variáveis Vite no ambiente de build.

Não há confirmação de uma plataforma específica de hospedagem no repositório.

## Verificações pós-publicação

- build concluído;
- login operacional;
- restauração da sessão;
- refresh automático;
- consulta de equipamentos;
- bloqueio sem sessão;
- operação administrativa protegida;
- persistência após recarregar;
- teste em navegador adicional;
- ausência de secrets no bundle.
