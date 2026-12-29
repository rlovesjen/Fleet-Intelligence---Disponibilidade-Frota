# Implantação

## Requisitos

- Node.js 22 e npm.
- Projeto Supabase ativo com migrations aplicadas e RLS validado.
- Hospedagem estática para o build Vite (planejada: Vercel).

## Variáveis de ambiente do frontend

```env
VITE_SUPABASE_URL=<URL_DO_PROJETO>
VITE_SUPABASE_PUBLISHABLE_KEY=<CHAVE_PUBLICAVEL>
```

Nunca expor `service_role`, `sb_secret`, senhas administrativas ou secrets de Edge Function no frontend.

## Build

```bash
npm.cmd install
npx.cmd tsc --noEmit
npm.cmd run build
```

A saída estática é gerada em `dist/`.

## Supabase

Antes de publicar:

1. Revisar e alinhar o histórico de migrations (incluindo as 6 migrations presentes no remoto sem arquivo local).
2. Aplicar `20261229202000_fleet_history_admin_only_lockdown.sql` no SQL Editor / pipeline do ambiente alvo.
3. Confirmar via consulta somente leitura que `anon` e `PUBLIC` não têm privilégios nem policies em `fleet_update_batches`, `fleet_update_batch_items` e `equipment_status_history`.
4. Confirmar que `authenticated` possui apenas `SELECT` nas tabelas de histórico com policy exigindo `public.fleet_role() = 'admin'`.
5. Implantar a Edge Function `fleet-session` com `verify_jwt=false` e secret `FLEET_ADMIN_PASSWORD` configurado.
6. Não executar o seed de desenvolvimento em produção.

## Hospedagem (Vercel)

- Framework preset: Vite.
- Build command: `npm run build`.
- Output directory: `dist`.
- Configurar SPA fallback para `index.html`.
- Configurar `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no ambiente de build.
- Utilizar HTTPS.

## Checklist pós-publicação

- Acesso público carrega apenas frota ativa e não acessa o histórico.
- Login administrativo via `fleet-session`, restauração e refresh de sessão.
- Alteração individual, em massa e pelo modal registrando somente mudanças efetivas de status.
- Exportações no navegador: Histórico (`.xlsx`), Frota atual (`.xlsx`), Relatório Gerencial (`.pdf`) e Relatório Analítico (`.pdf`).
- Ausência de secrets no bundle.
