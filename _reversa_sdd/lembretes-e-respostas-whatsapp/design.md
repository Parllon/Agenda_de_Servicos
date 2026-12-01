# Lembretes e respostas pelo WhatsApp — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Formatos das chamadas: `contracts.md`.

## Interface

### Funções

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `enviarWhatsapp` | `(telefone, mensagem, opts?)` | `{ok:true,data}`, `{ok:false,error}`, `{ok:false,desativado:true}` ou `{ok:false,adiado:true}` | 🟢 `opts`: `imediato`, `respeitarHorario`, `instancia`, `semPrefixo`. Nunca rejeita |
| `enviarWhatsappLote` | `(itens, opts?)` | um resultado por item, com `telefone` | 🟢 `itens = [{telefone, mensagem}]`, em série |
| `dentroDoHorario` | `(d = agora)` | booleano | 🟢 hora **local** do processo, de 8h até 21h (exclusive) |
| `montarMensagem` | `(tipo, dados)` | texto | 🟢 lança erro em tipo desconhecido |
| `listarPendentes` | `(db, telefone)` | linhas de `agendamentos` | 🟢 |
| `montarAvisoAmbiguo` | `(itens, tz)` | texto | 🟢 |
| `alvosCentral` | `(dir?)` | `[{slug, host, porta, token}]` | 🟢 |
| `tratarWebhook` | `(corpo, alvos, enviar?)` | promessa | 🟢 `enviar` é injetável, para teste |

### Rotas de cada salão

| Método | Caminho | Quem chama | Resposta |
|---|---|---|---|
| POST | `/webhook-whatsapp` | distribuidor (ou o WAHA, no modo próprio) | 200 imediato, ou 403 |
| POST | `/webhook-whatsapp/pendentes` | distribuidor | 200, 400, 403, 500 ou 502 |
| POST | `/webhook-whatsapp/ambiguo` | distribuidor | 200, 400, 403, 500 ou 502 |

### Distribuidor

| Método | Caminho | Resposta |
|---|---|---|
| POST | `/webhook-whatsapp` | 200 `{"ok":true}` imediato |
| GET | qualquer caminho | 200 `webhook-dispatcher ok` |
| outros | — | 404 |

🟢 O caminho precisa ser exatamente `/webhook-whatsapp`; um acréscimo, como parâmetros na URL, dá 404.

## Fluxo Principal

### 1. Envio de uma mensagem 🟢

```mermaid
flowchart TD
    A["enviarWhatsapp"] --> B{"modo desativado?"}
    B -->|"sim"| X1["{ok:false, desativado}"]
    B -->|"não"| C{"respeitarHorario e fora do horário?"}
    C -->|"sim"| X2["{ok:false, adiado}"]
    C -->|"não"| D["aplica o prefixo, se ligado e sem semPrefixo"]
    D --> E["entra na fila do processo"]
    E --> F["pausa aleatória, salvo imediato fora do modo central"]
    F --> G["presença 'digitando' (só Evolution)"]
    G --> H["POST ao provedor (15 s)"]
    H -->|"ok"| R1["{ok:true, data}"]
    H -->|"erro"| R2["log + {ok:false, error}"]
```

**Escolha do provedor 🟢:** modo central com `WAHA_URL` → WAHA; senão `evolution` → Evolution (URL, instância, `apikey`); senão Z-API (`Client-Token`).

### 2. Lembrete próximo 🟢

1. Agenda `*/30 * * * *`, no fuso do salão. Roda também ao subir, se `dentroDoHorario()`.
2. Calcula `janelaInicio = agora + (ANTECEDENCIA_MIN − 15)` e `janelaFim = agora + (ANTECEDENCIA_MIN + 15)`.
3. Seleciona `status='confirmado' AND lembrete_enviado=0 AND inicio >= janelaInicio AND inicio <= janelaFim`. A comparação é **de texto** com datas ISO em UTC (NO-11).
4. Sem linhas, termina. Com linhas, monta `lembrete1h` com primeiro nome, serviço e hora.
5. `enviarWhatsappLote(itens)`.
6. Para cada resultado `ok`, grava `lembrete_enviado = 1`.

🟢 A janela tem 30 minutos, a largura do intervalo do cron. Com horários em `:00` e `:30`, cada agendamento cai numa única execução.

### 3. Lembrete da véspera 🟢

1. Agenda `0 <LEMBRETE_VESPERA_HORA> * * *`, no fuso do salão.
2. `hoje` = data de hoje no fuso; amanhã começa em `hoje 00:00 + 24 h` e termina 24 h depois, usando `TIMEZONE_OFFSET`.
3. Seleciona `confirmado`, `lembrete_vespera_enviado=0`, `inicio >= amanhaInicio AND inicio < amanhaFim`.
4. Monta `vespera`, envia em lote e grava `lembrete_vespera_enviado = 1` para os que deram certo.

### 4. Tratamento de uma mensagem recebida (no salão) 🟢

```mermaid
flowchart TD
    A["POST /webhook-whatsapp"] --> S{"senha confere?"}
    S -->|"não"| E403["403"]
    S -->|"sim"| R["200 imediato"]
    R --> V{"event = message e não fromMe?"}
    V -->|"não"| FIM1["ignora"]
    V -->|"sim"| T["resolve o telefone (@c.us ou @lid)"]
    T -->|"não resolveu"| FIM2["ignora"]
    T --> D{"mensagem do dono?"}
    D -->|"sim"| BV["envia as boas-vindas"]
    D -->|"não"| X{"texto é 1, 2 ou 3?"}
    X -->|"não"| FIM3["ignora"]
    X -->|"sim"| P["lista os pendentes do telefone"]
    P --> Z{"há algum?"}
    Z -->|"não, central"| FIM4["silêncio"]
    Z -->|"não, próprio"| NE["Não encontrei um agendamento ativo"]
    Z -->|"sim"| M{"2 ou 3 com mais de um?"}
    M -->|"sim"| L["envia a lista; não cancela"]
    M -->|"não"| AC{"qual opção?"}
    AC -->|"1"| C1["grava confirmado + mensagem"]
    AC -->|"2 ou 3"| LB["libera a agenda"]
    LB -->|"ok"| OK["grava cancelado, avisa gestão, responde"]
    LB -->|"falha"| FA["pede para falar com o salão"]
```

**Liberar a agenda (`liberarAgenda`) 🟢:**

1. Se há `google_event_id`, apaga o evento na agenda do profissional. Sem ele, só atualiza o banco e registra aviso.
2. Se há agenda central e `google_event_id_central`, apaga a cópia; qualquer erro é ignorado (404 e 410 sem log).
3. Grava `status = 'cancelado'`.
4. Se o passo 1 falhar com 404 ou 410, grava `cancelado` **sem** apagar a cópia (WA-08). Qualquer outro erro devolve falha e **não grava**.

**Respostas 🟢:** `1` → `confirmado`; `2` → `reagendar` com `LANDING_URL`; `3` → `cancelado`; falha → "Tive um problema ao liberar seu horário. Por favor, fale com o salão. 🙏" (`2`) ou "…ao cancelar…" (`3`).

**Mensagem do dono 🟢:** contém `CADASTRO_PROTOCOLO` (sem diferenciar maiúsculas), ou o remetente é `whatsapp_aviso`, `whatsapp_contato` ou `telefone` (comparando com e sem o 9) e o texto tem a palavra "ativar" ou "agenda". Envia `boas_vindas_iphone` se o e-mail do dono for `icloud`, `me` ou `mac`; senão `boas_vindas_google`.

### 5. Distribuidor 🟢

```mermaid
flowchart TD
    A["POST do WAHA"] --> B["200 imediato"]
    B --> C["lê clientes/*/.env e filtra modo central"]
    C --> D{"nenhum?"}
    D -->|"sim"| FIM["registra e termina"]
    D -->|"não"| E{"é message, não fromMe, texto 2 ou 3?"}
    E -->|"não"| REP["repassa a todos"]
    E -->|"sim"| Q["consulta /pendentes em todos, em paralelo"]
    Q --> N{"total de horários"}
    N -->|"0 ou 1"| REP
    N -->|"2 ou mais"| AMB["pede /ambiguo ao primeiro salão com horário; tenta o próximo se falhar"]
```

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Remetente `@lid` que o WAHA não resolve | `/pendentes` e `/ambiguo` respondem 502; o webhook ignora | 🟢 |
| `from` de grupo | ignorado | 🟢 |
| Sem `WEBHOOK_TOKEN` | 403 em tudo; aviso no boot, exceto no modo `desativado` | 🟢 |
| Salão não responde à consulta do distribuidor | fica fora da contagem | 🟢 |
| Nenhum salão envia a lista | nada é cancelado e o cliente não recebe nada | 🟢 |
| Lembrete com envio falho | marca fica 0; sem nova tentativa | 🟢 |
| Container cai no meio de um lote | os já enviados ficam sem marca | 🟢 (NO-05) |
| Profissional do agendamento não existe mais | responde "Tive um problema ao processar…" | 🟢 |
| Tipo de mensagem desconhecido | `montarMensagem` lança erro | 🟢 |

## Configuração 🟢

| Variável | Padrão | Efeito |
|---|---|---|
| `WHATSAPP_MODE` | `proprio` | `proprio`, `central` ou `desativado` |
| `WHATSAPP_PROVIDER` | `zapi` | usado quando não há WAHA |
| `WAHA_URL`, `WAHA_API_KEY`, `WAHA_SESSION` | vazio, vazio, `agendamento` | envio central. A consulta de `@lid` usa `http://waha:3000` se `WAHA_URL` estiver vazio |
| `WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN` | — | Evolution ou Z-API |
| `WHATSAPP_INSTANCE`, `_CENTRAL` | — | instância |
| `WHATSAPP_PREFIXO_NOME`, `_LABEL` | desligado | prefixo |
| `WEBHOOK_TOKEN` | vazio | senha |
| `CADASTRO_PROTOCOLO` | vazio | reconhece o "oi" do dono |
| `ENVIO_DELAY_MIN_MS`/`MAX` | 3000 / 12000 | pausa |
| `ENVIO_DIGITANDO_MIN_MS`/`MAX` | 1500 / 4000 | "digitando" (Evolution) |
| `ENVIO_LOTE_MIN_MS`/`MAX` | 30000 / 120000 | entre itens |
| `ENVIO_HORA_INICIO`/`FIM` | 8 / 21 | janela de `dentroDoHorario` |
| `ANTECEDENCIA_MIN` | 60 | lembrete próximo |
| `LEMBRETE_VESPERA_HORA` | 21 | véspera |
| `TIMEZONE`, `TIMEZONE_OFFSET` | `America/Sao_Paulo`, `-03:00` | fuso |
| `LANDING_URL` | `http://localhost:8090` | link de reagendamento e do rodapé |
| `DISPATCH_PORT`, `CLIENTES_DIR`, `ALVO_PORTA` | 3000, `/clientes`, 3000 | distribuidor |
| `DISPATCH_TIMEOUT_MS`, `DISPATCH_AVISO_TIMEOUT_MS` | 8000, 60000 | prazos |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| WAHA | envio, webhook e resolução de `@lid` | 🟢 |
| SQLite | agendamentos e marcas | 🟢 |
| Google Calendar | apagar eventos no cancelamento | 🟢 |
| `avisos-a-gestao` | aviso após `2` e `3` | 🟢 |
| `agendamento-online` | o agendamento e a confirmação | 🟢 |
| `agenda-por-assinatura` | link das boas-vindas | 🟢 |
| `clientes/*/.env` (montado no distribuidor) | alvos e senhas | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| WAHA com número central e distribuidor | 0005 | 🟢 |
| Ritmo e texto de gente | 0006 | 🟢 |
| Webhook fechado por padrão; na dúvida, não cancela | 0013 | 🟢 |
| O distribuidor não depende de nenhum módulo do projeto: contrato só por HTTP | — | 🟢 |
| `tratarWebhook` recebe a função de envio, o que permite testar com salões falsos | — | 🟢 |
| 404 e 410 do Google tratados como sucesso | — | 🟢 |
| Cron em processo separado, com o mesmo banco do salão | 0001 | 🟢 |

## Estado Interno

| Onde | O quê | Conf. |
|---|---|---|
| Memória do processo | fila de envio (`cadeiaEnvio`), textos carregados ao subir (`VARIACOES`) | 🟢 |
| Banco | `status`, `lembrete_enviado`, `lembrete_vespera_enviado` (`../state-machines.md` §1 e §2) | 🟢 |
| Distribuidor | nenhum; lê os `.env` a cada mensagem | 🟢 |

🟢 **Cada processo** (`app` e `cron`) **tem a sua fila**, e mudar textos ou nome do salão exige reiniciar os dois.

## Observabilidade

- 🟢 Logs: `[WhatsApp]`, `[webhook]` (cada mensagem recebida registra telefone e texto: WA-03), `[cron:relativo]` e `[cron:vespera]` (quantidade **selecionada**, não enviada), `[dispatcher]`, `[boot]`.
- 🟢 O log do distribuidor mostra o status HTTP de cada repasse e `sem resposta à consulta` para salões mudos.
- 🟢 Não há contagem de envios, falhas nem fila.

## Riscos e Lacunas

- 🔴 Quando o WhatsApp entrega o telefone sem o 9 (WA-01).
- 🔴 Se o WAHA reenvia eventos perdidos.
- 🟡 O limite geral de 100 requisições por minuto do salão vale também para as rotas do webhook; num pico, o distribuidor poderia receber 429.
- 🟡 A substituição de marcadores usa `replaceAll` com texto como reposição: padrões como `$&` no nome ou no serviço seriam interpretados (N-01).
