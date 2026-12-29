# Regras operacionais

## Equipamentos

- Cada equipamento possui UUID interno e `original_code` único.
- Fabricante, modelo e tipo são opcionais no banco.
- Status operacional é obrigatório.
- Equipamentos são desativados logicamente (`is_active = false`).
- Indicadores, gráficos, Fleet Map, lista de frota e relatórios gerenciais consideram apenas equipamentos **ativos**.
- Equipamentos inativos continuam preservados no banco e têm o código exibido normalmente quando referenciados no histórico de status.

## Status e disponibilidade

- Os status e suas classificações (`available`, `unavailable`, `no_status`) são lidos diretamente de `operational_statuses`.
- Status iniciais: `Liberado` (Disponível); `Em preventiva`, `Em corretiva`, `No lavador`, `Aguardando peça` (Indisponível); `Sem status` (Sem status).
- Critério de disponibilidade: `disponíveis ÷ frota total ativa`.
- Equipamentos sem status não são classificados como disponíveis nem como indisponíveis confirmados.

## Ordens de serviço

- Uma empilhadeira pode possuir várias OS abertas no banco.
- Cada OS armazena código, descrição, status (`open`, `closed`, `cancelled`), abertura, previsão, encerramento e observações.
- Encerrar uma OS não altera automaticamente o status do equipamento.

## Histórico de alterações de status (Etapa 4)

- Registra **exclusivamente alterações efetivas de status** (quando `status anterior` ≠ `status atual`).
- Cadastro inicial, salvamento do mesmo status e alterações exclusivamente cadastrais ou de OS/previsão/observações não são exibidos como alterações de status.
- Exibição restrita ao modo administrador, contendo somente: **Equipamento**, **Data** (`dd/MM/yyyy`), **Horário** (`HH:mm`, `America/Sao_Paulo`), **Status anterior** e **Status atual**.
- Exportação Excel fiel aos registros exibidos e ao período selecionado.

## Relatórios gerenciais e operacionais (Etapa 5)

- **Relatório gerencial (PDF):** sempre reflete a frota ativa completa no momento da geração (Página 1: dashboard gerencial; Página 2+: relação completa da frota com paginação automática e espaço reservado para logotipo).
- **Relatório analítico (PDF):** reflete o recorte de filtros aplicado na página de Análises, detalhando indisponibilidade por modelo, comparativo por fabricante, distribuição por status e equipamentos indisponíveis.
- **Exportar frota (Excel):** fotografia atual dos equipamentos (distinta do histórico de alterações).

## Modos de acesso

- **Público (sem login):** consulta apenas equipamentos ativos, indicadores e relatórios gerenciais; não realiza alterações nem acessa o histórico de status.
- **Administrativo:** autenticado via Edge Function `fleet-session`, gerencia equipamentos, status, OS, campos personalizados e acessa/exporta o histórico de alterações de status.

## Dados demonstrativos

O fluxo normal não utiliza dados demonstrativos ou simulados. O seed `supabase/seeds/20261228_initial_fleet.sql` contém dados fictícios apenas para desenvolvimento e não deve ser executado em produção.
