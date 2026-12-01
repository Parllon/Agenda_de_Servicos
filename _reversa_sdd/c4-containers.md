# C4 nível 2 — Containers

> Gerado pelo Reversa Arquiteto. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete os arquivos do repositório (`origin/main`). O servidor não foi acessado.

```mermaid
flowchart TB
    internet(("Internet"))
    lan(("Rede local"))
    cf["cloudflared<br/>no servidor, fora do repositório"]

    subgraph zima["Servidor ZimaOS · 192.168.1.100"]
        subgraph net["rede Docker agenda-net"]
            subgraph salao["um conjunto por salão"]
                app["📦 slug-app<br/>Node 22 + Express<br/>página e API"]
                cron["📦 slug-cron<br/>Node 22 + node-cron<br/>lembretes"]
            end
            disp["📦 webhook-dispatcher<br/>mesma imagem do motor"]
            waha["📦 waha<br/>WhatsApp WEBJS"]
        end
        painel["📦 painel-slotme :8099<br/>Node 22 + Express<br/>fora da agenda-net"]

        db[("SQLite do salão<br/>agendamentos.db")]
        cfg[/".env, dados.json, fotos"/]
        mdb[("SQLite do painel<br/>metricas.db")]
        ped[/"pedidos em JSON"/]
        ses[/"sessão do WhatsApp"/]
        cred[/"credentials.json"/]
        sock{{"socket do Docker"}}
    end

    gcal["Google Calendar API"]
    tg["Telegram Bot API"]
    cfapi["Cloudflare API"]
    wpp["WhatsApp"]

    internet --> cf
    cf -->|"porta do salão"| app
    cf -->|"cadastro.* para :8099"| painel
    lan -->|"HTTP :8099"| painel
    lan -.->|"HTTP :21465, QR e API"| waha

    app --> db
    cron --> db
    app --> cfg
    cron --> cfg
    app --> cred
    cron --> cred
    app --> gcal
    app --> tg
    app -->|"HTTP :3000 sendText"| waha
    cron -->|"HTTP :3000 sendText"| waha
    waha <--> wpp
    waha -->|"webhook de mensagens"| disp
    disp -->|"HTTP + X-Webhook-Token"| app
    disp -->|"lê os .env, só leitura"| cfg
    waha --> ses

    painel --> ped
    painel --> mdb
    painel -->|"lê, só leitura"| db
    painel -->|"lê e grava"| cfg
    painel --> cred
    painel --> sock
    sock -.->|"cria, aplica, pausa, exclui"| salao
    painel --> gcal
    painel --> cfapi
```

## Containers

| Container | Quantos | Imagem | Porta publicada | Estado que guarda | Conf. |
|---|---|---|---|---|---|
| `<slug>-app` | 1 por salão | `motor-agendamento:v1` | `PORTA_EXTERNA` | banco do salão; limites e cache em memória | 🟢 |
| `<slug>-cron` | 1 por salão | idem | — | fila de envio em memória | 🟢 |
| `webhook-dispatcher` | 1 | idem, com outro comando | — | nenhum | 🟢 |
| `waha` | 1 | `devlikeapro/waha:latest` | 21465 | sessão do WhatsApp | 🟢 |
| `painel-slotme` | 1 | `painel-slotme:v1` | 8099 | métricas, pedidos, fila de cadastro em memória | 🟢 |
| `cloudflared` | 1 | — | — | rotas do túnel | 🔴 se é container ou serviço do sistema |

## Comunicação

| De → para | Protocolo | Autenticação | Conf. |
|---|---|---|---|
| internet → app | HTTPS no Cloudflare, HTTP até o servidor | nenhuma; tokens por rota | 🟢 / 🟡 TLS na borda |
| internet → painel | idem | só as três rotas públicas | 🟢 |
| app e cron → waha | HTTP | `X-Api-Key` | 🟢 |
| waha → dispatcher | HTTP | nenhuma | 🟢 repositório / 🟡 apontamento no servidor |
| dispatcher → app | HTTP por nome do container | `X-Webhook-Token` | 🟢 |
| painel → bancos dos salões | arquivo SQLite, somente leitura | sistema de arquivos | 🟢 |
| painel → salões | Docker, pelo socket | acesso total | 🟢 |
| painel → salões (arquivos) | `.env` e `dados.json` | sistema de arquivos | 🟢 |

🟢 Não há fila de mensagens, cache externo nem banco compartilhado entre salões.

🟢 O painel **não** conversa por rede com os salões nem com a WAHA: age por arquivos e pelo Docker.

## Outros projetos no mesmo servidor

🟢 O `cloudflared_config.yml` também publica o site do SlotMe (8101), outros sites (8102, 8103) e a rota `/crm` (8100). Não fazem parte deste sistema, mas dividem o túnel, o servidor e a lista de portas reservadas.
