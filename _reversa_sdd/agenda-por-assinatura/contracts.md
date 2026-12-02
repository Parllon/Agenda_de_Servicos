# Agenda por assinatura — Contratos

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Exemplos fictícios. A versão em formato OpenAPI sairá em `../openapi/motor.yaml`.

## 1. Token

```text
token = hex( HMAC-SHA256( chave = AGENDA_ICS_SEGREDO, mensagem = alvo ) )[0..32)
alvo  = "todos"  |  "prof:<id>"
```

- 🟢 32 caracteres hexadecimais em minúsculas.
- 🟢 Motor e painel precisam calcular **igual** (`CT-06`). Não há teste que compare os dois.
- 🟢 O `<id>` é o `id` do profissional no banco do salão (`CT-05`).

## 2. `GET /assinar/:token`

| Item | Valor |
|---|---|
| Sucesso | 200, `text/html`, `Cache-Control: no-store`, `X-Robots-Tag: noindex` |
| Token inválido ou função desligada | 404 `text/plain` `não encontrado` |
| Limite | 30 por minuto por IP |
| Título da página | `Agenda — <nome do salão>` ou `Agenda — <salão> — <profissional>` |
| Botão 1 | `webcal://<host>/agenda/<token>.ics` |
| Botão 2 | `https://calendar.google.com/calendar/r?cid=<webcal codificado>` |

## 3. `GET /agenda/:token.ics` e `GET /agenda/:token`

| Item | Valor |
|---|---|
| Sucesso | 200, `text/calendar; charset=utf-8`, `Cache-Control: private, max-age=300` |
| Token inválido | 404 `não encontrado` |
| Falha ao ler o Google | 503 `agenda indisponível no momento` |
| Limite | 30 por minuto por IP |

**Exemplo de corpo 🟢:**

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//SlotMe//Agenda//PT-BR
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:Salão Exemplo
X-WR-TIMEZONE:America/Sao_Paulo
REFRESH-INTERVAL;VALUE=DURATION:PT15M
X-PUBLISHED-TTL:PT15M
BEGIN:VEVENT
UID:abc123@salao.agendamentos.app.br
DTSTAMP:20261201T120000Z
DTSTART:20261203T130000Z
DTEND:20261203T140000Z
SUMMARY:[Ana Exemplo] Manicure - Maria Exemplo
DESCRIPTION:Cliente: Maria Exemplo\nTelefone: 5521999990000\nServiço: Manicure\nValor: R$ 35.00
END:VEVENT
END:VCALENDAR
```

⚠️ 🟢 A descrição contém **nome e telefone** do cliente final. Quem tem o link os vê.

## 4. Chamada de saída: Google

`calendar.events.list` com `calendarId`, `timeMin`, `timeMax`, `singleEvents:true`, `showDeleted:false`, `orderBy:startTime`, `maxResults:2500` e `pageToken`.

Campos lidos: `id`, `summary`, `description`, `status`, `start.date` ou `start.dateTime`, `end.date` ou `end.dateTime`.

## 5. Painel (rede local)

### `GET /api/clientes/:slug/agenda-links` (com login)

```json
{
  "ativo": true,
  "dono": "https://salao.agendamentos.app.br/assinar/<token>",
  "profissionais": [ { "id": 1, "nome": "Ana Exemplo", "url": "https://salao.agendamentos.app.br/assinar/<token>" } ]
}
```

- 🟢 Sem segredo: `{"ativo": false, "dono": "", "profissionais": []}`.
- 🟢 404 se o salão não existe; 500 com a mensagem em outros erros.

### `GET /api/pedidos/:protocolo/status?chave=<chave>` (pública)

🟢 Com o pedido `pronto` **e** a chave certa, a resposta inclui `"agenda": "<link do dono>"`. Os demais campos estão em `../cadastro-automatico/` (a escrever).

## 6. Mensagem do dono (webhook)

🟢 Reconhecimento e envio estão em `../lembretes-e-respostas-whatsapp/contracts.md`. Esta unit fornece apenas o texto das boas-vindas e o `link_agenda`.

## 7. Contratos internos afetados

`CT-05` ID do profissional, `CT-06` token, `CT-04` chaves `AGENDA_ICS_SEGREDO` e `CADASTRO_PROTOCOLO`, `CT-11` protocolo e "oi" do dono (`../traceability/spec-impact-matrix.md`).
