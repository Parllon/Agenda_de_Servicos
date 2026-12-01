# Fluxogramas — `infra-deploy`

> 🟢 Extraídos dos arquivos compose, de `cloudflared_config.yml` e dos scripts. O servidor não foi conferido.

## Topologia

```mermaid
flowchart LR
    I[Internet] --> CF[Túnel Cloudflare]
    CF --> A[salão-app]
    CF -- só o cadastro --> P[painel-slotme]
    P -- socket do Docker --> H[Docker do host]
    W[waha] --> D[webhook-dispatcher]
    D --> A
    A --> W
    C[salão-cron] --> W
    A --> G[Google Calendar]
    C --> T[(banco do salão)]
    A --> T
    P -. somente leitura .-> T
```

## Publicação

```mermaid
flowchart TD
    A[Editar no Windows] --> B[commit e push]
    B --> C[git pull no Zima]
    C --> D{O que mudou?}
    D -- código do motor --> E[build da imagem e up -d nos salões e no distribuidor]
    D -- código do painel --> F[build do painel e recriar]
    D -- ficha --> G[atualizar-cliente]
    D -- textos --> H[restart]
    D -- .env --> J[up -d --force-recreate]
```
