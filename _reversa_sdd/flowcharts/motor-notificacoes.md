# Fluxogramas — `motor-notificacoes`

> 🟢 Extraídos de `app/mensagens.js`, `app/cron-lembretes.js`, `app/telegram.js` e `app/server.js`.

## Montagem de uma mensagem

```mermaid
flowchart TD
    A[Carga do processo] --> B{O salão definiu o tipo no dados.json?}
    B -- sim --> C[Usa os textos do salão]
    B -- não --> D[Usa o padrão]
    C --> E[montarMensagem]
    D --> E
    E --> F[Sorteia uma variação]
    F --> G[Troca os marcadores recebidos]
    G --> H{confirmacao ou vespera, modo central e com contato?}
    H -- sim --> I[Acrescenta o rodapé]
    H -- não --> J[Devolve o texto]
    I --> J
```

## Cron de lembretes

```mermaid
flowchart TD
    S[Container cron sobe] --> T{dentroDoHorario?}
    T -- sim --> A
    P[A cada 30 minutos] --> A[Seleciona confirmados sem marca na janela]
    V[Uma vez por dia] --> B[Seleciona confirmados de amanhã sem marca]
    A --> L[Monta todos os textos]
    B --> L
    L --> M[Envia um por vez, com intervalo]
    M --> N{Ainda há itens?}
    N -- sim --> M
    N -- não --> O[Marca somente os que deram certo]
```

## Avisos à gestão

```mermaid
flowchart TD
    A[Novo, remarcar ou cancelado] --> B[montarAviso]
    B --> C[notificar]
    C --> D{Token e chat configurados?}
    D -- sim --> E[Telegram: profissional e salão]
    D -- não --> F[Não envia]
    B --> G{whatsapp_aviso configurado?}
    G -- sim --> H[htmlParaWhatsapp e envio ao salão]
    G -- não --> F
    E --> I[Falha só vai para o log]
    H --> I
```
