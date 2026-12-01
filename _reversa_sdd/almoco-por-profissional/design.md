# Almoço por profissional — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Esta unit não expõe rotas próprias: é chamada pela gravação da ficha e pelo cadastro automático.

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `sincronizarCliente` | `(dadosAntes, dadosDepois, folgas, opts?)` | `{criados, alterados, removidos, avisos}`, cada um uma lista de textos | 🟢 **muta** `dadosDepois`: preenche, atualiza ou apaga `pausa.evento_id`. Quem chama grava a ficha |
| `corpoEvento` | `(pausa, folgas, hoje?)` | corpo do evento do Google | 🟢 |
| `diasRrule` | `(folgas)` | `"MO,TU,…"` ou vazio | 🟢 |
| `lerFolgas` | `(folgas)` | lista de números de 0 a 6 | 🟢 sem valor, vale `"0"` |
| `hojeSP` | `(agora?)` | `"AAAA-MM-DD"` | 🟢 UTC−3 fixo |

- 🟢 `folgas` é `{antes, depois}`, o valor de `FOLGAS` do `.env`. Sem `antes`, vale `depois`.
- 🟢 `opts` aceita `calendar` e `hoje`, para testes.

### Ficha

```json
{ "profissionais": [ { "nome": "Ana", "calendar_id": "…@group.calendar.google.com",
                       "pausa": { "inicio": "12:00", "fim": "13:00", "evento_id": "<id no Google>" } } ] }
```

## Fluxo Principal

### 1. O evento 🟢

| Campo | Valor |
|---|---|
| `summary` | `Almoço` |
| `description` | `Bloqueio automático do SlotMe — este horário não aparece para agendamento. Para liberar só um dia, apague a ocorrência daquele dia. Para mudar o horário, fale com o SlotMe.` |
| `start`, `end` | `<hoje>T<início>:00` e `<hoje>T<fim>:00`, com `timeZone: America/Sao_Paulo` |
| `recurrence` | `RRULE:FREQ=WEEKLY;BYDAY=<dias abertos>` |
| `transparency` | `opaque` |
| `reminders` | `{useDefault:false, overrides:[]}` |
| `colorId` | `8` (grafite) |
| `extendedProperties.private` | `{slotme: "pausa"}` |

### 2. Sincronização 🟢

```mermaid
flowchart TD
    A["sincronizarCliente"] --> B{"há almoço agora ou evento_id antes?"}
    B -->|"não"| FIM["devolve vazio, sem tocar no Google"]
    B -->|"sim"| C["monta o mapa: evento_id → onde estava e com qual horário"]
    C --> D["1. apaga os eventos que saíram da ficha"]
    D --> E{"há almoço e nenhum dia aberto?"}
    E -->|"sim"| AV["aviso: nenhum dia aberto; termina"]
    E -->|"não"| F["2. para cada profissional com almoço"]
    F --> G{"tem calendar_id?"}
    G -->|"não"| AV2["aviso; descarta o evento_id"]
    G -->|"sim"| H{"tem evento_id, e é da mesma agenda?"}
    H -->|"sim"| I{"horário e folgas iguais?"}
    I -->|"sim"| PUL["não faz nada"]
    I -->|"não"| J["patch do mesmo evento"]
    J -->|"Google diz que não existe"| K["cria de novo"]
    H -->|"não"| L["apaga da agenda antiga, se houver; cria na atual"]
```

**Detalhes 🟢:**
- Passo 1: apaga todo evento do "antes" cujo `evento_id` não esteja na ficha nova e que tenha `calendar_id`. "Já não existe" (404 ou 410) é sucesso. Outro erro vira aviso `Não consegui apagar um almoço antigo da agenda`.
- Passo 2, "igual": mesmo início, mesmo fim e as folgas não mudaram.
- A criação e a alteração guardam o `evento_id` novo em `pausa.evento_id`.
- Erro em um profissional vira `<nome>: não consegui gravar o almoço na agenda (<erro>).` e segue para o próximo.

### 3. Onde é chamada 🟢

| Origem | Como |
|---|---|
| `PUT /api/clientes/:slug` | só se o salão já existia e o corpo traz `dados`. `antes` = a ficha lida do disco antes de gravar; `depois` = a ficha gravada. Se criou algo ou houve aviso, grava a ficha de novo para guardar os `evento_id` |
| `provisionar.js`, `faseAlmoco` | usa a própria ficha como "antes" (`structuredClone`), de modo que quem já tem `evento_id` fica como está; grava a ficha; lança erro se houver qualquer aviso |

### 4. Do pedido do site à ficha 🟢

`paraConfig` calcula `pausaDe(profissional)`:
- se `horarios.pausa_por_profissional` for verdadeiro, usa a `pausa` do profissional;
- senão, a `horarios.pausa` geral.
Cada profissional com pausa ganha `pausa: {inicio, fim}` e um aviso `<nome>: almoço <início>–<fim> bloqueado na agenda.` no registro do pedido.

### 5. Na tela do painel 🟢

Dois campos de hora por profissional. O `evento_id` fica em memória (`el._pausaEvento`) e volta ao salvar, para atualizar o mesmo evento. "Duplicar" um profissional apaga o `evento_id` da cópia. O aviso de agenda pessoal aparece quando há almoço e o `calendar_id` não termina em `@group.calendar.google.com`.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Ficha nova (`antes` vazio) | só cria | 🟢 |
| `evento_id` sem correspondência no "antes" | cria um novo, sem apagar nada | 🟢 |
| Mudou a agenda e o `calendar_id` antigo é vazio | cria na nova sem apagar | 🟢 |
| Google fora do ar | aviso por profissional | 🟢 |
| Salão sem `FOLGAS` no `.env` | `"0"` | 🟢 |
| Todos os dias em `FOLGAS` | aviso, sem criar | 🟢 |
| Dono apaga a série e **nada mais muda** | continua sem almoço, em silêncio (R-20) | 🟢 |

## Configuração 🟢

| Origem | Chave | Efeito |
|---|---|---|
| `.env` do salão | `FOLGAS` | dias da recorrência |
| `.env` do painel | `GOOGLE_CREDENTIALS_PATH` | conta de serviço |
| Ficha | `profissionais[].pausa` | o almoço |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Google Calendar | `events.insert`, `events.patch`, `events.delete` | 🟢 |
| `painel/lib/agendas.js` | cliente do Google, nova tentativa e fuso | 🟢 |
| `agendamento-online` | o motor lê o bloqueio pelo `freeBusy` | 🟢 |
| `agenda-por-assinatura` | o almoço aparece no calendário do iPhone | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| Almoço como evento recorrente no Google, e não como regra do motor | 0002 (o Google decide a disponibilidade) | 🟢 |
| Sem aviso nem lembrete | — | 🟢 |
| A sincronização compara a ficha de antes com a de depois, e não consulta o Google para saber o que existe | — | 🟢 |
| Falha isolada por profissional | — | 🟢 |
| Evento marcado com uma propriedade privada | — | 🟢; **nenhum código a lê hoje** 🟢 |

## Estado Interno

| Onde | O quê |
|---|---|
| Ficha | `pausa.inicio`, `pausa.fim`, `pausa.evento_id` |
| Google | a série "Almoço" de cada profissional |

🟢 Nenhum estado em memória do painel. O vínculo entre ficha e agenda é só o `evento_id`.

## Observabilidade

- 🟢 O retorno traz `criados`, `alterados`, `removidos` e `avisos`; a tela mostra o resumo ao salvar.
- 🟢 No cadastro automático, os avisos viram o erro da fase `almoco` e ficam no registro do pedido, onde nenhuma tela os mostra (ME-01).
- 🟢 Não há registro no Git nem log próprio da sincronização.

## Riscos e Lacunas

- 🟡 A série começa **hoje**. Se hoje é um dia fechado, a primeira ocorrência depende de como o Google trata um início fora do `BYDAY`.
- 🟡 Ao alterar um evento com `patch`, o início da série passa a ser hoje.
- 🟡 O motor não distingue o almoço de outro bloqueio, e a propriedade `slotme: pausa` serve só para identificá-lo manualmente.
- 🔴 Se o Google mantém a série quando o dono apaga todas as ocorrências, em vez de apagar a série inteira (afeta R-19 e R-20).
