# Avisos à gestão — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] Um bot do Telegram e o chat de ao menos um destino, para o teste real
- [ ] Envio de WhatsApp (`lembretes-e-respostas-whatsapp`), ainda que simulado
- [ ] Variáveis e campos da ficha da seção Configuração de `design.md`

## Tarefas

- [ ] T-01, Montar o texto do aviso, por tipo, com o telefone opcional
  - Origem no legado: `app/telegram.js`, `montarAviso`
  - Critério de pronto: os três cabeçalhos e a linha do telefone só quando informado
  - Confiança: 🟢. Decidir antes: escapar nome, serviço e profissional (NO-08)

- [ ] T-02, Converter o aviso para o WhatsApp
  - Origem no legado: `app/telegram.js`, `htmlParaWhatsapp`
  - Critério de pronto: negrito vira `*texto*`; tags removidas
  - Confiança: 🟢. Se a T-01 passar a escapar, decodificar as entidades aqui, senão `&amp;` aparece literal 🟡

- [ ] T-03, Envio ao Telegram, sem efeito sem token ou sem chat, com erro em resposta que não seja 2xx
  - Origem no legado: `app/telegram.js`, `enviarTelegram`
  - Critério de pronto: nenhuma chamada sai sem token; resposta 400 vira erro
  - Confiança: 🟢. Decidir antes: tempo limite

- [ ] T-04, Notificar destinos sem repetição, sem esperar
  - Origem no legado: `app/telegram.js`, `notificar`
  - Critério de pronto: chats iguais geram uma só chamada; erro de um não impede o outro
  - Confiança: 🟢

- [ ] T-05, Unir os canais
  - Origem no legado: `app/server.js`, `avisarGestao`, `CHAT_SALAO`, `WHATSAPP_AVISO_SALAO`
  - Critério de pronto: Telegram e WhatsApp funcionam independentes; o WhatsApp vai só ao salão, sem prefixo
  - Confiança: 🟢. Decidir antes: usar o resultado do envio para registrar a falha, já que o `catch` atual não dispara

- [ ] T-06, Chamar os avisos nos três pontos
  - Origem no legado: `app/server.js`, `POST /agendamento` e o webhook
  - Critério de pronto: `novo` com telefone; `remarcar` e `cancelado` sem telefone e só depois de liberar a agenda
  - Confiança: 🟢. Decidir antes: D-02 e D-03

- [ ] T-07, Ler chats e número da ficha e do `.env`, com a precedência da ficha
  - Origem no legado: `app/server.js`, início; `app/seed.js`, coluna do profissional
  - Critério de pronto: a ficha vence o `.env`; chat do profissional vem do banco
  - Confiança: 🟢

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, o webhook chama `notificar` ao cancelar e não chama quando não há horário a cancelar (`webhook-respostas.test.js`, `pendentes.test.js`)

Não existem no legado 🟢:

- [ ] TT-02, `montarAviso` e `htmlParaWhatsapp`
- [ ] TT-03, `notificar` com chats iguais, vazios e com erro
- [ ] TT-04, `enviarTelegram` sem token e com resposta de erro
- [ ] TT-05, `avisarGestao` com e sem número de WhatsApp
- [ ] TT-06, o aviso `novo` na marcação, com e sem Telegram
- [ ] TT-07, nome com `<` e `&` (se NO-08 for tratada)

## Tarefas de Migração de Dados

- [ ] TM-01, Manter `profissionais[].telegram_chat_id`, `negocio.telegram_chat_id` e `negocio.whatsapp_aviso` na ficha, sem renomear: o painel os grava e o motor os lê

## Ordem Sugerida

1. T-01 a T-04: funções puras e envio, testáveis sem rede.
2. T-07 e T-05: configuração e união dos canais.
3. T-06: ligação nos eventos, depois de `agendamento-online` e do webhook.

## Lacunas Pendentes (🔴)

- Quais salões usam Telegram, WhatsApp ou os dois.
- Se o bot é único ou por salão.
- Se a dona de cada salão realmente recebe os avisos.
