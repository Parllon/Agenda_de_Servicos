# Arquitetura — SlotMe

> Gerado pelo Reversa Arquiteto. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main` (`9bff85b`), que **já tem** as correções CA-01 e CA-05 (PRs #3 e #4). A branch `instala-reversa` **ainda não as tem**: em código de produto, é a única diferença entre as duas.
> Análise estática: nada foi executado e o servidor não foi acessado.

| Detalhe | Documento |
|---|---|
| Contexto | `c4-context.md` |
| Containers | `c4-containers.md` |
| Componentes | `c4-components.md` |
| Dados | `erd-complete.md`, `data-dictionary.md` |
| Impacto de mudanças | `traceability/spec-impact-matrix.md` |
| Decisões | `adrs/` |
| Regras, estados e acesso | `domain.md`, `state-machines.md`, `permissions.md` |

## 1. Visão geral

🟢 SlotMe é um conjunto de instâncias pequenas e iguais, uma por salão, cercadas por três serviços compartilhados (WAHA, distribuidor e painel), num único servidor.

| Característica | Escolha | Conf. |
|---|---|---|
| Estilo | monólito por instância, multi-inquilino por isolamento físico | 🟢 |
| Linguagem | JavaScript, Node.js 22, CommonJS | 🟢 |
| Web | Express; HTML, Tailwind por CDN e JavaScript puro | 🟢 |
| Dados | SQLite em modo WAL, arquivos JSON e Google Calendar | 🟢 |
| Comunicação interna | HTTP, arquivos e socket do Docker | 🟢 |
| Tarefas em segundo plano | processo de cron, filas em memória | 🟢 |
| Implantação | Docker Compose num servidor ZimaOS, atrás de um túnel Cloudflare; manual | 🟢 repositório |

## 2. Os três caminhos principais

### 2.1 Marcar um horário

```mermaid
sequenceDiagram
    participant C as Cliente final
    participant A as slug-app
    participant G as Google Calendar
    participant D as SQLite
    participant W as WAHA
    C->>A: GET /horarios-disponiveis
    A->>G: freeBusy
    A-->>C: horários livres
    C->>A: POST /agendamento
    A->>G: freeBusy (reconfere)
    A->>G: cria o evento
    A->>D: grava confirmado
    A-->>C: 201
    A--)W: confirmação (sem esperar)
    A--)A: aviso à gestão (sem esperar)
```

### 2.2 Responder pelo WhatsApp (modo central)

```mermaid
sequenceDiagram
    participant C as Cliente final
    participant W as WAHA
    participant X as distribuidor
    participant S as cada salão
    participant G as Google Calendar
    C->>W: "3"
    W->>X: webhook
    X->>S: /pendentes
    S-->>X: horários do remetente
    alt menos de 2 no total
        X->>S: repassa a todos
        S->>G: apaga o evento (só quem tem o horário)
        S->>W: resposta ao cliente
    else 2 ou mais
        X->>S: /ambiguo a um deles
        S->>W: lista, sem cancelar
    end
```

### 2.3 Entrar um salão novo

```mermaid
sequenceDiagram
    participant S as Site SlotMe
    participant P as painel
    participant G as Google
    participant K as Docker
    participant F as Cloudflare
    S->>P: POST /api/pedidos
    P-->>S: 202 + chave de status
    P->>P: config (pasta, .env, ficha)
    P->>G: agendas e almoço
    P->>P: fotos
    P->>K: up, seed, restart
    P->>F: DNS e rota
    P->>K: reinicia o túnel
    S->>P: GET status
```

## 3. Integrações externas

### 3.1 Consumidas

| Sistema | Operações | Autenticação | Tempo limite | Nova tentativa | Onde | Conf. |
|---|---|---|---|---|---|---|
| Google Calendar | `freebusy.query`; `events` inserir, listar, apagar e alterar; `calendars.insert`; `acl.insert` | conta de serviço (JWT) | padrão da biblioteca | 3 tentativas só na criação e no compartilhamento (403, 429) | `app/google.js`, `server.js`, `agenda-ics.js`, `painel/lib/agendas.js`, `pausas.js` | 🟢 |
| WAHA | `POST /api/sendText`; `GET /api/{sessão}/contacts/{lid}` | `X-Api-Key` | 15 s no envio; nenhum na consulta | não | `app/whatsapp.js`, `server.js` | 🟢 |
| Evolution ou Z-API | envio no modo `proprio` | token por instância | — | não | `app/whatsapp.js` | 🟢 código / 🔴 uso |
| Telegram | `sendMessage`, formato HTML | token do bot | não definido | não | `app/telegram.js` | 🟢 |
| Cloudflare | `POST /zones/{zona}/dns_records` | token | não definido | não | `painel/lib/cloudflare.js` | 🟢 |
| Docker Engine | `compose up, run, restart, stop, start, down`; `inspect`; `restart cloudflared`; container privilegiado | socket | não definido | não | `painel/lib/*` | 🟢 |
| CDNs | Tailwind e Google Fonts | — | — | — | páginas | 🟢 |

### 3.2 Oferecidas

| Interface | Consumidor | Formato | Contrato | Conf. |
|---|---|---|---|---|
| API de marcação | página do salão | JSON | só o código | 🟢 |
| `/webhook-whatsapp` e rotas auxiliares | distribuidor ou provedor | JSON do WAHA | `contrato-distribuidor.test.js` | 🟢 |
| `/webhook-whatsapp` do distribuidor | WAHA | JSON do WAHA | só o código | 🟢 |
| `/agenda/<token>.ics` | aplicativos de calendário | iCalendar | padrão iCalendar | 🟢 |
| `POST /api/pedidos` e status | site SlotMe (outro repositório) | JSON, versões 1 e 2 | comentário em `pedido.js`; sem esquema versionado nem teste cruzado | 🟢 |
| `POST /api/evento` | sites e landing pages | JSON ou texto | `coletor.test.js` | 🟢 |

🔴 Os eventos recebidos da WAHA dependem do formato da versão em uso, e a imagem é `latest`.

## 4. Atributos de qualidade

| Atributo | Como está | Conf. |
|---|---|---|
| Disponibilidade | um servidor, sem redundância; `restart: unless-stopped` é a única recuperação | 🟢 |
| Observabilidade | só logs em texto; sem `healthcheck` nem alerta (IF-02) | 🟢 |
| Recuperação | sem cópia de segurança no repositório (IF-01) | 🟢 repositório / 🔴 servidor |
| Escala | cada salão novo soma 2 containers, 1 porta e 1 rota; o distribuidor consulta todos a cada `2` ou `3` | 🟢 |
| Consistência | sem transação entre Google, banco e mensagens | 🟢 |
| Segurança | ver `permissions.md`; credenciais do Google e do WhatsApp são únicas para todos | 🟢 |
| Testabilidade | motor e painel testáveis por módulos; cron, envio e provisionamento sem testes | 🟢 |

🟡 **Limite de requisições entre containers:** o distribuidor chama cada salão sempre do mesmo endereço, e o limite geral do motor é de 100 por minuto por IP, aplicado também às rotas do webhook. Num pico de mensagens no número central, o salão poderia responder 429. Não foi reproduzido, e o volume real não é conhecido.

🔴 **Capacidade do servidor:** não há dado sobre memória, disco ou quantos salões cabem.

## 5. Dívidas técnicas

Os defeitos de comportamento estão no `code-analysis.md`. Aqui estão as dívidas **de estrutura**.

### 5.1 Código duplicado

| ID | O que se repete | Onde | Por quê | Conf. |
|---|---|---|---|---|
| DT-01 | cálculo do token `.ics` | `app/agenda-ics.js`, `painel/lib/agenda-links.js` | deliberado: containers separados. Sem teste cruzado | 🟢 |
| DT-02 | autenticação no Google | `app/google.js`, `painel/lib/agendas.js` | deliberado | 🟢 |
| DT-03 | listas de temas e perfis | `app/temas.js`, `painel/lib/clientes.js`, `scripts/novo-cliente.sh` | sem fonte única | 🟢 listas no motor e no painel / 🟡 script, pela escavação |
| DT-04 | domínio `agendamentos.app.br` fixo | `pedido.js`, `cloudflare.js`, `agenda-links.js`; reserva no motor | — | 🟢 |
| DT-05 | tipos do funil do salão | `app/server.js`, `painel/lib/metricas.js` | containers separados | 🟢 |
| DT-06 | três formas de criar um salão | `provisionar.js`, assistente `cadastro.js`, `novo-cliente.sh` | evolução em etapas; resultados diferentes (CA-09, IF-07) | 🟢 |
| DT-07 | sequência de aplicar | `aplicar.js`, `atualizar-cliente.sh` | — | 🟢 |
| DT-08 | função `rodar` do Docker | `aplicar.js`, `pausar.js`, `deletar.js` | a CA-01 unificou só o ambiente | 🟢 |

### 5.2 Padrões inconsistentes

| ID | Dívida | Conf. |
|---|---|---|
| DT-09 | `app/server.js` concentra API, página, webhook, agenda, boas-vindas e montagem de HTML (cerca de mil linhas) | 🟢 |
| DT-10 | configuração dividida entre `.env` e ficha, com precedência diferente por campo | 🟢 |
| DT-11 | restos da Evolution: valores do molde, comentários e caminho de código | 🟢 |
| DT-12 | dois conjuntos de regras de validação: o cadastro público é estrito; o painel quase não valida (PC-07) | 🟢 |
| DT-13 | o servidor tem estado fora do Git (salões, rotas), e o painel altera um arquivo versionado (IF-05) | 🟢 repositório / 🔴 servidor |
| DT-14 | identidade de um salão específico como valor padrão no motor | 🟢 |
| DT-15 | fuso: deslocamento fixo em parte do código, hora local em outra, e nenhum `TZ` nas imagens (IF-12) | 🟢 |

### 5.3 Dependências

| ID | Dívida | Conf. |
|---|---|---|
| DT-16 | `better-sqlite3` 12 no motor e 9 no painel; a 9 não compila no Node 24 do Windows (`CLAUDE.md`) | 🟢 |
| DT-17 | `waha:latest` e Tailwind por CDN sem versão fixa | 🟢 |
| DT-18 | `npm install` em vez de `npm ci` nas imagens | 🟢 |
| DT-19 | imagens sempre `v1`: não há como saber a versão no ar nem voltar sem cópia prévia | 🟢 |

🔴 Não foi feita consulta de vulnerabilidades nem de versões novas.

### 5.4 Testes ausentes em partes críticas

| Parte | Efeito de um erro | Conf. |
|---|---|---|
| `whatsapp.js` | nenhuma mensagem sai | 🟢 |
| `cron-lembretes.js` | lembretes se perdem ou repetem; agenda tarefas ao ser importado, o que dificulta testar | 🟢 |
| `provisionar.js`, `agendas.js` | salão criado pela metade | 🟢 |
| `clientes.js` (gravar e normalizar) | perda de dados da ficha (PC-01, PC-02) | 🟢 |
| `aplicar.js`, `deletar.js`, `cloudflare.js` | salão fora do ar ou endereço errado | 🟢; na `origin/main`, há teste do ambiente repassado ao Docker |
| `app/public/*`, `temas.js` | página quebrada; na `origin/main`, há teste de escape | 🟢 |

🟢 Não há pipeline que rode os testes sozinho.

## 6. Onde a arquitetura limita o que o dono do produto quer

| Desejo | O que a arquitetura de hoje pede | Conf. |
|---|---|---|
| D-01 consultar a agenda antes do lembrete | o cron já recebe a credencial do Google pelo compose; falta usar `google.js` e decidir o comportamento para evento apagado, movido ou Google indisponível | 🟢 montagem / 🟡 esforço |
| D-02 separar remarcação | novo valor ou coluna em `agendamentos`; revisar métricas, pendentes e cron | 🟡 |
| D-03 registrar quem confirmou | coluna nova, aviso à gestão e algum lugar para ver | 🟡 |
| D-04 cobrança automática | não há onde guardar plano ou situação de pagamento; o candidato natural é o painel, que hoje não aceita da internet nada além de três rotas. Um aviso de pagamento seria uma rota pública nova no processo que controla o Docker (IF-04) | 🟡 |
| D-05 o dono alterar o próprio salão | exige identidade do dono, que não existe, e expor escrita pela internet; hoje as alterações passam pelo painel na rede local | 🟡 |

🟡 Para D-04 e D-05, vale avaliar antes se o que é público deve sair do processo que tem o socket do Docker.
