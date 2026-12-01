# Agenda por assinatura — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Formatos das chamadas: `contracts.md`.

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `tokenDe` | `(segredo, alvo)` | 32 caracteres hex | 🟢 existe **duas vezes**: no motor e no painel (DT-01) |
| `resolverToken` | `(segredo, token, idsProfissionais)` | `{alvo:'todos'}`, `{alvo:'prof', id}` ou `null` | 🟢 `null` se não há segredo ou o token não é 32 hex em minúsculas |
| `montarIcs` | `({nome, eventos, dominio})` | texto iCalendar | 🟢 CRLF; linhas de até 75 bytes |
| `deGoogle` | `(evento, prefixo)` | `{id, titulo, descricao, inicio, fim, diaInteiro}` | 🟢 |
| `eventosDaAgenda` | `(calendar, calendarId, {desde, ate})` | eventos do Google | 🟢 cache por agenda |
| `escapar`, `dobrar` | texto → texto | | 🟢 |
| `linkAgenda` | `(alvo='todos')` | URL de `/assinar/<token>` ou vazio | 🟢 em `server.js` |
| `linksDoCliente` | `(slug)` | `{ativo, dono, profissionais:[{id, nome, url}]}` | 🟢 no painel |

## Fluxo Principal

### 1. O dono recebe e usa o link 🟢

```mermaid
sequenceDiagram
    participant D as Dono
    participant W as WhatsApp / salão
    participant A as /assinar
    participant C as /agenda.ics
    participant G as Google
    D->>W: "oi" com o protocolo do cadastro
    W-->>D: boas-vindas com link da página e da agenda
    D->>A: abre o link
    A-->>D: página com webcal:// e Google Agenda
    D->>C: o aplicativo assina o webcal
    C->>G: events.list (cache de 5 min)
    C-->>D: calendário .ics
    Note over D,C: o aplicativo volta a pedir de tempos em tempos
```

### 2. `GET /agenda/:token.ics` e `/agenda/:token` 🟢

1. Limite de 30 por minuto por IP.
2. Lê `id`, `nome` e `calendar_id` de todos os profissionais, por `id`.
3. `resolverToken`; sem resultado, 404 `não encontrado`.
4. Alvos: todos, se for o dono; só o do ID, se for um profissional.
5. Período: `desde = agora − 30 dias`, `ate = agora + max(JANELA_DIAS, 90) dias`.
6. Para cada alvo com `calendar_id`: `eventosDaAgenda` e `deGoogle`, com `[Nome] ` na frente **se houver mais de um alvo**.
7. Nome do calendário: o do salão; no link de profissional, `Salão — Profissional`.
8. Responde `text/calendar; charset=utf-8`, com `Cache-Control: private, max-age=300`.
9. Qualquer erro nos passos 6 a 8: registra e responde 503 `agenda indisponível no momento`. O `try` envolve o laço todo (AG-05).

### 3. `GET /assinar/:token` 🟢

1. Mesmo limite e mesma resolução do token; senão 404.
2. Monta `webcal://<host>/agenda/<token>.ics` e o endereço `https://calendar.google.com/calendar/r?cid=<webcal codificado>`.
3. Devolve uma página única, com estilo embutido, dois botões e as três instruções de iPhone.
4. Cabeçalhos `Cache-Control: no-store` e `X-Robots-Tag: noindex`.
5. Um script abre o `webcal://` sozinho em iPhone, iPad e Macintosh, **uma vez** por sessão (`sessionStorage.foi`).

🟢 O `host` vem do `LANDING_URL` (`hostPublico`); sem ele, cai em `agendamentos.app.br`.

### 4. Geração do calendário 🟢

1. Cabeçalho fixo: `VERSION:2.0`, `PRODID:-//SlotMe//Agenda//PT-BR`, `METHOD:PUBLISH`, `X-WR-CALNAME`, `X-WR-TIMEZONE:America/Sao_Paulo`, `REFRESH-INTERVAL;VALUE=DURATION:PT15M`, `X-PUBLISHED-TTL:PT15M`.
2. Por evento: `UID:<id do evento>@<domínio>`, `DTSTAMP`, início e fim (UTC ou data), `SUMMARY`, `DESCRIPTION` se houver.
3. Escape de `\`, `;`, `,` e quebra de linha. Dobra de linha a cada 75 bytes sem cortar um caractere UTF-8.
4. Linhas separadas por `\r\n`, com `\r\n` no final.

### 5. Leitura do Google 🟢

`events.list` com `singleEvents`, `showDeleted:false`, `orderBy:startTime`, `maxResults:2500`, repetido pelas páginas. Descarta `cancelled` e eventos sem `start`. Guarda o resultado por `calendarId` por 5 minutos. A chave **não** inclui o período.

### 6. Entrega ao dono 🟢

- `mensagemBoasVindas()`: tipo `boas_vindas_iphone` se o e-mail do dono casa com `@(icloud|me|mac).com$`, senão `boas_vindas_google`; dados `negocio`, `link_pagina` (`LANDING_URL`), `link_agenda` e `email`.
- `link_agenda` = `https://<host>/assinar/<token do dono>`, ou `(peça o link da agenda ao suporte)` sem segredo.
- 🟢 Os textos estão em `lembretes-e-respostas-whatsapp/contracts.md`, §8.

### 7. No painel 🟢

`linksDoCliente(slug)` lê o segredo do `.env`, a ficha e monta um link para o dono e um por profissional. Domínio fixo: `<slug>.agendamentos.app.br` (AG-07). Usa `p.id` da ficha **como está**, sem normalizar (AG-06).

### 8. Segredos de salões antigos 🟢

`gerar-segredos-agenda.js [--simular]` percorre os salões. Cria `AGENDA_ICS_SEGREDO` se faltar e copia o protocolo do pedido `pronto` para `CADASTRO_PROTOCOLO` se faltar. Não toca em mais nada. Lista os alterados. É preciso recriar os containers depois.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Profissional sem `calendar_id` | pulado | 🟢 |
| Um profissional com agenda sem acesso | 503 para o calendário do dono inteiro | 🟢 |
| Segredo trocado | todos os links viram 404 | 🟢 |
| Profissional removido da ficha | o link dele vira 404 (e o ID pode ser reaproveitado, AG-01) | 🟢 |
| Evento sem título | "Ocupado" | 🟢 |
| Evento "disponível" no Google | aparece mesmo assim | 🟢 |
| Servidor sem `LANDING_URL` | links com `localhost:8090` no motor | 🟢 |

## Configuração 🟢

| Variável | Efeito |
|---|---|
| `AGENDA_ICS_SEGREDO` | liga a função; não consta do molde do `.env` |
| `LANDING_URL` | domínio dos links |
| `JANELA_DIAS` | só aumenta o período se passar de 90 |
| `CADASTRO_PROTOCOLO` | reconhece o "oi" do dono; não consta do molde |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Google Calendar (`events.list`) | fonte dos eventos | 🟢 |
| Banco do salão | lista de profissionais e IDs | 🟢 |
| `lembretes-e-respostas-whatsapp` | envio e reconhecimento do dono | 🟢 |
| `painel-de-clientes` e `cadastro-automatico` | exibição dos links; criação do segredo e do protocolo | 🟢 |
| `agendas.js` | agendas criadas pelo sistema, que o `.ics` lê | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| Calendário por assinatura para quem usa iCloud, com e-mail só Gmail ou iCloud | 0012 | 🟢 |
| Ler o Google e não o banco | 0012 | 🟢 |
| Token derivado de um segredo, sem tabela | — | 🟢 |
| Cálculo do token duplicado no painel | — (DT-01) | 🟢 |
| Entregar o link como resposta, e não por envio ativo | 0012, 0005 | 🟢 |
| Link por profissional, sem acesso ao do dono | — | 🟢 |

## Estado Interno

| Onde | O quê |
|---|---|
| Memória do motor | cache por agenda (5 min) |
| `.env` do salão | `AGENDA_ICS_SEGREDO`, `CADASTRO_PROTOCOLO` |
| Navegador | `sessionStorage.foi` |

🟢 Nada é gravado no banco: não há tokens, assinantes nem acessos registrados.

## Observabilidade

- 🟢 `[agenda-ics] falha ao ler o Google: …` no 503.
- 🟢 Não há registro de quem assinou nem de quantas vezes o arquivo foi pedido.

## Riscos e Lacunas

- 🟡 O token vai na URL e, no botão do Google, é entregue ao Google Agenda.
- 🟡 `X-WR-TIMEZONE` é fixo em São Paulo, ignorando `TIMEZONE`.
- 🟡 O cache não considera o período na chave.
- 🔴 Quem usa os links e com que frequência.
