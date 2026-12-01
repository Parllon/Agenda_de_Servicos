# Lembretes e respostas pelo WhatsApp

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: nada foi executado nem enviado.
> Códigos `RN` e `D`: `../domain.md`. Códigos `WA`, `NO`, `AG`: `../code-analysis.md`.

## Visão Geral

🟢 O sistema fala com o cliente final pelo WhatsApp: confirma a marcação, lembra na véspera e perto do horário, e entende as respostas `1` (confirmar), `2` (reagendar) e `3` (cancelar). Todos os salões em modo central usam um único número, e um distribuidor entrega cada resposta ao salão certo.

## Responsabilidades

- 🟢 Enviar mensagens com ritmo "humano", em fila.
- 🟢 Montar os textos, sorteando uma variação a cada envio.
- 🟢 Disparar os lembretes (processo `cron`, um por salão).
- 🟢 Receber e proteger o webhook de respostas.
- 🟢 Cancelar o horário quando o cliente responde `2` ou `3`, sem agir se houver dúvida.
- 🟢 Reconhecer o "oi" do dono e dar a ele os links (o conteúdo das boas-vindas fica em `agenda-por-assinatura`).
- 🟢 Distribuir as respostas do número central entre os salões.

**Fora desta unit:** o aviso ao salão sobre novo, remarcado e cancelado (`avisos-a-gestao`), a troca dos textos por salão (`personalizacao-por-cliente`) e o `.ics` (`agenda-por-assinatura`).

## Regras de Negócio

### Envio

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Com `WHATSAPP_MODE=desativado`, nada é enviado e o retorno é `{ok:false, desativado:true}` | — | 🟢 |
| R-02 | Cada envio entra numa fila do processo e sai um por vez | RN-33 | 🟢 |
| R-03 | Antes de cada envio há uma pausa aleatória (3 a 12 s). No modo central a opção `imediato` é ignorada | RN-33 | 🟢 |
| R-04 | Lotes esperam de 30 a 120 s entre um item e o próximo | RN-33 | 🟢 |
| R-05 | Com o prefixo ligado, a mensagem começa com `[<rótulo>] `, e o rótulo padrão é o nome do salão (`CLIENTE`). Avisos internos e a lista de horários vão sem prefixo | RN-29 | 🟢 |
| R-06 | No modo central com `WAHA_URL`, o envio vai ao WAHA para `<telefone>@c.us`. Sem `WAHA_URL`, vai à Evolution ou à Z-API, conforme `WHATSAPP_PROVIDER` | — | 🟢 |
| R-07 | Falha de envio nunca interrompe quem chamou: vira `{ok:false}` e é registrada. Não há nova tentativa | RN-32 | 🟢 |
| R-08 | A opção `respeitarHorario` existe, mas nenhum chamador a usa | — | 🟢 |

### Lembretes

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-09 | Só agendamento `confirmado` recebe lembrete | — | 🟢 |
| R-10 | **Lembrete próximo:** a cada 30 minutos, seleciona quem começa entre `ANTECEDENCIA_MIN − 15` e `ANTECEDENCIA_MIN + 15` minutos (padrão: 45 a 75), com a marca em 0 | RN-31 | 🟢 |
| R-11 | **Véspera:** uma vez por dia, às `LEMBRETE_VESPERA_HORA` (padrão 21h), no fuso do salão, para quem tem horário no dia seguinte, com a marca em 0 | RN-31 | 🟢 |
| R-12 | As duas marcas são independentes | — | 🟢 |
| R-13 | A marca vira 1 só para quem o envio deu certo, e só depois que o lote inteiro termina | RN-32 | 🟢 |
| R-14 | Ao subir, o cron roda o lembrete próximo uma vez, só se estiver entre 8h e 21h (hora local do container) | — | 🟢 |
| R-15 | O lembrete usa o primeiro nome | — | 🟢 |
| R-16 | A lista do lote é fixada no início: o status não é conferido de novo a cada envio | — | 🟢 |
| R-17 | ⚠️ **Falha conhecida (RN-26):** o cron lê **só o banco**. Evento apagado ou movido no Google não muda o lembrete | RN-26 | 🟢 |

### Textos

| ID | Regra | Conf. |
|---|---|---|
| R-18 | Há 8 tipos: `confirmacao`, `vespera`, `lembrete1h`, `reagendar`, `confirmado`, `cancelado`, `boas_vindas_google` e `boas_vindas_iphone` | 🟢 |
| R-19 | Os 6 primeiros têm 10 variações, e as boas-vindas têm 1. Cada envio sorteia uma | 🟢 |
| R-20 | A confirmação oferece `2` e `3`; a véspera, `1`, `2` e `3`; o lembrete próximo, nenhuma opção | 🟢 |
| R-21 | `confirmacao` e `vespera` ganham um rodapé de contato **só** no modo central e com número cadastrado. O link é `<LANDING_URL>/link`, ou `wa.me` sem `LANDING_URL` | 🟢 |
| R-22 | O salão pode trocar os textos de qualquer tipo no `dados.json`. A lista dele substitui a padrão inteira | 🟢 |
| R-23 | Só são trocados os marcadores presentes nos dados enviados. Um marcador sem dado chega **literal** ao cliente (NO-04) | 🟢 |

### Respostas

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-24 | O webhook responde 200 antes de processar | — | 🟢 |
| R-25 | Sem `WEBHOOK_TOKEN` configurado ou com senha errada, o salão responde 403. Vale para as três rotas | — | 🟢 |
| R-26 | Só mensagens recebidas (`event = message`, não enviadas por nós) e de conversa individual são processadas. O remetente `@lid` é resolvido pelo WAHA | — | 🟢 |
| R-27 | Mensagem do dono (contém o protocolo do cadastro, ou vem de um número do salão com "ativar" ou "agenda") recebe as boas-vindas e encerra | RN-37 | 🟢 |
| R-28 | Só o texto exato `1`, `2` ou `3`, sem espaços nas pontas, é uma resposta. O resto é ignorado | — | 🟢 |
| R-29 | **Pendente** é `confirmado` com `fim` no futuro. O mais próximo vem primeiro | RN-19 | 🟢 |
| R-30 | Sem pendente: no central, silêncio; no próprio, "Não encontrei um agendamento ativo no seu número" | RN-35 | 🟢 |
| R-31 | Com mais de um pendente e resposta `2` ou `3`: **nada é cancelado** e o cliente recebe a lista | RN-22 | 🟢 |
| R-32 | `1` confirma o mais próximo: grava o mesmo status e responde `confirmado`. Não avisa o salão | RN-24 | 🟢 |
| R-33 | `2` e `3` apagam o evento da agenda do profissional e a cópia central; só então gravam `cancelado`. Evento inexistente (404 ou 410) conta como apagado. Agendamento **sem** `google_event_id` também é cancelado, mas só no banco e sem aviso no log de erro (`app/server.js`, `liberarAgenda`) _[Revisão: acrescentado]_ | RN-23 | 🟢 |
| R-34 | Se a agenda recusar, o horário continua marcado e o cliente é orientado a falar com o salão | RN-23 | 🟢 |
| R-35 | `2` avisa a gestão como `remarcar` e responde com o link; `3` avisa como `cancelado` e responde com o texto de cancelamento | — | 🟢 |
| R-36 | Não há prazo mínimo nem confirmação antes de cancelar | RN-19, RN-25 | 🟢 |

### Distribuidor

| ID | Regra | Conf. |
|---|---|---|
| R-37 | Entrega a cada mensagem a **todos** os salões em modo central, descobertos lendo `clientes/*/.env` a cada mensagem | 🟢 |
| R-38 | Cada chamada leva o `WEBHOOK_TOKEN` do salão no cabeçalho `X-Webhook-Token` | 🟢 |
| R-39 | Para `2` ou `3` recebidos, antes de repassar, pergunta a todos os salões os horários pendentes do remetente | 🟢 |
| R-40 | Se o total passa de um, **não repassa** e pede a um salão com horário que envie a lista, ordenada pelo início. Se ele falhar, tenta o próximo. Se todos falharem, nada é feito | 🟢 |
| R-41 | Salão que não responde à consulta fica fora da contagem (WA-02) | 🟢 |
| R-42 | Para qualquer outra mensagem, repassa o corpo original | 🟢 |
| R-43 | Prazos: 8 s nas consultas e repasses; 60 s no envio da lista | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Enviar uma mensagem com fila, pausa e prefixo | Must | duas chamadas simultâneas saem em ordem, uma por vez | 🟢 |
| RF-02 | Enviar um lote espaçado | Must | resultado por item, na mesma ordem | 🟢 |
| RF-03 | Montar mensagens por tipo, com sorteio e substituição | Must | tipo desconhecido lança erro | 🟢 |
| RF-04 | Lembrete da véspera | Must | R-11 | 🟢 |
| RF-05 | Lembrete próximo | Must | R-10 | 🟢 |
| RF-06 | Proteger o webhook com senha | Must | 403 sem senha, com senha errada ou sem senha configurada | 🟢 |
| RF-07 | Cancelar pelo `2` ou `3` | Must | R-29 a R-35 | 🟢 |
| RF-08 | Não cancelar quando há mais de um pendente | Must | R-31 e R-40 | 🟢 |
| RF-09 | Distribuir as respostas entre os salões | Must | R-37 a R-42 | 🟢 |
| RF-10 | Confirmar pelo `1` | Should | R-32 | 🟢 |
| RF-11 | Responder ao "oi" do dono | Should | R-27 | 🟢 |
| RF-12 | Consultar pendentes e enviar a lista a pedido do distribuidor | Must | rotas de `contracts.md` | 🟢 |
| RF-13 | Rodapé de contato | Could | R-21 | 🟢 |
| RF-14 | Trocar textos por salão | Should | R-22 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | senha comparada em tempo constante | `app/server.js`, `exigirTokenWebhook` (`timingSafeEqual`) | 🟢 |
| Segurança | webhook fechado por padrão; aviso no boot sem senha | `app/server.js` | 🟢 |
| Disponibilidade | o distribuidor responde 200 na hora e falha de um salão não afeta os demais | `webhook-dispatcher.js` | 🟢 |
| Performance | tempo limite de 15 s no WAHA; 8 s e 60 s no distribuidor | `whatsapp.js`, `webhook-dispatcher.js` | 🟢 |
| Segurança | o distribuidor não pede senha de quem o chama; depende de a porta não ser publicada | `dispatcher/docker-compose.yml` (WA-10) | 🟢 repositório / 🔴 servidor |
| Escalabilidade | o distribuidor consulta todos os salões a cada `2` ou `3` | `tratarWebhook` | 🟢 |
| Limite | corpo de até cerca de 1 MB no distribuidor; 10 KB no salão (WA-07) | `webhook-dispatcher.js`, `server.js` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: cancelar o único horário
  Dado um agendamento confirmado e futuro de 5521999990000
  Quando esse número responde "3"
  Então o evento é apagado da agenda do profissional
  E o agendamento fica "cancelado"
  E o salão recebe o aviso "cancelado"
  E o cliente recebe a mensagem de cancelamento

Cenário: remarcar
  Dado o mesmo agendamento
  Quando o cliente responde "2"
  Então o horário é cancelado como no cenário anterior
  E o aviso à gestão é "remarcar"
  E o cliente recebe o link para marcar de novo

Cenário: dois horários pendentes
  Dado dois agendamentos futuros do mesmo número, no mesmo salão ou em salões diferentes
  Quando o cliente responde "3"
  Então nada é cancelado
  E o cliente recebe uma única lista com os horários e o contato de cada salão

Cenário: horário passado
  Dado um agendamento confirmado cujo fim já passou
  Quando o cliente responde "3"
  Então nada é apagado e o salão não é avisado

Cenário: atendimento em andamento
  Dado um agendamento que começou mas ainda não terminou
  Quando o cliente responde "3"
  Então ele é cancelado

Cenário: agenda recusa apagar
  Dado que o Google recusa a exclusão do evento
  Quando o cliente responde "3"
  Então o agendamento continua "confirmado"
  E o cliente é orientado a falar com o salão

Cenário: senha errada
  Quando alguém chama o webhook sem a senha do salão
  Então recebe 403 e nada é processado

Cenário: salão sem horário no modo central
  Dado um cliente com horário só no salão A
  Quando ele responde "3"
  Então o salão B não responde nada

Cenário: lembrete da véspera
  Dado um agendamento confirmado para amanhã, com a marca em 0
  Quando chega a hora configurada
  Então o cliente recebe a mensagem de véspera com as opções 1, 2 e 3
  E a marca passa a 1 depois do lote

Cenário: envio falha
  Dado que o WAHA está fora do ar
  Quando o cron tenta enviar a véspera
  Então a marca continua em 0
  E nenhuma nova tentativa é programada
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-09, RF-12 | Must | sem eles não há mensagem, lembrete nem cancelamento seguro |
| RF-10, RF-11, RF-14 | Should | importantes, com alternativa manual |
| RF-13 | Could | conforto |

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| WA-01 | nono dígito: resposta pode ser ignorada | Alta |
| NO-01 | véspera perdida não é tentada de novo | Alta |
| NO-02 | texto de terceiros enviado pelo número do SlotMe | Alta |
| RN-26 | lembrete não consulta a agenda | média, a avaliar |
| WA-02 a WA-05 | salão mudo some da contagem; log com mensagens de todos; fila perdida; fila por processo | Média |
| NO-04 a NO-07 | marcador literal; marca no fim do lote; lote desatualizado; quem marca depois da véspera | Média |
| WA-06 a WA-11, NO-10 a NO-12 | provedor antigo, corpo grande, cópia central, `1` sem efeito, distribuidor sem senha, protocolo, fuso, texto comparado, teste manual | Baixa |
| N-01 | a substituição dos marcadores usa `replaceAll` com texto de reposição: um nome com `$&` ou `$'` sai alterado 🟡 | Baixa |

## Desejado, ainda não implementado

| ID | Desejo | Origem |
|---|---|---|
| D-01 | consultar a agenda antes de cada lembrete | `../questions.md` pergunta 3 |
| D-02 | separar remarcação de cancelamento | pergunta 5 |
| D-03 | o salão saber quem confirmou presença | pergunta 6 |
| D-06 | prazo mínimo para cancelar: **decidido em 2026-12-01**, 2 horas antes do horário, igual para todos os salões; depois disso o cliente é orientado a falar com o salão. Ainda não implementado | perguntas 4 e 15 |
| — | números de WhatsApp de reserva: o dono os tem, mas não estão conectados (troca = reconectar uma sessão do WAHA); falta o roteiro | perguntas 8 e 11 |

## Lacunas

- 🔴 Se o WAHA reenvia um evento quando o distribuidor está fora do ar.
- 🔴 `WHATSAPP_PROVIDER` nos salões do servidor (WA-06).
- 🔴 Fuso real dos containers (NO-10).
- 🔴 Volume diário de lembretes por salão, que define o peso de NO-06.
- 🟡 Entrega a quem nunca escreveu ao número central: segundo o dono, o número "já é quente e funciona"; não há teste registrado.

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `app/whatsapp.js` | `enviarWhatsapp`, `enviarWhatsappLote`, `enfileirar`, `_postEnvio`, `dentroDoHorario` | 🟢; sem teste |
| `app/mensagens.js` | `montarMensagem`, `rodapeContato`, `PADRAO` | 🟢 |
| `app/cron-lembretes.js` | `processarLembretes`, `processarVespera` | 🟢; sem teste |
| `app/testar-vespera.js` | disparo manual | 🟢 |
| `app/pendentes.js` | `listarPendentes`, `montarAvisoAmbiguo` | 🟢 |
| `app/server.js` | rotas `/webhook-whatsapp`, `/pendentes`, `/ambiguo`; `resolverTelefone`, `ehMensagemDoDono`, `exigirTokenWebhook` | 🟢 |
| `app/webhook-dispatcher.js` | `alvosCentral`, `enviarHttp`, `tratarWebhook` | 🟢 |
| `app/__tests__/` | `webhook-auth`, `webhook-respostas`, `pendentes`, `dispatcher`, `contrato-distribuidor`, `mensagens` | 🟢 |
