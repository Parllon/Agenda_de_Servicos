# Agendamento online — Contratos

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> API sem versão e sem autenticação, consumida pela própria página. A versão em formato OpenAPI sairá em `../openapi/motor.yaml`.
> 🟢 Todo erro tratado pela rota tem o corpo `{"erro": "<mensagem>"}`. Os dados dos exemplos são fictícios.

## GET /profissionais

```json
[
  { "id": 1, "nome": "Ana Exemplo", "foto_url": "/fotos/prof-1.jpg" },
  { "id": 2, "nome": "Bia Exemplo", "foto_url": null }
]
```

## GET /servicos?profissionalId=1

```json
[ { "id": 7, "nome": "Manicure", "duracao_min": 60, "valor": 35 } ]
```

| Caso | Resposta |
|---|---|
| sem o parâmetro | serviços de todos |
| não numérico ou menor que 1 | 400 `profissionalId inválido` |
| profissional inexistente | 200 `[]` |

🟢 Os `id` dos serviços podem mudar a cada seed. Não servem como referência permanente.

## GET /horarios-disponiveis?profissionalId=1&data=2026-12-01&duracaoMin=60

```json
{
  "data": "2026-12-01",
  "horarios": [
    { "inicio": "2026-12-01T12:00:00.000Z", "fim": "2026-12-01T13:00:00.000Z", "label": "09:00" }
  ]
}
```

| Caso | Resposta |
|---|---|
| fora da janela | 200, `horarios: []`, `motivo: "Data fora do período disponível."` |
| folga | 200, `motivo: "Sem atendimento neste dia."` |
| hoje bloqueado | 200, `motivo: "Agendamentos no dia não são permitidos."` |
| falta parâmetro | 400 `profissionalId e data são obrigatórios` |
| ID inválido | 400 `profissionalId inválido` |
| profissional inexistente | 404 `Profissional não encontrado` |
| falha | 500 `Falha ao consultar disponibilidade` |

## GET /dias-disponiveis?profissionalId=1&inicio=2026-12-01&fim=2026-12-31&duracaoMin=60

```json
{ "disponiveis": ["2026-12-01", "2026-12-02"] }
```

| Caso | Resposta |
|---|---|
| falta parâmetro | 400 `profissionalId, inicio e fim são obrigatórios` |
| profissional inexistente | 404 |
| intervalo fora da janela | 200 `{"disponiveis": []}` |
| falha | 500 `Falha ao consultar disponibilidade` |

## POST /agendamento

```json
{
  "profissionalId": 1,
  "servicoNome": "Manicure",
  "valor": 35,
  "clienteNome": "Maria Exemplo",
  "clienteTelefone": "5521999990000",
  "inicio": "2026-12-01T12:00:00.000Z",
  "fim": "2026-12-01T13:00:00.000Z",
  "sessaoId": "6f1c2b9e-0000-4000-8000-000000000000"
}
```

| Campo | Obrigatório | Validado | Observação |
|---|---|---|---|
| `profissionalId` | sim | existe | |
| `clienteNome` | sim | 2 palavras | sem limite próprio de tamanho |
| `clienteTelefone` | sim | `^55\d{10,11}$` | |
| `inicio` | sim | janela e antecedência | a página envia ISO em UTC; o cron compara como texto (NO-11) |
| `fim` | sim | só presença | ⚠️ MA-02 |
| `servicoNome` | **não** | nada | ⚠️ MA-02, NO-02. Ausente, vira o texto `undefined` no título do evento 🟡 |
| `valor` | não | nada | ⚠️ MA-02 |
| `sessaoId` | não | nada | |

**201:** `{ "ok": true, "eventId": "<id do evento>" }`

| Status | Mensagem |
|---|---|
| 400 | `Campos obrigatórios ausentes` · `Informe nome e ao menos um sobrenome` · `Telefone inválido` · `Data fora do período disponível.` · `Esse horário não respeita a antecedência mínima. Escolha outro.` |
| 404 | `Profissional não encontrado` |
| 409 | `Esse horário acabou de ser ocupado. Escolha outro.` |
| 413 | corpo acima de 10 KB 🟡 formato padrão do Express |
| 429 | `Muitas tentativas. Aguarde alguns minutos e tente novamente.` |
| 500 | `Falha ao criar agendamento` |

🟢 **Sem idempotência:** a rota não tem chave de repetição. Um reenvio depois de um 201 tende a receber 409, porque o horário já está ocupado. 🟡

## POST /evento

```json
{ "sessaoId": "6f1c2b9e-0000-4000-8000-000000000000", "tipo": "horario_selecionado" }
```

- Tipos: `pagina_vista`, `profissional_selecionado`, `servico_selecionado`, `horario_selecionado`, `dados_preenchidos`, `agendamento_criado`.
- 200 `{"ok": true}`, **mesmo se a gravação falhar**.
- 400 `payload inválido` sem `sessaoId` ou com tipo fora da lista.

## Contrato com o Google Calendar

| Operação | Enviado | Lido |
|---|---|---|
| `freebusy.query` | `timeMin`, `timeMax`, `items:[{id}]`; nas listagens, também `timeZone` | `calendars[id].busy[] = {start, end}`. O campo `errors` é ignorado (MA-04) |
| `events.insert` | `summary`, `description`, `start:{dateTime, timeZone}`, `end:{…}` | `id` |

## Contratos internos afetados

`CT-01` esquema do banco, `CT-02` valores de `status`, `CT-03` ficha, `CT-05` ID do profissional e `CT-14` tipos de funil (`../traceability/spec-impact-matrix.md`).
