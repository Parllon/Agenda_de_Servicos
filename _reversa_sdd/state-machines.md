# Máquinas de estado — SlotMe

> Gerado pelo Reversa Detetive.
> Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.

| # | Entidade | Onde o estado fica |
|---|---|---|
| 1 | Agendamento | coluna `agendamentos.status` |
| 2 | Marcas de lembrete | colunas `lembrete_enviado` e `lembrete_vespera_enviado` |
| 3 | Pedido de cadastro | `painel/pedidos/<protocolo>.json`, campo `status` |
| 4 | Fase do pedido | mesmo arquivo, objeto `fases` |
| 5 | Salão | Docker, lido na hora; não é gravado |
| 6 | Situação nas métricas | calculada na tela |
| 7 | Almoço | `profissionais[].pausa.evento_id` e a agenda Google |

---

## 1. Agendamento

```mermaid
stateDiagram-v2
    [*] --> confirmado: POST /agendamento (evento criado no Google)
    confirmado --> confirmado: resposta "1" (nada muda)
    confirmado --> cancelado: resposta "2" ou "3" (um só pendente e agenda liberada)
    cancelado --> [*]
```

| De | Para | Gatilho | Condição | Efeitos | Conf. |
|---|---|---|---|---|---|
| — | `confirmado` | marcação na página | validações e horário livre | evento no Google (e cópia central), confirmação, aviso `novo` | 🟢 |
| `confirmado` | `confirmado` | `1` | é pendente | mensagem `confirmado` | 🟢 |
| `confirmado` | `cancelado` | `2` | um só pendente; agenda liberada | apaga eventos, aviso `remarcar`, mensagem com o link | 🟢 |
| `confirmado` | `cancelado` | `3` | idem | apaga eventos, aviso `cancelado`, mensagem de cancelamento | 🟢 |
| `confirmado` | `confirmado` | `2` ou `3` | mais de um pendente | envia a lista | 🟢 |
| `confirmado` | `confirmado` | `2` ou `3` | falha ao apagar o evento | pede para falar com o salão | 🟢 |

**Estados derivados**, que não são gravados:

| Nome | Definição | Conf. |
|---|---|---|
| pendente | `confirmado` e `fim` no futuro | 🟢 |
| passado | `confirmado` e `fim` no passado; nunca muda | 🟢 |

**O que falta no modelo:**
- 🟢 Não há `atendido`, `faltou`, `remarcado` nem `confirmado pelo cliente`.
- 🟢 Não há transição a partir do Google: evento apagado ou movido à mão não altera o banco (RN-26).
- 🟢 Não há volta de `cancelado`.

## 2. Marcas de lembrete

Duas marcas independentes, cada uma de 0 para 1.

```mermaid
stateDiagram-v2
    state "Véspera" as V {
        [*] --> v0
        v0 --> v1: envio da véspera deu certo
        v0 --> v0: falha ou disparo perdido
    }
    state "Lembrete próximo" as P {
        [*] --> p0
        p0 --> p1: envio deu certo
        p0 --> p0: falha ou janela perdida
    }
```

- 🟢 Só agendamento `confirmado` é selecionado.
- 🟢 Em 0, depois de passada a oportunidade, o lembrete não sai mais: não há estado de falha nem fila de nova tentativa (NO-01).
- 🟢 A marca é gravada no fim do lote (NO-05).

## 3. Pedido de cadastro

```mermaid
stateDiagram-v2
    [*] --> recebido: pedido válido, dentro do teto diário
    [*] --> aguardando: pedido válido, teto atingido
    aguardando --> recebido: administração libera
    recebido --> provisionando: chega a vez na fila
    provisionando --> pronto: fases críticas ok
    provisionando --> erro: fase crítica falhou
    erro --> recebido: administração reprocessa
    provisionando --> provisionando: painel reinicia e retoma
    pronto --> [*]
```

| Estado | Significado | Saídas | Bloqueia e-mail e WhatsApp? |
|---|---|---|---|
| `recebido` | na fila | `provisionando` | sim |
| `aguardando` | acima do teto | `recebido`, por ação manual. Não há liberação automática no dia seguinte | sim |
| `provisionando` | fases em execução | `pronto`, `erro` | sim |
| `pronto` | criado, mesmo com falha não crítica | nenhuma | sim, mesmo depois de excluído o salão |
| `erro` | fase crítica falhou | `recebido` | não: o dono pode enviar um cadastro novo |

- 🟢 `pronto` é terminal: reprocessar é recusado, mesmo com fase `falhou` (CA-03).
- 🟢 Reprocessar é recusado só em `provisionando` e `pronto`. A rota também aceita um pedido já em `recebido`.
- 🟡 Nesse caso, ele entraria duas vezes na fila. Não foi conferido se a tela oferece o botão nesse estado.
- 🟡 Se gravar o registro falhar no meio da execução, o pedido ficaria em `provisionando`, que a rota recusa; só o reinício do painel o retomaria.
- 🟢 Não há estado para cancelado, descartado, convertido em pagante ou teste encerrado.

## 4. Fase do pedido

```mermaid
stateDiagram-v2
    [*] --> ausente
    ausente --> ok: fase concluída
    ausente --> falhou: erro
    falhou --> ok: nova execução deu certo
    falhou --> falhou: erro de novo
    ok --> ok: pulada nas próximas execuções
```

Ordem: `config`\* → `google` → `almoco` → `fotos` → `docker`\* → `dns`\* (\* crítica).

- 🟢 Falha crítica interrompe a sequência.
- 🟢 Se `google` ou `fotos` dão certo com `docker` já `ok`, a marca do Docker é apagada para o seed rodar de novo. Como `almoco` não mexe no banco, não faz isso.

## 5. Salão

```mermaid
stateDiagram-v2
    [*] --> nunca_aplicado: criar (pasta, .env e ficha)
    nunca_aplicado --> no_ar: aplicar
    no_ar --> no_ar: aplicar de novo
    no_ar --> pausado: pausar (compose stop)
    pausado --> no_ar: reativar (compose start) ou aplicar
    nunca_aplicado --> excluido: excluir
    no_ar --> excluido: excluir
    pausado --> excluido: excluir
    excluido --> [*]
```

| Estado | Como o painel descobre | Conf. |
|---|---|---|
| nunca aplicado | o container `<slug>-app` não existe | 🟢 |
| no ar | o container está rodando | 🟢 |
| pausado | o container existe e está parado | 🟢 |

- 🟢 Só o container `app` é consultado (PC-14).
- 🟢 Pausar preserva pasta, banco, ficha e fotos, para também os lembretes e não mexe no DNS.
- 🟢 Aplicar um salão pausado o religa, porque executa `up -d`.
- 🟢 Excluir apaga a pasta, mas mantém DNS, rota do túnel, agendas e registro do pedido (PC-03, PC-08).
- 🟡 "Nunca aplicado" também é o resultado quando a consulta ao Docker falha, pois qualquer erro devolve o mesmo valor.

## 6. Situação nas métricas

Calculada na tela (`metricas-comum.js:94-103`), nesta ordem:

```mermaid
flowchart TD
    A{container} -->|parado| P[Pausado]
    A -->|não existe| F[Não está no ar]
    A -->|rodando| B{tem pedido com trial_ate?}
    B -->|não| AT[Ativo]
    B -->|sim| C{faltam dias?}
    C -->|sim| T[Em teste]
    C -->|não| E[Teste encerrado]
```

- 🟢 Salão criado pelo site fica em `Teste encerrado` para sempre depois de 30 dias: nada o torna `Ativo`. "Ativo" só aparece em salão sem pedido.
- 🟢 Quem passou a pagar é conferido à mão, fora do sistema (resposta do dono do produto). A intenção é automatizar com uma API de pagamentos (D-04).

## 7. Almoço

```mermaid
stateDiagram-v2
    [*] --> sem_evento: almoço na ficha
    sem_evento --> na_agenda: sincronização cria a série
    sem_evento --> sem_evento: falha (aviso)
    na_agenda --> na_agenda: horário, dias ou agenda mudam
    na_agenda --> na_agenda: série apagada à mão e recriada
    na_agenda --> removido: almoço ou profissional sai da ficha
    removido --> [*]
```

- 🟢 A sincronização roda no cadastro automático e ao salvar a ficha. Não há verificação periódica.
- 🟢 Série apagada pelo dono só volta se, ao salvar a ficha, o horário do almoço ou as folgas mudarem: o sistema só percebe a falta quando tenta alterar a série e o Google diz que ela não existe. Salvar sem mudar nada não recria (corrigido em 2026-12-01, depois de ler o teste `pausas.test.js`).
- 🟢 Se apagar a série falhar, o `evento_id` se perde e o horário continua bloqueado (CA-12).

## Estados que não são persistidos

- 🟢 **Conversa no WhatsApp:** cada resposta é tratada sozinha. O sistema não lembra qual pergunta fez, e por isso não pergunta "qual horário?" (ADR 0013).
- 🟢 **Passos da página:** 1 a 5, só em memória; recarregar zera.
- 🟢 **Fila de envio e fila de cadastro:** só em memória. A de cadastro se reconstrói pelos arquivos de pedido; a de envio se perde (WA-04).
