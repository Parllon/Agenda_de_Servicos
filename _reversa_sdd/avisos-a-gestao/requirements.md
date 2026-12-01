# Avisos à gestão

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: nada foi executado nem enviado.
> Códigos `RN` e `D`: `../domain.md`. Códigos `NO`: `../code-analysis.md`.

## Visão Geral

🟢 Quando um horário é marcado, remarcado ou cancelado, o salão e o profissional recebem uma notificação. O canal é o Telegram, para o salão e para cada profissional, e o WhatsApp, só para o salão. Os avisos nunca atrasam nem derrubam a operação que os originou.

## Responsabilidades

- 🟢 Montar o texto do aviso a partir dos dados do agendamento.
- 🟢 Escolher os destinos: o profissional e o salão, sem repetir o mesmo chat.
- 🟢 Enviar pelo Telegram e, se configurado, pelo WhatsApp da dona.
- 🟢 Tratar falha de envio sem propagar o erro.

**Fora desta unit:** a mensagem ao cliente final (`lembretes-e-respostas-whatsapp`) e o fornecimento dos números e chats pela ficha (`personalizacao-por-cliente`).

## Regras de Negócio

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Há três tipos de aviso: `novo`, `remarcar` e `cancelado` | RN-15 | 🟢 |
| R-02 | `novo` sai ao final de uma marcação bem-sucedida; `remarcar` e `cancelado` saem depois de cancelar de fato (respostas `2` e `3`) | — | 🟢 |
| R-03 | Não há aviso para a resposta `1`, para os lembretes nem para falhas (como a agenda que recusa apagar o evento) | RN-24 | 🟢 |
| R-04 | O profissional recebe pelo Telegram só os agendamentos dele, se tiver chat cadastrado | — | 🟢 |
| R-05 | O salão recebe pelo Telegram **todos**, se houver chat do salão | — | 🟢 |
| R-06 | Se o chat do profissional e o do salão forem o mesmo, só uma mensagem sai | — | 🟢 |
| R-07 | O WhatsApp da dona é independente do Telegram e recebe o mesmo texto, só o salão (nunca o profissional) | — | 🟢 |
| R-08 | O aviso de `novo` traz o telefone do cliente final; `remarcar` e `cancelado` não | — | 🟢 |
| R-09 | Cada canal só funciona se configurado: sem token ou sem chat, o Telegram não faz nada; sem número, o WhatsApp não faz nada | — | 🟢 |
| R-10 | Falha de envio vai só para o log e nunca afeta a marcação, a resposta ao cliente nem o outro canal | RN-30 | 🟢 |
| R-11 | O aviso por WhatsApp sai **sem prefixo** do salão e pede envio imediato, mas no modo central entra na mesma fila de envio e espera a pausa como as demais | RN-29 | 🟢 |
| R-12 | O texto vem do Telegram em HTML; para o WhatsApp, o negrito vira `*assim*` e qualquer outra tag é removida | — | 🟢 |
| R-13 | ⚠️ **Falha conhecida (NO-08):** nome, serviço e profissional entram no HTML do Telegram **sem escape**. Um `<` pode fazer o Telegram recusar o aviso inteiro, e marcação válida seria interpretada | — | 🟢 código / 🟡 resposta do Telegram |
| R-14 | ⚠️ O cliente final escolhe o nome e, pela falha MA-02, o serviço; esses textos chegam ao salão (NO-02) | — | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Montar o aviso de cada tipo | Must | o cabeçalho muda por tipo; cliente, serviço, profissional, data e hora sempre aparecem | 🟢 |
| RF-02 | Notificar profissional e salão pelo Telegram, sem repetir | Must | R-04 a R-06 | 🟢 |
| RF-03 | Notificar a dona pelo WhatsApp | Should | R-07 | 🟢 |
| RF-04 | Converter o aviso para o formato do WhatsApp | Should | R-12 | 🟢 |
| RF-05 | Não propagar falhas | Must | R-10 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Disponibilidade | envio sem espera pela resposta do chamador | `app/telegram.js`, `notificar`; `app/server.js`, `avisarGestao` | 🟢 |
| Disponibilidade | falha de Telegram ou WhatsApp só registra | `.catch` dos dois envios | 🟢 |
| Segurança | token do bot só no `.env`, lido ao subir | `app/telegram.js` | 🟢 |
| Performance | **sem tempo limite próprio** na chamada ao Telegram | `enviarTelegram` | 🟢 |
| Privacidade | o telefone do cliente final segue para o Telegram e para o WhatsApp da dona | `montarAviso` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: novo agendamento com Telegram configurado
  Dado um chat do salão e um chat do profissional diferentes
  Quando um cliente marca um horário
  Então cada um recebe um aviso "Novo agendamento"
  E o aviso traz o telefone do cliente

Cenário: salão e profissional no mesmo chat
  Dado o mesmo chat nos dois cadastros
  Quando um cliente marca
  Então há uma só mensagem

Cenário: profissional sem chat
  Dado só o chat do salão
  Quando um cliente marca com esse profissional
  Então só o salão recebe

Cenário: cancelamento pelo WhatsApp
  Dado um agendamento futuro e um número de aviso configurado
  Quando o cliente responde "3" e o horário é liberado
  Então o salão recebe "Agendamento cancelado" pelo Telegram e pelo WhatsApp
  E o aviso não traz o telefone

Cenário: agenda recusa apagar
  Quando o cliente responde "3" e o Google recusa
  Então nenhum aviso sai

Cenário: Telegram fora do ar
  Dado que o Telegram responde erro
  Quando um cliente marca
  Então a marcação é concluída
  E o WhatsApp da dona ainda recebe o aviso

Cenário: nada configurado
  Dado sem token, sem chats e sem número de aviso
  Quando um cliente marca
  Então nenhum aviso sai e nada falha
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-05 | Must | é como o salão fica sabendo |
| RF-03, RF-04 | Should | canal adicional, com alternativa |

## Falhas conhecidas que afetam a unit

| ID | Resumo | Gravidade |
|---|---|---|
| NO-02 | texto escolhido por terceiros chega ao salão | Alta |
| NO-08 | HTML do Telegram sem escape | Média |
| NO-09 | as boas-vindas dizem "Avisos ativados" sem ativar nada; o cadastro automático deixa o número de aviso vazio se a opção for desligada | Média |
| WA-05 | a fila de envio é por processo | Média |
| — | `enviarWhatsapp` nunca rejeita; o `catch` do aviso por WhatsApp **nunca dispara**, e a falha só aparece no log do próprio envio 🟢 | Baixa |
| — | a chamada ao Telegram não tem tempo limite 🟢 | Baixa |

## Desejado, ainda não implementado

| ID | Efeito nesta unit |
|---|---|
| D-02 | se remarcação e cancelamento forem separados, o tipo `remarcar` precisa refletir isso |
| D-03 | registrar quem confirmou o `1` pede um aviso novo, que hoje não existe |

## Lacunas

- 🟢 _[Resposta do dono, 2026-12-01]_ **Hoje os salões usam só o aviso por WhatsApp.** O caminho do Telegram existe no código, mas está sem uso; por isso a falta de chats do Telegram no cadastro automático não afeta ninguém agora.
- 🟡 Se há um bot do Telegram único ou um por salão: continua sem resposta, e perde urgência enquanto o Telegram estiver sem uso. O comentário do código diz "um bot por sistema", mas o token fica no `.env` de cada salão.
- 🟡 O cadastro automático não preenche chats do Telegram (ficam vazios); só dá para usá-lo configurando à mão, e o token também é manual.

## Rastreabilidade de Código

| Arquivo | Função | Cobertura |
|---------|--------|-----------|
| `app/telegram.js` | `enviarTelegram`, `notificar`, `montarAviso`, `htmlParaWhatsapp` | 🟢; sem teste |
| `app/server.js` | `avisarGestao`, `CHAT_SALAO`, `WHATSAPP_AVISO_SALAO`; chamadas em `POST /agendamento` e no webhook | 🟢 |
| `app/db.js`, `seed.js` | coluna `profissionais.telegram_chat_id` | 🟢 |
| `app/__tests__/` | o Telegram é simulado em todos os testes; só se confere se `notificar` foi chamado | 🟢 |
