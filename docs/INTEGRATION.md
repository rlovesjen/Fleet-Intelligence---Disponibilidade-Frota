# Integração frontend e Supabase

## Estado atual

A integração Supabase está preparada no backend e nos serviços, mas ainda não está conectada ao `useFleetData`.

O frontend continua usando:

- dados demonstrativos;
- IndexedDB;
- importação antiga.

## Cliente

`src/services/supabase/client.ts`:

- lê `VITE_SUPABASE_URL`;
- lê `VITE_SUPABASE_PUBLISHABLE_KEY`;
- valida a configuração;
- cria cliente tipado;
- habilita persistência de sessão;
- habilita refresh automático.

O cliente não contém credenciais hardcoded.

## Serviços disponíveis

`src/services/supabase/fleetService.ts` oferece contratos para:

- consultar equipamentos;
- consultar históricos;
- consultar fabricantes, tipos e status;
- consultar configurações;
- consultar ordens de serviço;
- consultar programação e avaliações;
- cadastrar ou editar equipamentos;
- alterar dados operacionais;
- desativar e reativar;
- cadastrar fabricantes e tipos;
- administrar status;
- administrar configurações;
- criar ou encerrar OS;
- criar versões da programação;
- registrar avaliações;
- registrar metadados de exportação.

## Mapper

`fleetDataMapper.ts` converte `v_fleet_equipment` para `Equipment`.

O mapper:

- usa `original_code` como `Equipment.id`;
- converte disponibilidade do banco para português;
- converte status;
- transforma campos nullable em opcionais;
- marca `isDemoData` como falso.

Novos status administrativos não presentes no union atual do frontend serão rejeitados pelo mapper.

## Sessões

`authSessionService.ts`:

- restaura sessão existente;
- valida `app_metadata.fleet_role`;
- atualiza sessão quando necessária;
- inicia sessão pela Edge Function;
- encerra sessão manualmente;
- aplica timer de inatividade apenas ao modo administrativo.

A sessão operacional não possui expiração por inatividade.

## Edge Function

`supabase/functions/fleet-session/index.ts`:

- valida a senha compartilhada no backend;
- cria ou atualiza uma conta compartilhada;
- define `fleet_role`;
- retorna uma sessão Supabase Auth.

Secrets necessários:

- `FLEET_ADMIN_PASSWORD`;
- `FLEET_OPERATIONAL_PASSWORD`;
- secrets padrão do Supabase.

`FLEET_ADMIN_PASSWORD` foi confirmado acessível pela função sem revelar seu valor.
`FLEET_OPERATIONAL_PASSWORD` ainda não está configurado.

## Funcionalidades já testadas no banco

- cadastro e edição de equipamento;
- desativação e reativação;
- alteração operacional;
- criação de múltiplas OS;
- encerramento de OS;
- histórico de status;
- histórico operacional;
- histórico de OS;
- geração de horários;
- registro de avaliação;
- preservação de snapshot histórico;
- versionamento da programação;
- acesso sem sessão bloqueado;
- permissões administrativas bloqueadas para operacional;
- escrita direta bloqueada;
- views analíticas.

## Funcionalidades pendentes

- integração do `useFleetData` com `fleetService`;
- fallback controlado Supabase → IndexedDB → demonstrativos;
- atualização operacional persistida pela interface;
- autenticação operacional real em produção;
- painel administrativo;
- integração de programação e avaliações;
- integração de exportação;
- remoção gradual do IndexedDB;
- teste em dois navegadores.
