# Fluxogramas — `painel-clientes`

> 🟢 Extraídos de `painel/server.js` e `painel/lib/`.

## Filtro de acesso

```mermaid
flowchart TD
    A[Pedido chega] --> B{Tem cf-ray ou cf-connecting-ip?}
    B -- não --> C{Host é de rede local ou está na lista extra?}
    B -- sim --> E
    C -- sim --> D[Segue para as rotas]
    C -- não --> E{É uma das três rotas públicas?}
    E -- sim --> D
    E -- não --> F[404]
```

## Salvar uma ficha

```mermaid
flowchart TD
    A[PUT /api/clientes/slug] --> B[Lê a ficha atual]
    B --> C{Ficha e .env válidos?}
    C -- não --> D[400]
    C -- sim --> E[Renumera os profissionais]
    E --> F[Substitui o dados.json]
    F --> G[Atualiza no .env só chaves editáveis e não vazias]
    G --> H[Sincroniza o almoço no Google]
    H --> I{Criou almoço ou houve aviso?}
    I -- sim --> J[Grava a ficha de novo]
    I -- não --> K[Responde ok]
    J --> K
```

## Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> Criado : criar
    Criado --> Ativo : aplicar
    Ativo --> Ativo : aplicar
    Ativo --> Inativo : pausar
    Inativo --> Ativo : reativar ou aplicar
    Criado --> Excluido : excluir
    Ativo --> Excluido : excluir
    Inativo --> Excluido : excluir
    Excluido --> [*]
    note right of Excluido
        DNS e rota do túnel permanecem
    end note
```
