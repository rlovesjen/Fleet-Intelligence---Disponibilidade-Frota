# Regras operacionais

## Equipamentos

- Cada equipamento possui UUID interno.
- O código original é preservado em `original_code`.
- O código original é único.
- Fabricante e tipo são opcionais no banco.
- Status operacional é obrigatório.
- Equipamentos são desativados logicamente.
- Equipamentos inativos mantêm histórico.

## Status e disponibilidade

Status iniciais:

- Liberado;
- Em preventiva;
- Em corretiva;
- No lavador;
- Aguardando peça;
- Sem status.

Disponibilidade:

- Liberado: `available`.
- Status de manutenção ou lavador: `unavailable`.
- Sem status: `no_status`.

Disponibilidade é calculada pela configuração do status e não pode ser editada diretamente.

## Ordens de serviço

- Uma empilhadeira pode possuir várias OS abertas.
- Cada OS possui código, descrição, situação, abertura, previsão, encerramento e observações.
- Encerrar uma OS não altera automaticamente o status do equipamento.
- OS encerradas não são apagadas.
- Histórico registra criação e alterações.

## Histórico

O banco separa:

- histórico de status;
- histórico operacional;
- histórico de OS;
- avaliações.

Os registros preservam origem e papel:

- `operational`;
- `admin`;
- `migration`;
- `system`.

## Programação das atualizações

- Intervalo inicial: 30 minutos.
- Horários de 00:00 até 23:30.
- Timezone: `America/Sao_Paulo`.
- A programação é geral da operação.
- Horários são calculados a partir da versão vigente.
- Ocorrências futuras não são materializadas.
- Uma avaliação efetiva após 10 minutos do horário previsto é atrasada.
- Alterações da programação criam nova versão.
- Avaliações permanecem associadas à versão vigente no momento.

## Avaliações

Uma avaliação registra:

- versão da programação;
- horário previsto;
- horário efetivo;
- total considerado;
- quantidade indisponível;
- responsável;
- observações.

Somente equipamentos indisponíveis são armazenados individualmente.

O snapshot histórico preserva:

- código original;
- fabricante;
- status;
- disponibilidade.

Alterações posteriores no equipamento não alteram a avaliação antiga.

## Modos

### Operacional

- Consulta equipamentos ativos.
- Pode atualizar status e observações operacionais.
- Pode registrar avaliações.
- Não executa funções administrativas.
- Não lê configurações administrativas.
- Sessão sem expiração por inatividade.
- Tokens são renovados automaticamente.
- Pode ser encerrada manualmente.

### Administrativo

- Consulta registros ativos e inativos.
- Cadastra e administra equipamentos.
- Administra fabricantes, tipos e status.
- Administra OS, configurações e versões da programação.
- Consulta históricos.
- Sessão expira após uma hora de inatividade.
- Pode ser encerrada manualmente.

## Dados demonstrativos

Os dados demonstrativos continuam no frontend para desenvolvimento e fallback.

Eles não devem ser misturados com dados reais.

O Supabase possui uma carga inicial de desenvolvimento com 78 códigos fictícios:

- 26 YALE;
- 52 TOYOTA.

Essa carga não representa dados reais da empresa.
