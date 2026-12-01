# Lembretes e respostas pelo WhatsApp — Contratos

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Dados dos exemplos são fictícios. A versão em formato OpenAPI sairá em `../openapi/motor.yaml`.

## 1. Evento recebido do WAHA

Enviado pelo WAHA ao distribuidor e repassado, igual, a cada salão. 🟢 Só os campos abaixo são lidos.

```json
{
  "event": "message",
  "payload": { "from": "5521999990000@c.us", "body": "3", "fromMe": false }
}
```

| Campo | Tipo | Uso |
|---|---|---|
| `event` | texto | só `message` é processado; comparação sem diferenciar maiúsculas |
| `payload.from` | texto | `…@c.us` (telefone), `…@lid` (identificador opaco) ou outro (ignorado) |
| `payload.body` | texto | com `trim()`, precisa ser `1`, `2` ou `3`; o dono é reconhecido por outras regras |
| `payload.fromMe` | booleano | verdadeiro é ignorado |

🔴 O formato real depende da versão do WAHA, e a imagem é `latest`.

## 2. Autenticação das rotas do salão

| Item | Valor |
|---|---|
| Cabeçalho | `X-Webhook-Token: <senha do salão>` |
| Alternativa | `?token=<senha>`, para o modo com número próprio |
| Falha | 403 sem corpo |
| Sem senha configurada no salão | 403 sempre |
| Comparação | tempo constante, mesmo tamanho |

## 3. `POST /webhook-whatsapp/pendentes`

**Entrada:** `{ "from": "5521999990000@c.us" }`

**200:**

```json
{
  "salao": "Salão Exemplo",
  "contato": "https://wa.me/5521999991111",
  "horarios": [ { "inicio": "2026-12-01T12:00:00.000Z", "servico": "Manicure" } ]
}
```

| Status | Quando |
|---|---|
| 200 | com `horarios` possivelmente vazio |
| 403 | senha |
| 502 | remetente não identificado (`remetente não identificado`). **Não** é lista vazia |
| 500 | `falha ao consultar` |

🟢 `contato` é `https://wa.me/<número>` do salão, ou texto vazio. `horarios` vem em ordem de início.

## 4. `POST /webhook-whatsapp/ambiguo`

**Entrada:**

```json
{
  "from": "5521999990000@c.us",
  "itens": [
    { "salao": "Salão A", "contato": "https://wa.me/5521999991111", "inicio": "2026-12-01T12:00:00.000Z", "servico": "Manicure" }
  ]
}
```

| Status | Quando |
|---|---|
| 200 `{"ok":true}` | a mensagem **foi enviada** (a rota espera o envio) |
| 400 `itens ausentes` | `itens` não é lista ou está vazia |
| 403 | senha |
| 502 | remetente não identificado, ou `a lista não foi enviada` |
| 500 | `falha ao avisar` |

⚠️ 🟢 O texto é montado com o que chegou em `itens`, **sem conferir com o banco**. Quem tem a senha do salão decide o conteúdo (já registrado em `../code-analysis.md`, §2.11).

**Texto enviado 🟢:**

```text
Você tem mais de um horário marcado, então não cancelei nenhum:
• <salão> — dd/mm às hh:mm (<serviço>)
  Falar com o salão: <contato>
Para cancelar ou reagendar, fale com o salão.
```

A linha do contato some quando `contato` é vazio. Data e hora no fuso do salão. Enviado **sem prefixo**.

## 5. `POST /webhook-whatsapp` (do distribuidor ao salão)

- Corpo: o evento do item 1, sem alteração.
- Resposta: 200 imediato (ou 403); o resultado do processamento não volta ao chamador.

## 6. Distribuidor, de fora

| Item | Valor |
|---|---|
| Entrada | `POST /webhook-whatsapp` com o evento do WAHA, até cerca de 1 MB |
| Resposta | 200 `{"ok":true}` imediato; acima do limite, a conexão é derrubada |
| Autenticação | nenhuma |
| Descoberta dos alvos | `clientes/*/.env`: `WHATSAPP_MODE=central`, `CLIENTE` (senão o nome da pasta) e `WEBHOOK_TOKEN` |
| Endereço do salão | `http://<CLIENTE>-app:3000` |
| Salão sem senha | entra na lista, com aviso de que vai recusar |

## 7. Chamadas de saída

### 7.1 WAHA (envio)

`POST {WAHA_URL}/api/sendText`, cabeçalho `X-Api-Key`, corpo:

```json
{ "chatId": "5521999990000@c.us", "text": "<mensagem>", "session": "agendamento" }
```

🟢 Tempo limite de 15 s. Qualquer erro vira `{ok:false}`.

### 7.2 WAHA (identificar `@lid`)

`GET {WAHA_URL ou http://waha:3000}/api/{sessão}/contacts/{lid}`, cabeçalho `X-Api-Key`. O telefone é o texto de `id` antes do `@`.

🟢 Não há tempo limite próprio, nem conferência do status HTTP, nem de que o `id` seja um telefone (WA-01 e menores).

### 7.3 Evolution e Z-API (modo próprio)

| Provedor | Chamada | Autenticação |
|---|---|---|
| Evolution | `POST {WHATSAPP_API_URL}/message/sendText/{instância}`, `{number, text, delay}` | `apikey` |
| Evolution | `POST …/chat/sendPresence/{instância}`, `{number, delay, presence:"composing"}` | `apikey` |
| Z-API | `POST {WHATSAPP_API_URL}`, `{phone, message}` | `Client-Token` |

🔴 Não se sabe se algum salão usa esses caminhos hoje (WA-06).

## 8. Texto das mensagens

**Marcadores preenchidos em cada envio:**

| Tipo | Marcadores | Quem chama |
|---|---|---|
| `confirmacao` | `{nome}` `{servico}` `{profissional}` `{data}` `{hora}` | `POST /agendamento` |
| `vespera`, `lembrete1h` | `{nome}` `{servico}` `{hora}` | cron |
| `reagendar` | `{nome}` `{link}` | webhook |
| `confirmado`, `cancelado` | `{nome}` | webhook |
| `boas_vindas_*` | `{negocio}` `{link_pagina}` `{link_agenda}` `{email}` | webhook |

**Formatos 🟢:** `{data}` em `dd/mm/aaaa` e `{hora}` em `hh:mm`, ambos no fuso do salão; `{nome}` é o primeiro nome.

**Rodapé (só `confirmacao` e `vespera`, modo central, com número):**

```text

*<nome do salão>*
Qualquer dúvida ou se precisar falar com a gente, é só clicar:
<LANDING_URL>/link
```

## 9. Contratos internos afetados

`CT-02` valores de `status`, `CT-04` chaves do `.env`, `CT-07` senha e cabeçalho, `CT-08` JSON de pendentes e ambíguo, `CT-09` nome e porta do container, `CT-13` tipos e marcadores (`../traceability/spec-impact-matrix.md`).
