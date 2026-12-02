# C4 nível 1 — Contexto

> Gerado pelo Reversa Arquiteto. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Os diagramas usam `flowchart` do Mermaid, com a notação do C4 nos rótulos.

```mermaid
flowchart TB
    final["👤 Cliente final<br/>marca, cancela e remarca"]
    dono["👤 Dono do salão<br/>acompanha a agenda e recebe avisos"]
    prof["👤 Profissional<br/>atende"]
    admin["👤 Administração do SlotMe<br/>opera salões e servidor"]

    slotme["🟦 SlotMe<br/>agendamento online para vários salões"]

    site["⬜ Site SlotMe<br/>outro repositório<br/>apresenta e coleta o cadastro"]
    gcal["⬜ Google Calendar"]
    wa["⬜ WhatsApp"]
    tg["⬜ Telegram"]
    cf["⬜ Cloudflare<br/>DNS e túnel"]
    cdn["⬜ CDNs<br/>Tailwind e Google Fonts"]

    final -->|"HTTPS: página do salão"| slotme
    final <-->|"mensagens e respostas 1, 2, 3"| wa
    final -->|"carrega estilos e fontes"| cdn
    admin -->|"HTTP pela rede local"| slotme
    dono -->|"preenche o cadastro"| site
    dono -->|"assina a agenda (.ics)"| slotme
    dono <--> wa
    dono -->|"vê e edita eventos"| gcal
    prof -->|"vê e edita eventos"| gcal

    site -->|"POST /api/pedidos<br/>POST /api/evento"| slotme
    slotme -->|"disponibilidade, eventos, agendas"| gcal
    slotme <-->|"envio e recebimento"| wa
    slotme -->|"avisos"| tg
    tg --> dono
    tg --> prof
    slotme -->|"cria registros DNS"| cf
    cf -->|"leva o tráfego público"| slotme
```

## Pessoas

| Pessoa | Como usa | Conf. |
|---|---|---|
| Cliente final | página do salão e WhatsApp; sem conta | 🟢 |
| Dono | cadastro no site, convite da agenda, WhatsApp, Telegram e link `.ics` | 🟢 |
| Profissional | agenda Google, link `.ics` próprio e Telegram | 🟢 |
| Administração | painel na rede local e terminal do servidor | 🟢 painel / 🟡 terminal, registrado no `CLAUDE.md` |

## Sistemas externos

| Sistema | O SlotMe depende dele para | Se falhar | Conf. |
|---|---|---|---|
| Google Calendar | mostrar horários e marcar | não há horários nem marcação; o `.ics` responde 503 | 🟢 |
| WhatsApp (via WAHA) | confirmar, lembrar, cancelar | a marcação continua; as mensagens se perdem | 🟢 |
| Telegram | avisar | só o aviso se perde | 🟢 |
| Cloudflare | acesso público | páginas, cadastro e links ficam fora do ar | 🟢 |
| CDNs | aparência e ocultar os passos | a página fica quebrada (IN-07) | 🟢 código / 🟡 efeito |
| Site SlotMe | entrada de salões novos | só o cadastro automático para | 🟢 |

🟢 Não há integração com meio de pagamento. A intenção de ter uma é futura (D-04 em `domain.md`).

🟡 O WhatsApp é alcançado por uma biblioteca não oficial (WEBJS), operada pelo próprio SlotMe; a WAHA aparece como container no nível 2.
