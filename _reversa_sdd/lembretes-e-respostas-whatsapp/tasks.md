# Lembretes e respostas pelo WhatsApp — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] Unit `agendamento-online` (banco, cliente do Google, confirmação)
- [ ] WAHA com uma sessão pareada, ou um simulador do endpoint `sendText`
- [ ] Rede Docker compartilhada entre os salões, o distribuidor e o WAHA
- [ ] Variáveis da seção Configuração de `design.md`, em especial `WEBHOOK_TOKEN` em **cada** salão

## Tarefas

- [ ] T-01, Envio de uma mensagem: modos, prefixo, fila em série, pausa, escolha do provedor e tratamento de erro sem exceção
  - Origem no legado: `app/whatsapp.js`, `enviarWhatsapp`, `enfileirar`, `_postEnvio`
  - Critério de pronto: duas chamadas simultâneas saem em ordem; falha devolve `{ok:false}`
  - Confiança: 🟢. Decidir antes: guardar o que falhou para nova tentativa (WA-04, NO-01)

- [ ] T-02, Envio em lote com intervalo aleatório entre itens
  - Origem no legado: `app/whatsapp.js`, `enviarWhatsappLote`
  - Critério de pronto: um resultado por item, na mesma ordem
  - Confiança: 🟢

- [ ] T-03, Catálogo de mensagens: 6 tipos de cliente com 10 variações cada, 2 de boas-vindas, substituição de marcadores, troca por salão e rodapé
  - Origem no legado: `app/mensagens.js`
  - Critério de pronto: nenhum marcador `{…}` sobra nos tipos de cliente; tipo desconhecido lança erro
  - Confiança: 🟢. Decidir antes: marcador sem dado (NO-04) e substituição com `$` (N-01)

- [ ] T-04, Lembrete próximo, com janela de ±15 minutos, marca ao fim do lote e execução ao subir dentro do horário
  - Origem no legado: `app/cron-lembretes.js`, `processarLembretes`
  - Critério de pronto: um horário às 10:00 entra numa só execução
  - Confiança: 🟢. Decidir antes: comparar datas com `datetime()` (NO-11) e **consultar a agenda antes de enviar (D-01)**

- [ ] T-05, Lembrete da véspera, com "amanhã" calculado pelo fuso e pelo deslocamento fixos
  - Origem no legado: `app/cron-lembretes.js`, `processarVespera`
  - Critério de pronto: agendamento às 00:30 de amanhã entra; às 00:30 de depois de amanhã, não
  - Confiança: 🟢. Decidir antes: nova tentativa e aviso de falha (NO-01) e quem marca depois do disparo (NO-07)

- [ ] T-06, Tornar o cron testável: separar a lógica do agendamento, para importar sem disparar
  - Origem no legado: `app/cron-lembretes.js` (agenda ao ser importado)
  - Critério de pronto: um teste chama `processarVespera` com um banco em memória
  - Confiança: 🟡 melhoria; o legado não tem

- [ ] T-07, Disparo manual da véspera
  - Origem no legado: `app/testar-vespera.js`
  - Critério de pronto: envia de verdade e grava as marcas, como o cron
  - Confiança: 🟢. Corrigir a mensagem de erro com precedência errada (NO-12)

- [ ] T-08, Busca de pendentes e texto da lista de ambiguidade
  - Origem no legado: `app/pendentes.js`
  - Critério de pronto: `fim` no futuro, em ordem de início, aceitando datas com `Z` e com `-03:00`
  - Confiança: 🟢. Decidir antes: comparar o telefone com e sem o 9 (WA-01)

- [ ] T-09, Senha do webhook: fechada por padrão, comparação em tempo constante, aviso no boot
  - Origem no legado: `app/server.js`, `exigirTokenWebhook`
  - Critério de pronto: 403 sem senha, com senha errada e sem senha configurada
  - Confiança: 🟢

- [ ] T-10, Identificação do remetente (`@c.us`, `@lid`, outros) e do dono
  - Origem no legado: `app/server.js`, `resolverTelefone`, `mesmoNumero`, `ehMensagemDoDono`
  - Critério de pronto: grupo é ignorado; `@lid` sem resolução devolve 502 nas rotas auxiliares
  - Confiança: 🟢. Decidir antes: tempo limite e conferência do status na consulta ao WAHA

- [ ] T-11, `POST /webhook-whatsapp`: ordem de tratamento e as três ações
  - Origem no legado: `app/server.js`, rota do webhook e `liberarAgenda`
  - Critério de pronto: os cenários de cancelamento e remarcação de `requirements.md`
  - Confiança: 🟢. **Decidir antes:** ~~prazo para cancelar (D-06)~~ _decidido em 2026-12-01: 2 horas antes, igual para todos; falta decidir se vale também para o `2`_; separar remarcação de cancelamento (D-02); registrar o `1` e avisar o salão (D-03); cancelar a cópia central também no caso 404 (WA-08)

- [ ] T-12, Rotas `/pendentes` e `/ambiguo`
  - Origem no legado: `app/server.js`
  - Critério de pronto: os status do `contracts.md`; `/ambiguo` só responde 200 depois de enviar
  - Confiança: 🟢. Decidir antes: conferir os itens do `/ambiguo` com o banco

- [ ] T-13, Distribuidor: descoberta dos alvos, consulta, trava de ambiguidade e repasse
  - Origem no legado: `app/webhook-dispatcher.js`
  - Critério de pronto: os cenários de `dispatcher.test.js` e `contrato-distribuidor.test.js`
  - Confiança: 🟢. Decidir antes: salão mudo na contagem (WA-02), autenticação do chamador (WA-10) e limite de requisições do salão (hipótese de `design.md`)

- [ ] T-14, Respostas com o texto exato e envio da resposta ao boas-vindas
  - Origem no legado: `app/server.js`, `mensagemBoasVindas`
  - Critério de pronto: dono iCloud recebe a mensagem de iPhone; os demais, a do Google
  - Confiança: 🟢. Conteúdo em `agenda-por-assinatura`

- [ ] T-15, Compose do distribuidor, sem porta publicada, na mesma imagem do motor
  - Origem no legado: `dispatcher/docker-compose.yml`
  - Critério de pronto: só containers da rede interna o alcançam
  - Confiança: 🟢 repositório / 🔴 servidor

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, estrutura e conteúdo de cada tipo de mensagem (`mensagens.test.js`)
- [ ] TT-02, senha do webhook: recusa e aceita (`webhook-auth.test.js`)
- [ ] TT-03, `2` e `3`: cancela o futuro, ignora o passado, atrasado ainda cancela, dois pendentes não cancelam, data com `-03:00` (`webhook-respostas.test.js`)
- [ ] TT-04, rotas auxiliares e trava no próprio salão (`pendentes.test.js`)
- [ ] TT-05, distribuidor com salões falsos, inclusive salão mudo e prazos (`dispatcher.test.js`)
- [ ] TT-06, contrato real por HTTP entre distribuidor e dois salões (`contrato-distribuidor.test.js`)

Não existem no legado 🟢:

- [ ] TT-07, `whatsapp.js`: fila, pausas, escolha do provedor e chamada ao WAHA
- [ ] TT-08, `cron-lembretes.js` (depende da T-06)
- [ ] TT-09, rodapé no modo central e troca de textos pelo `dados.json`
- [ ] TT-10, mensagem do dono (protocolo, e número mais palavra)
- [ ] TT-11, resposta `1`
- [ ] TT-12, telefone sem o nono dígito

## Tarefas de Migração de Dados

- [ ] TM-01, Manter `status` como `confirmado` ou `cancelado`. Qualquer valor novo (D-02, D-03) precisa de migração e revisão de `pendentes.js`, do cron e das métricas
- [ ] TM-02, Manter as colunas `lembrete_enviado` e `lembrete_vespera_enviado` e os IDs dos eventos do Google

## Ordem Sugerida

1. T-03: não depende de rede.
2. T-01 e T-02: envio; já dá para mandar a confirmação.
3. T-08 a T-12: respostas. Decisões D-02, D-03 e D-06 **antes** da T-11.
4. T-13 e T-15: distribuidor, só com mais de um salão.
5. T-04 a T-07: lembretes, depois do envio; a decisão D-01 antes da T-04.

## Lacunas Pendentes (🔴)

- Se o WAHA reenvia eventos perdidos (afeta a T-13).
- O valor do prazo para cancelar e a quem ele se aplica (T-11).
- Qual deve ser o comportamento do lembrete com evento apagado, movido ou Google fora do ar (T-04).
- Roteiro de troca para o número de reserva, que o dono tem mas **não está conectado** (troca = reconectar uma sessão do WAHA).
