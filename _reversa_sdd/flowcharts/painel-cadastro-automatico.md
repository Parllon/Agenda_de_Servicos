# Fluxogramas — `painel-cadastro-automatico`

> 🟢 Extraídos de `painel/server.js` e `painel/lib/`.

## Recebimento do pedido

```mermaid
flowchart TD
    A[POST /api/pedidos] --> B{Pedido válido?}
    B -- não --> C[400]
    B -- sim --> D{Protocolo já existe?}
    D -- sim --> E[Devolve o registro e a chave]
    D -- não --> F{E-mail ou WhatsApp já usados?}
    F -- sim --> G[409]
    F -- não --> H[Escolhe slug, guarda fotos]
    H --> I{Abaixo do teto de 24h?}
    I -- sim --> J[recebido e fila]
    I -- não --> K[aguardando]
    J --> L[202]
    K --> L
```

## Provisionamento

```mermaid
flowchart TD
    S[Fila em série] --> A[config]
    A -- falha --> X[erro]
    A --> B[google]
    B --> C[almoco]
    C --> D[fotos]
    D --> E[docker]
    E -- falha --> X
    E --> F[dns]
    F -- falha --> X
    F --> G[pronto, mesmo com falha em google, almoco ou fotos]
    G --> H[Reinicia o cloudflared]
```

## Situação do pedido

```mermaid
stateDiagram-v2
    [*] --> recebido : dentro do teto
    [*] --> aguardando : acima do teto
    aguardando --> recebido : reprocessar
    recebido --> provisionando
    provisionando --> pronto
    provisionando --> erro
    erro --> recebido : reprocessar
    pronto --> [*]
```

## Sincronização do almoço

```mermaid
flowchart TD
    A[Ficha antes e depois] --> B{Há almoço a tratar?}
    B -- não --> Z[Não toca no Google]
    B -- sim --> C[Apaga eventos que saíram da ficha]
    C --> D[Para cada profissional com almoço]
    D --> E{Tem agenda?}
    E -- não --> F[Aviso]
    E -- sim --> G{Já tem evento na mesma agenda?}
    G -- não --> H[Cria; se trocou de agenda, apaga o antigo]
    G -- sim --> I{Mudou horário ou folgas?}
    I -- não --> J[Mantém]
    I -- sim --> K[Altera; se sumiu, recria]
```
