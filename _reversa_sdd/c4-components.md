# C4 nível 3 — Componentes

> Gerado pelo Reversa Arquiteto. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> 🟢 As setas entre arquivos vêm dos `require` do código, salvo quando o rótulo indica outra coisa.
> Os identificadores `C01` a `C17` são usados na `traceability/spec-impact-matrix.md`.

## 1. Motor: `<slug>-app`

```mermaid
flowchart LR
    subgraph app["server.js"]
        api["C01 API e boot<br/>rotas, limites, funil"]
        wh["C06 rotas do webhook<br/>senha, remetente, ações"]
        ics_r["rotas /assinar e /agenda"]
    end
    ui["C04 interface<br/>public/ + temas.js"]
    disp_u["C02 disponibilidade<br/>utils.js + google.js"]
    dbm["C03 persistência<br/>db.js + seed.js"]
    pend["pendentes.js<br/>(parte do C06)"]
    env["C05 envio<br/>whatsapp.js"]
    msg["C08 mensagens e avisos<br/>mensagens.js + telegram.js"]
    ics["C09 agenda-ics.js"]

    ui -.->|"HTTP"| api
    api --> disp_u
    api --> dbm
    api --> msg
    api --> env
    api --> ui
    wh --> pend
    wh --> disp_u
    wh --> dbm
    wh --> msg
    wh --> env
    ics_r --> ics
    ics_r --> disp_u
```

## 2. Motor: `<slug>-cron`

```mermaid
flowchart LR
    cron["C08 cron-lembretes.js"] --> dbm["C03 db.js"]
    cron --> msg["C08 mensagens.js"]
    cron --> env["C05 whatsapp.js"]
```

🟢 O cron **não** usa `google.js`: decide os lembretes só pelo banco (RN-26, D-01).

## 3. Distribuidor

```mermaid
flowchart LR
    rec["C07 recepção<br/>responde 200 na hora"] --> alvos["alvos<br/>lê clientes/*/.env"]
    alvos --> dec{"texto é 2 ou 3?"}
    dec -->|"não"| rep["repassa a todos"]
    dec -->|"sim"| cons["consulta /pendentes"]
    cons --> n{"quantos horários?"}
    n -->|"menos de 2"| rep
    n -->|"2 ou mais"| amb["pede /ambiguo a um salão"]
```

🟢 `webhook-dispatcher.js` não importa nenhum outro módulo do projeto: o contrato com o motor é só HTTP.

## 4. Painel

```mermaid
flowchart TB
    acesso["C10 acesso.js<br/>filtro internet x rede local"]
    srv["C10 server.js<br/>login, rotas, retomada"]
    cli["C11 clientes.js, env.js, criar.js<br/>tokens-webhook.js"]
    dock["C12 aplicar, pausar, deletar<br/>ambiente-docker"]
    cfm["C13 cloudflare.js"]
    cad["C14 pedido, pedidos-store, provisionar"]
    ag["C15 agendas.js, pausas.js"]
    links["C09 agenda-links.js"]
    met["C16 metricas.js, coletor.js"]

    acesso --> srv
    srv --> cli
    srv --> dock
    srv --> cfm
    srv --> cad
    srv --> ag
    srv --> met
    srv --> links
    cad --> cli
    cad --> dock
    cad --> cfm
    cad --> ag
    dock --> cli
    cfm --> cli
    ag --> cli
    met --> cli
    links --> cli
    cli --> links
```

🟢 `clientes.js` é o módulo mais usado do painel. `cli` e `links` dependem um do outro como grupo, mas sem ciclo entre arquivos: `criar.js` usa `agenda-links.js`, que usa `clientes.js`.

## Responsabilidades

| ID | Componente | Arquivos | Faz | Conf. |
|---|---|---|---|---|
| C01 | API do motor | `app/server.js` | boot, rotas de consulta, marcação, funil, página e `/link` | 🟢 |
| C02 | Disponibilidade | `app/utils.js`, `google.js` | grade de horários e cliente do Google | 🟢 |
| C03 | Persistência do salão | `app/db.js`, `seed.js` | esquema, migrações e carga da ficha | 🟢 |
| C04 | Interface | `app/public/*`, `temas.js` | fluxo de 5 passos, temas e perfis | 🟢 |
| C05 | Envio | `app/whatsapp.js` | fila, pausas, provedores | 🟢 |
| C06 | Respostas | rotas do webhook em `server.js`, `pendentes.js` | cancelar, listar, boas-vindas | 🟢 |
| C07 | Distribuidor | `app/webhook-dispatcher.js` | repasse e trava de ambiguidade | 🟢 |
| C08 | Notificações | `mensagens.js`, `cron-lembretes.js`, `telegram.js`, `testar-vespera.js` | textos, lembretes, avisos | 🟢 |
| C09 | Agenda por assinatura | `app/agenda-ics.js`, `painel/lib/agenda-links.js`, `gerar-segredos-agenda.js` | token, `.ics`, links | 🟢 |
| C10 | Painel e acesso | `painel/server.js`, `lib/acesso.js`, telas | filtro, login, rotas | 🟢 |
| C11 | Gestão de salões | `lib/clientes.js`, `env.js`, `criar.js`, `tokens-webhook.js` | ficha, `.env`, portas | 🟢 |
| C12 | Orquestração | `lib/aplicar.js`, `pausar.js`, `deletar.js`, `ambiente-docker.js` | comandos do Docker | 🟢 |
| C13 | Publicação | `lib/cloudflare.js`, `cloudflared_config.yml` | DNS, rotas e reinício do túnel | 🟢 |
| C14 | Cadastro automático | `lib/pedido.js`, `pedidos-store.js`, `provisionar.js` | validar, registrar, criar em fases | 🟢 |
| C15 | Agendas e almoço | `lib/agendas.js`, `pausas.js`, `compartilhar-admin.js` | criar e compartilhar agendas, almoço | 🟢 |
| C16 | Métricas | `lib/metricas.js`, `coletor.js`, telas | coletar e calcular | 🟢 |
| C17 | Contrato de configuração | `clientes/_template/`, compose dos salões, `scripts/` | o formato que liga painel e motor | 🟢 |
