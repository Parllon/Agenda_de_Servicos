# Fluxogramas — `painel-metricas`

> 🟢 Extraídos de `painel/lib/coletor.js`, `painel/lib/metricas.js` e das telas.

## Coletor

```mermaid
flowchart TD
    A[POST /api/evento] --> B{Corpo é objeto?}
    B -- não --> X[400]
    B -- sim --> C{Token confere?}
    C -- não --> Y[403]
    C -- sim --> D{Tipo, sessão e slug válidos?}
    D -- não --> X
    D -- sim --> E[Grava em lp_eventos]
    E --> F[Responde ok, mesmo se falhar]
```

## Montagem das métricas

```mermaid
flowchart TD
    A[Período em dias de São Paulo] --> B[Converte para UTC]
    B --> C[lp_eventos: sessões distintas]
    B --> D[Para cada salão: banco em somente leitura]
    D --> E[Funil]
    D --> F[Agendamentos por status e por dia]
    C --> G[Tela de visão geral]
    E --> G
    F --> G
    H[Pedidos] --> G
    I[Situação no Docker] --> G
```
