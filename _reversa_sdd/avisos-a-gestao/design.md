# Avisos à gestão — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Esta unit não expõe rotas.

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `montarAviso` | `(tipo, {cliente, servico, profissional, data, hora, telefone?})` | texto em HTML | 🟢 `tipo`: `novo`, `cancelado`, `remarcar`; outro vira `<b>Agendamento</b>` |
| `enviarTelegram` | `(chatId, texto)` | promessa | 🟢 sem token ou sem chat, não faz nada; **lança** erro em resposta HTTP que não seja 2xx |
| `notificar` | `({chatProfissional, chatSalao, texto})` | nada | 🟢 dispara cada destino sem esperar; erro só no log |
| `htmlParaWhatsapp` | `(html)` | texto | 🟢 `<b>` e `</b>` viram `*`; as demais tags são removidas |
| `avisarGestao` | `({chatProfissional, chatSalao, tipo, dados})` | nada | 🟢 em `app/server.js`; une os dois canais |

## Fluxo Principal

### 1. Aviso de um evento 🟢

```mermaid
flowchart TD
    E["marcação concluída, ou 2 / 3 com horário liberado"] --> M["montarAviso(tipo, dados) em HTML"]
    M --> T["notificar: destinos únicos do profissional e do salão"]
    T --> T1["um fetch por destino, sem esperar; erro vai ao log"]
    M --> Q{"há número de aviso do salão?"}
    Q -->|"sim"| H["htmlParaWhatsapp"]
    H --> W["enviarWhatsapp: sem prefixo, imediato, instância de avisos"]
    Q -->|"não"| FIM["fim"]
```

### 2. Texto 🟢

```text
<cabeçalho do tipo>

👤 <cliente>
✂️ <serviço>
🧑‍🔧 <profissional>
📅 <data> às <hora>
📞 <telefone>        (só se informado, ou seja, só em "novo")
```

| Tipo | Cabeçalho |
|---|---|
| `novo` | `🗓️ <b>Novo agendamento</b>` |
| `cancelado` | `❌ <b>Agendamento cancelado</b>` |
| `remarcar` | `🔄 <b>Horário liberado</b> (cliente vai remarcar)` |

### 3. Onde é chamado 🟢

| Origem | Tipo | Dados enviados |
|---|---|---|
| `POST /agendamento`, depois de gravar | `novo` | cliente, serviço, profissional, data, hora **e telefone** |
| Webhook, resposta `2`, horário liberado | `remarcar` | sem telefone |
| Webhook, resposta `3`, horário liberado | `cancelado` | sem telefone |

🟢 Data e hora são formatadas no fuso do salão; o cliente vai com o nome completo, e não só o primeiro.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Sem `TELEGRAM_BOT_TOKEN` | o Telegram não faz nada, em silêncio | 🟢 |
| Chat vazio | esse destino é ignorado | 🟢 |
| Telegram responde erro | `[telegram] falha ao enviar para <chat> - Telegram <status>: <corpo>` | 🟢 |
| Sem número de aviso | o canal de WhatsApp não é usado | 🟢 |
| WhatsApp falha | a função de envio registra `[WhatsApp] falha no envio` e devolve `{ok:false}`; o `catch` do aviso não é acionado | 🟢 |
| `WHATSAPP_MODE=desativado` | o envio não ocorre; devolve `{ok:false, desativado:true}` sem erro | 🟢 |
| Tipo desconhecido | cabeçalho genérico `Agendamento` | 🟢 |

## Configuração 🟢

| Origem | Chave | Efeito |
|---|---|---|
| `.env` | `TELEGRAM_BOT_TOKEN` | liga o Telegram; lido ao subir |
| `.env` | `TELEGRAM_CHAT_SALAO` | chat do salão, se a ficha não tiver |
| `.env` | `WHATSAPP_AVISO_SALAO` | número do aviso, se a ficha não tiver |
| `.env` | `WHATSAPP_INSTANCE_AVISOS` | instância usada para o aviso; vazio usa a de envio |
| Ficha | `negocio.telegram_chat_id` | chat do salão (tem prioridade sobre o `.env`) |
| Ficha | `negocio.whatsapp_aviso` | número de WhatsApp da dona (tem prioridade) |
| Ficha | `profissionais[].telegram_chat_id` | chat do profissional |

🟢 A ficha é lida ao subir o processo: mudar chat ou número exige reiniciar. O chat do profissional vai para o banco pelo seed e é lido a cada aviso.

🟢 Como obter o chat: o `docs/CHECKLIST-NOVO-CLIENTE.md` manda enviar `/start` ao bot e consultar `getUpdates`.

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| API do Telegram | `POST https://api.telegram.org/bot<token>/sendMessage` com `{chat_id, text, parse_mode:"HTML"}` | 🟢 |
| `lembretes-e-respostas-whatsapp` | `enviarWhatsapp`, fila e prefixo | 🟢 |
| `agendamento-online` e o webhook | origem dos eventos | 🟢 |
| `personalizacao-por-cliente` | chats e número na ficha | 🟢 |

🟢 `fetch` é o do próprio Node; não há biblioteca.

## Decisões de Design Identificadas

| Decisão | Evidência | Conf. |
|---------|-----------|-------|
| Um único texto montado em HTML e reaproveitado no WhatsApp | `htmlParaWhatsapp` | 🟢 |
| Falha de aviso nunca afeta a operação | comentário de `telegram.js` | 🟢 |
| O salão recebe tudo, o profissional só o que é dele | `notificar` | 🟢 |
| Telegram e WhatsApp em paralelo, independentes | `avisarGestao` | 🟢 |
| O aviso à dona nasceu como canal de **só envio**: ela não responde `1`, `2` ou `3` por ele | `docs/CHECKLIST-NOVO-CLIENTE.md`, §4D (textos antigos falam em instância dedicada da Evolution) | 🟢 / 🟡 hoje |

## Estado Interno

🟢 Nenhum. Não há registro de avisos enviados, falhos ou lidos. O que existe é só o log do processo.

## Observabilidade

- 🟢 `[telegram] falha ao enviar para …`, `[aviso-wa] falha:` (inalcançável, ver acima) e `[WhatsApp] falha no envio`.
- 🟢 Não há contagem de avisos nem registro de sucesso.

## Riscos e Lacunas

- 🟡 O número de aviso da dona, no modo central, precisa já ter escrito ao número central para receber sem bloqueio (erro 463). Por isso as boas-vindas existem (`RN-37`).
- 🔴 Se a dona recebe de fato os avisos que pensa receber. As boas-vindas dizem "Avisos ativados" sem conferir nada (NO-09).
- 🔴 Se o `WHATSAPP_INSTANCE_AVISOS` ainda é usado: no WAHA central, o envio ignora a instância e usa a sessão `WAHA_SESSION`.
