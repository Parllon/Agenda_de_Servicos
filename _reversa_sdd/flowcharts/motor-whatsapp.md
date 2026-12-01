# Fluxogramas — `motor-whatsapp`

> 🟢 Extraídos de `app/whatsapp.js`, `app/webhook-dispatcher.js`, `app/pendentes.js` e `app/server.js`.

## Envio de mensagem

```mermaid
flowchart TD
    A[enviarWhatsapp] --> B{Modo desativado?}
    B -- sim --> X[ok false, desativado]
    B -- não --> C{Respeitar horário e fora da janela?}
    C -- sim --> Y[ok false, adiado]
    C -- não --> D[Aplica o prefixo, se ligado]
    D --> E[Entra na fila do processo]
    E --> F[Pausa aleatória]
    F --> G{Provider é evolution?}
    G -- sim --> H[Envia digitando para a Evolution; falha é ignorada]
    G -- não --> I{Modo central com WAHA_URL?}
    H --> I
    I -- sim --> J[WAHA sendText]
    I -- não --> K[Evolution ou Z-API]
    J --> L{Deu certo?}
    K --> L
    L -- sim --> M[ok true]
    L -- não --> N[Registra no log e devolve ok false]
```

Em modo próprio, `imediato` pula a pausa aleatória.

## Distribuidor

```mermaid
flowchart TD
    A[Recebe do WAHA e responde 200] --> B[Lê os .env dos salões em modo central]
    B --> C{Mensagem recebida com texto 2 ou 3?}
    C -- não --> R[Repassa a todos os salões]
    C -- sim --> D[Consulta pendentes em todos]
    D --> E[Soma os que responderam]
    E --> F{Dois ou mais?}
    F -- não --> R
    F -- sim --> G[Pede a lista a um salão com horário]
    G --> H{Enviou?}
    H -- sim --> I[Fim, nada cancelado]
    H -- não --> J{Há outro salão com horário?}
    J -- sim --> G
    J -- não --> K[Registra no log, nada cancelado]
```

## Webhook no salão

```mermaid
flowchart TD
    A[POST /webhook-whatsapp] --> B{Token confere?}
    B -- não --> E403[403]
    B -- sim --> C[Responde 200]
    C --> D{Evento message recebido de outra pessoa?}
    D -- não --> Z[Ignora]
    D -- sim --> E{Telefone identificado?}
    E -- não --> Z
    E -- sim --> F{Mensagem do dono?}
    F -- sim --> G[Envia boas-vindas com os links]
    F -- não --> H{Texto é 1, 2 ou 3?}
    H -- não --> Z
    H -- sim --> I{Há horário pendente?}
    I -- não --> J[Central: silêncio. Próprio: avisa que não achou]
    I -- sim --> K{Resposta 2 ou 3 com mais de um?}
    K -- sim --> L[Envia a lista, nada cancelado]
    K -- não --> M{Profissional existe?}
    M -- não --> N[Pede para falar com o salão]
    M -- sim --> O{Resposta é 1?}
    O -- sim --> P[Responde confirmado]
    O -- não --> Q[Apaga no Google]
    Q --> S{Sucesso, 404 ou 410?}
    S -- sim --> T[Marca cancelado, avisa gestão e cliente]
    S -- não --> N
```
