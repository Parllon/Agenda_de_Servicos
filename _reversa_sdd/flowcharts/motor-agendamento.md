# Fluxogramas — `motor-agendamento`

> 🟢 Extraídos de `app/server.js`, `app/utils.js` e `app/seed.js`.

## Geração de horários livres

```mermaid
flowchart TD
    A[Recebe data, duração, ocupados e agora] --> B[Cursor no início do expediente]
    B --> C{Cursor antes do fim do expediente?}
    C -- não --> Z[Devolve a lista]
    C -- sim --> D{Término cabe no expediente?}
    D -- não --> H[Avança o passo da grade]
    D -- sim --> E{Cruza bloco ocupado?}
    E -- sim --> H
    E -- não --> F{Começa depois de agora mais antecedência, ou exatamente nela?}
    F -- não --> H
    F -- sim --> G[Adiciona o horário]
    G --> H
    H --> C
```

## Criação do agendamento

```mermaid
flowchart TD
    A[POST /agendamento] --> B{Dentro do limite por IP?}
    B -- não --> E429[429]
    B -- sim --> C{Campos, nome, telefone, janela e antecedência válidos?}
    C -- não --> E400[400]
    C -- sim --> D{Profissional existe?}
    D -- não --> E404[404]
    D -- sim --> F{Intervalo livre no freebusy?}
    F -- não --> E409[409]
    F -- sim --> G[Cria evento na agenda da profissional]
    G --> H{Há agenda central diferente?}
    H -- sim --> I[Cria a cópia; falha só gera log]
    H -- não --> J[Grava no SQLite como confirmado]
    I --> J
    J --> K[Dispara WhatsApp e avisos sem esperar]
    K --> L[Registra agendamento_criado se houver sessaoId]
    L --> M[201 com eventId]
    G -. erro .-> E500[500]
    J -. erro: o evento fica no Google .-> E500
```

## Carga da ficha

```mermaid
flowchart TD
    A[node seed.js] --> B{Caminho, arquivo, JSON e profissionais válidos?}
    B -- não --> X[Encerra com erro]
    B -- sim --> C[Apaga profissionais e servicos]
    C --> D[Insere cada profissional]
    D --> E[Insere os serviços dele]
    E --> F{Há mais profissionais?}
    F -- sim --> D
    F -- não --> G[Mostra o total]
    D -. falha sem transação .-> P[Ficha fica incompleta no banco]
    E -. falha sem transação .-> P
```
