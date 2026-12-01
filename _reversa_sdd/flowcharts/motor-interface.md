# Fluxogramas — `motor-interface`

> 🟢 Extraídos de `app/public/app.js`, `app/temas.js` e `app/server.js`.

## Passos do agendamento

```mermaid
flowchart TD
    A[Carrega profissionais] --> B{Há só uma?}
    B -- sim --> C[Seleciona sozinha]
    B -- não --> D[Cliente escolhe]
    C --> E[Serviços da profissional]
    D --> E
    E --> F{Salão permite dois?}
    F -- não --> G[Escolhe um e avança sozinho]
    F -- sim --> H[Escolhe até dois e avança no botão]
    G --> I[Calendário: dias-disponiveis do mês]
    H --> I
    I --> J[Dia: horarios-disponiveis]
    J --> K[Escolhe horário]
    K --> L[Nome e WhatsApp]
    L --> M[Resumo]
    M --> N[POST /agendamento]
    N --> O{Resposta ok?}
    O -- sim --> P[Tela de sucesso]
    O -- não --> Q[Mostra o erro e fica no passo 5]
```

## Montagem do visual

```mermaid
flowchart TD
    A[Boot do servidor] --> B{TEMA é custom e há cor primária?}
    B -- sim --> C[gerarTemaCustomizado]
    B -- não --> D{TEMA existe nos 8 presets?}
    D -- sim --> E[Usa o preset]
    D -- não --> F[tema_1]
    C --> G{PERFIL_PROFISSIONAL válido?}
    E --> G
    F --> G
    G -- sim --> H[Textos dos passos vêm do perfil]
    G -- não --> I[Textos dos passos vêm do tema]
    H --> J[HTML montado uma vez]
    I --> J
    J --> K[window.__CFG sempre com os rótulos do tema]
```
