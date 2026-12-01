# Métricas de funil — Contratos

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Exemplos fictícios. A versão em formato OpenAPI sairá em `../openapi/painel.yaml`.

## 1. `POST /api/evento` (pública)

Cabeçalhos: `Content-Type: application/json` **ou** `text/plain` com JSON. Token em `X-Metrics-Token` **ou** no campo `_token`.

```json
{
  "slug": "slotme_lp",
  "sessaoId": "a1b2c3d4-e5f6-4789-8abc-def012345678",
  "tipo": "cad_etapa_negocio",
  "utm_source": "instagram",
  "utm_medium": "bio",
  "utm_campaign": "lancamento",
  "_token": "<METRICS_TOKEN>"
}
```

| Campo | Obrigatório | Regra |
|---|---|---|
| `slug` | sim | `[a-z0-9_-]{1,40}`, não `_template`, pasta de salão ou slug extra |
| `sessaoId` | sim | `^[A-Za-z0-9_-]{1,64}$` |
| `tipo` | sim | um dos 15 tipos abaixo |
| `utm_source`, `utm_medium`, `utm_campaign` | não | `^[a-z0-9._-]{1,60}$` em minúsculas; senão, vazio |
| `_token` | sim, se não vier no cabeçalho | igual a `METRICS_TOKEN` |

### Tipos aceitos 🟢

| Grupo | Tipos |
|---|---|
| Landing page (5) | `lp_vista`, `lp_clicou_agendar`, `lp_clicou_whatsapp`, `lp_clicou_cliente`, `lp_enviou_formulario` |
| Cadastro do site (9) | `cad_vista`, `cad_etapa_voce`, `cad_etapa_negocio`, `cad_etapa_servicos`, `cad_etapa_equipe`, `cad_etapa_horarios`, `cad_etapa_visual`, `cad_etapa_revisao`, `cad_enviado` |
| Erro (1) | `cad_erro_envio` |

### Respostas

| Status | Quando | Corpo |
|---|---|---|
| 200 | aceito (mesmo se a gravação falhar) | `{"ok": true}` |
| 400 | corpo ilegível, não é objeto, tipo, `sessaoId` ou slug inválido | vazio |
| 403 | token ausente ou errado, ou `METRICS_TOKEN` não configurado | vazio |
| 413 | texto puro acima de 2 KB | vazio |
| 429 | mais de 300 por minuto por IP | padrão do limitador |

`OPTIONS /api/evento` responde com CORS aberto: métodos `POST` e `OPTIONS`, cabeçalhos `Content-Type` e `X-Metrics-Token`, validade de 86400 s.

⚠️ 🟢 Em produção, o corpo **JSON** é lido antes pelo analisador global de 1 MB, e o limite de 2 KB vale só para texto puro (ME-08).

## 2. `GET /api/metricas?inicio=AAAA-MM-DD&fim=AAAA-MM-DD`

Com login. Sem datas, últimos 30 dias de São Paulo.

```json
{
  "clientes": {
    "salao1": {
      "nome": "Salão Exemplo",
      "lp": { "lp_vista": 0, "lp_clicou_agendar": 0, "lp_clicou_whatsapp": 0, "lp_clicou_cliente": 0, "lp_enviou_formulario": 0 },
      "funil": { "pagina_vista": 120, "profissional_selecionado": 80, "servico_selecionado": 70, "horario_selecionado": 50, "dados_preenchidos": 40, "agendamento_criado": 30 },
      "agendamentosConfirmados": 25,
      "agendamentosCancelados": 5,
      "porDia": { "2026-11-10": 3, "2026-11-11": 2 },
      "ultimoAgendamento": "2026-11-11T22:30:00Z"
    }
  },
  "site": {
    "slotme_lp": {
      "visitas": 200,
      "cliques": { "lp_clicou_agendar": 10, "lp_clicou_whatsapp": 5, "lp_clicou_cliente": 2, "lp_enviou_formulario": 0 },
      "funil": [ { "tipo": "cad_vista", "pessoas": 50 }, { "tipo": "cad_etapa_voce", "pessoas": 45 }, { "tipo": "cad_enviado", "pessoas": 12 } ],
      "erros_envio": 1,
      "por_origem": [ { "origem": "instagram", "visitas": 80, "funil": [ ], "erros_envio": 0 } ]
    }
  }
}
```

- 🟢 `funil` do site traz **os 9 itens** da lista de tipos do cadastro, em ordem; o exemplo mostra só três.
- 🟢 `clientes` tem uma entrada por salão. Erro: 500 `{"erro":"Falha ao carregar métricas"}`.

## 3. `GET /api/metricas/salao/:slug?inicio=&fim=`

Com login. 404 `{"erro":"cliente '<slug>' não existe"}` se o slug é inválido ou inexistente.

```json
{
  "ficha": {
    "nome": "Salão Exemplo",
    "profissionais": 2,
    "whatsapp": "5521999990000",
    "url": "https://salao1.agendamentos.app.br",
    "expedienteInicio": 9,
    "expedienteFim": 19,
    "folgas": [0]
  },
  "metricas": {
    "nome": "Salão Exemplo",
    "lp": { }, "funil": { }, "agendamentosConfirmados": 25, "agendamentosCancelados": 5, "porDia": { }, "ultimoAgendamento": "…",
    "periodo": { "inicio": "2026-11-01", "fim": "2026-11-30" },
    "servicos": [ { "nome": "Manicure", "total": 18 } ],
    "profissionais": [ { "id": 1, "nome": "Ana Exemplo", "total": 20, "cancelados": 2, "minutos": 1500, "ocupacao": 0.42 } ],
    "calor": { "inicio": "2026-11-01", "fim": "2026-11-30", "faixas": [9, 11, 13, 15, 17], "dias": [ { "dia": 1, "valores": [0, 2, 3, 1, 0] } ] }
  }
}
```

- 🟢 `ocupacao` é um número de 0 a 1, ou `null` se não há dia aberto.
- 🟢 `calor` é `null` se o salão não tem banco.
- 🟢 `servicos` traz no máximo 8 itens.
- 🟢 `dias` está em ordem de segunda a domingo, sem os dias de folga. `faixas` traz a hora de início de cada faixa de 2 horas.
- 🟢 `url` é procurada pela porta no arquivo do túnel; vazia se não achar.

## 4. Situação do salão (calculada na tela)

| Entrada | Saída |
|---|---|
| `ativo === false` | `Pausado` |
| `ativo == null` | `Não está no ar` |
| pedido com `trial_ate` no futuro | `Em teste · faltam N dias` |
| pedido com `trial_ate` no passado | `Teste encerrado` |
| nenhum pedido | `Ativo` |

## 5. Liberar pedido (usado pela tela)

`POST /api/pedidos/:protocolo/reprocessar`. Ver `../cadastro-automatico/contracts.md`, §3.

## 6. Contratos internos afetados

`CT-01` esquema de `agendamentos` e `eventos` (o painel lê direto o arquivo), `CT-02` valores de `status`, `CT-14` tipos de funil, `CT-10` e `CT-11` (os pedidos e o protocolo), `CT-15` porta e endereço (`../traceability/spec-impact-matrix.md`).
