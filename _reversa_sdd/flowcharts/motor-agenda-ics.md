# Fluxogramas — `motor-agenda-ics`

> 🟢 Extraídos de `app/agenda-ics.js` e `app/server.js`.

## Leitura do calendário

```mermaid
flowchart TD
    A[GET /agenda/token.ics] --> B{Há segredo e o token tem 32 hex?}
    B -- não --> N[404]
    B -- sim --> C{É o token de todos?}
    C -- sim --> D[Alvos: todas as profissionais]
    C -- não --> E{Confere com prof:id de alguém do banco?}
    E -- não --> N
    E -- sim --> F[Alvo: essa profissional]
    D --> G[Para cada agenda]
    F --> G
    G --> H{Cache com menos de 5 min?}
    H -- sim --> J[Usa o cache]
    H -- não --> I[events.list, todas as páginas]
    I --> K{Falhou?}
    K -- sim --> L[503 para o pedido inteiro]
    K -- não --> J
    J --> M{Faltam agendas?}
    M -- sim --> G
    M -- não --> O[montarIcs e resposta]
```

## Entrega do link ao dono

```mermaid
flowchart TD
    A[Mensagem recebida no webhook] --> B{Contém o protocolo do cadastro?}
    B -- sim --> D[Boas-vindas]
    B -- não --> C{Número do salão e texto com ativar ou agenda?}
    C -- sim --> D
    C -- não --> E[Segue o fluxo 1, 2, 3]
    D --> F{E-mail do dono é iCloud?}
    F -- sim --> G[boas_vindas_iphone]
    F -- não --> H[boas_vindas_google]
    G --> I[Link /assinar do dono]
    H --> I
```
