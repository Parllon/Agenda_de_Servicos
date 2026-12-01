# Inventário — SlotMe (Agenda_de_Servicos)

> Gerado pelo Reversa Scout em 2026-11-27.
> Atualizado no mesmo dia, depois que o merge `8f1f78c` trouxe as correções de segurança (`e407ba7`): totais, estrutura, rotas, testes e pontos de atenção A1 a A4 e A10.
> Base: arquivos versionados no Git, sem `.claude/skills`, `.agents` e `.reversa`.
> Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA, precisa de validação humana.
> Este documento não contém tokens, conteúdo de `.env` real nem dados de clientes.

## 1. Resumo

🟢 SaaS de agendamento online para salões, com um container de aplicação e um de lembretes por cliente. Um painel separado administra os clientes, recebe cadastros do site e junta as métricas.

| Item | Valor |
|---|---|
| Arquivos versionados no escopo | 84 |
| Linhas em `app/`, `painel/` e `scripts/` (`.js`, `.sh`, `.html`, `.css`, com testes) | 11.423 |
| Linguagem principal | JavaScript (Node.js, CommonJS no servidor) |
| Gerenciador de pacotes | npm (dois projetos independentes: `app/` e `painel/`) |
| CI/CD | Nenhum arquivo de pipeline versionado |
| Histórico | 47 commits, desde 2026-06-03 |

## 2. Linguagens e tipos de arquivo

| Extensão | Arquivos |
|---|---|
| `.js` | 48 |
| `.yml` | 9 |
| `.json` | 5 |
| `.html` | 5 |
| `.css` | 4 |
| `.md` | 3 |
| `.sh` | 3 |
| Outros (Dockerfile ×2, `.dockerignore` ×2, `.env` molde, arquivos do Git) | 7 |

## 3. Estrutura de pastas

```
.
├── app/                  motor (imagem motor-agendamento:v1)
│   ├── __tests__/        4 arquivos de teste + setup.js
│   └── public/           front-end do agendamento (index.html, app.js, styles.css)
├── painel/               painel admin, cadastro automático e métricas
│   ├── __tests__/        5 arquivos de teste
│   ├── lib/              regras do painel (16 módulos)
│   └── public/           telas do painel, do wizard e das métricas
├── clientes/
│   ├── _template/        molde: .env (placeholders), dados.json, docker-compose.yml
│   └── bya/, julia_macedo/, navalha_de_ouro/, studio_beleza/   (só o compose é versionado)
├── dispatcher/           compose do webhook-dispatcher
├── waha/                 compose do WhatsApp self-hosted
├── scripts/              novo-cliente.sh, atualizar-cliente.sh, trocar-chave-waha.sh, testar-agendas.js
├── docs/                 DOCUMENTACAO-SLOTME.md, CHECKLIST-NOVO-CLIENTE.md
└── cloudflared_config.yml   rotas do túnel Cloudflare
```

🟢 Os `docker-compose.yml` dos 4 clientes versionados são idênticos ao do `_template` (mesmo hash de blob no Git). O que diferencia um cliente está em arquivos fora do Git.

## 4. Pontos de entrada

| Arquivo | Processo | Como inicia |
|---|---|---|
| `app/server.js` | API e página de agendamento | `CMD` da imagem (container `<cliente>-app`) |
| `app/cron-lembretes.js` | Lembretes | `command` do serviço `cron` (container `<cliente>-cron`) |
| `app/webhook-dispatcher.js` | Distribui o webhook do WhatsApp central | `dispatcher/docker-compose.yml` |
| `app/seed.js` | Carrega `dados.json` no SQLite | `docker compose run --rm app node seed.js` |
| `app/testar-vespera.js` | Disparo manual do lembrete de véspera | Manual |
| `painel/server.js` | Painel, cadastro público e métricas | `painel/docker-compose.yml` (porta 8099) |
| `painel/compartilhar-admin.js` | Manutenção das agendas | Manual |
| `painel/gerar-segredos-agenda.js` | Segredos da agenda por assinatura | Manual |
| `scripts/*.sh`, `scripts/testar-agendas.js` | Operação | Manual |

🟢 O cron agenda duas tarefas (`app/cron-lembretes.js:106` e `:109`): uma a cada 30 minutos e outra diária na hora definida por `LEMBRETE_VESPERA_HORA`.

## 5. Superfície HTTP

### Motor (`app/server.js`)

| Método | Rota |
|---|---|
| GET | `/`, `/link` |
| GET | `/profissionais`, `/servicos` |
| GET | `/horarios-disponiveis`, `/dias-disponiveis` |
| POST | `/agendamento` |
| GET | `/assinar/:token`, `/agenda/:token.ics`, `/agenda/:token` |
| POST | `/webhook-whatsapp` |
| POST | `/evento` |

### Painel (`painel/server.js`, `painel/lib/coletor.js`)

🟢 `painel/lib/acesso.js` roda antes de todas as rotas. Pedido que passa pelo Cloudflare, ou cujo Host não é de rede local, só alcança as três rotas públicas abaixo (e o `OPTIONS` delas); o resto responde 404. `PAINEL_HOSTS_ADMIN` acrescenta nomes tratados como locais.

| Acesso | Rotas |
|---|---|
| Público | `POST /api/pedidos`, `GET /api/pedidos/:protocolo/status`, `POST /api/evento` (com token) |
| Sessão | `POST /api/login`, `POST /api/logout`, `GET /api/sessao` |
| Com login | `GET /api/meta`; `GET, POST /api/clientes`; `GET, PUT, DELETE /api/clientes/:slug`; `POST .../pausar`, `.../reativar`, `.../agendas`, `.../aplicar`, `.../cloudflare`; `GET .../agenda-links`; `GET /api/next-porta`; `GET /api/pedidos`; `POST /api/pedidos/:protocolo/reprocessar`; `GET /api/metricas`, `/api/metricas/salao/:slug` |
| Telas | `/`, `/painel`, `/metricas`, `/metricas/salao/:slug` e arquivos estáticos |

## 6. Configuração

- 🟢 Por cliente: `.env` (infraestrutura, tema, expediente, WhatsApp, Telegram, CORS) e `dados.json` (`negocio`, `mensagens`, `profissionais[]` com `servicos[]`).
- 🟢 O código também lê variáveis que não estão no `.env` molde, entre elas `AGENDA_ICS_SEGREDO`, `CADASTRO_PROTOCOLO`, `BLOQUEAR_DIA_ATUAL`, `CALENDAR_CENTRAL`, `WEBHOOK_TOKEN`, `METRICS_TOKEN` e os ajustes `ENVIO_*`. Falta conferir quais são só do painel, quais são opcionais e quais são acrescentadas na criação do cliente.
- 🟢 `painel/docker-compose.yml` cita um `exemplo.env`, que não está versionado.

### Docker

| Arquivo | Papel |
|---|---|
| `app/Dockerfile` | `node:22-slim`, `npm install --omit=dev` |
| `painel/Dockerfile` | `node:22-slim` com Docker CLI, plugin compose e ferramentas de compilação |
| `clientes/*/docker-compose.yml` | serviços `app` e `cron`, rede externa `agenda-net` |
| `painel/docker-compose.yml` | monta o socket do Docker do host e a raiz do projeto |
| `waha/docker-compose.yml` | `devlikeapro/waha:latest`, porta 21465 |
| `dispatcher/docker-compose.yml` | reutiliza a imagem do motor |

## 7. Persistência (visão superficial)

| Onde | Conteúdo | Definição |
|---|---|---|
| SQLite por cliente (`/data/agendamentos.db`, WAL) | `profissionais`, `servicos`, `agendamentos`, `eventos` | `app/db.js` (migrações feitas no próprio código) |
| SQLite do painel (`painel/metricas.db`) | `lp_eventos`; também lê os bancos dos clientes em modo somente leitura | `painel/lib/metricas.js` |
| Arquivos JSON | `painel/pedidos/<protocolo>.json` | `painel/lib/pedidos-store.js` |
| Google Calendar | eventos e disponibilidade (freebusy) | `app/google.js`, `app/server.js` |

## 8. Integrações externas

| Integração | Uso | Onde |
|---|---|---|
| Google Calendar API (service account) | disponibilidade, eventos, criação e compartilhamento de agendas | `app/google.js`, `painel/lib/agendas.js` |
| WAHA (WhatsApp) | envio de mensagens e webhook de respostas | `app/whatsapp.js`, `app/webhook-dispatcher.js` |
| Telegram Bot API | avisos ao salão e aos profissionais | `app/telegram.js` |
| Cloudflare (API e Tunnel) | DNS e rotas dos subdomínios | `painel/lib/cloudflare.js`, `cloudflared_config.yml` |
| Docker Engine do host | criar, aplicar, pausar e apagar clientes | `painel/lib/aplicar.js`, `pausar.js`, `deletar.js` |
| CDN do Tailwind e Google Fonts | aparência | `app/public/index.html`, `app/temas.js`, telas de métricas |
| Site SlotMe (outro repositório) | envia os pedidos de cadastro | contrato citado em `painel/lib/pedido.js` |

## 9. Testes

- 🟢 Jest nos dois projetos, com Supertest.
- 🟢 `app/__tests__/`: `agenda-ics`, `api`, `mensagens`, `slots`.
- 🟢 `painel/__tests__/`: `acesso`, `coletor`, `metricas`, `pausas`, `seguranca`.
- 🔴 Os testes não foram executados nesta extração. A cobertura em porcentagem é desconhecida. Pela lista de nomes, não há arquivo dedicado a `whatsapp.js`, `cron-lembretes.js`, `webhook-dispatcher.js` ou `provisionar.js`.

## 10. Módulos identificados para a escavação

| # | Módulo | Arquivos principais |
|---|---|---|
| 1 | `motor-agendamento` | `app/server.js`, `utils.js`, `google.js`, `db.js`, `seed.js` |
| 2 | `motor-whatsapp` | `app/whatsapp.js`, `webhook-dispatcher.js`, rota de webhook em `server.js` |
| 3 | `motor-notificacoes` | `app/cron-lembretes.js`, `mensagens.js`, `telegram.js`, `testar-vespera.js` |
| 4 | `motor-agenda-ics` | `app/agenda-ics.js`, rotas `/assinar` e `/agenda`, `painel/lib/agenda-links.js` |
| 5 | `motor-interface` | `app/public/*`, `app/temas.js` |
| 6 | `painel-clientes` | `painel/server.js`, `lib/acesso.js`, `clientes.js`, `criar.js`, `aplicar.js`, `deletar.js`, `pausar.js`, `env.js`, `cloudflare.js`, telas |
| 7 | `painel-cadastro-automatico` | `lib/pedido.js`, `pedidos-store.js`, `provisionar.js`, `agendas.js`, `pausas.js`, scripts de manutenção, wizard |
| 8 | `painel-metricas` | `lib/metricas.js`, `coletor.js`, telas de métricas |
| 9 | `infra-deploy` | arquivos compose, Dockerfiles, `scripts/`, `cloudflared_config.yml` |

## 11. Pontos de atenção encontrados no mapeamento

Observações de superfície. Nada foi alterado. Nenhum item foi testado no servidor.

| # | Conf. | Observação |
|---|---|---|
| A1 | 🟢 resolvido no repositório | A administração do painel ficava alcançável pelo host `cadastro.*`. Agora `painel/lib/acesso.js` bloqueia, antes das rotas, tudo o que vem de fora, menos as três rotas do site. O `cloudflared_config.yml` não mudou: o host continua apontando para o painel, e a proteção está no código. Há teste em `painel/__tests__/acesso.test.js` (não executado nesta extração). 🟡 Segundo anotação do deploy de 2026-11-27, feita fora do repositório, as rotas de administração responderam 404 pela internet. A extração não repetiu essa checagem. |
| A2 | 🟢 risco reduzido | O cookie assinado continua com valor fixo e `secure: false` (`painel/server.js:155-178`), e sem `PAINEL_COOKIE_SECRET` o segredo é derivado da senha (`:35`). Com A1 resolvido, o login fica restrito à rede local, onde o painel usa HTTP. Os comentários em `:43-44` e `:170` dizem que o painel nunca passa pelo Cloudflare, o que não descreve mais as três rotas públicas. |
| A3 | 🟢 resolvido nos arquivos atuais / 🔴 troca no servidor | `waha/docker-compose.yml` agora lê `WAHA_API_KEY` do `waha/.env`, e a chave antiga não foi encontrada na busca pelos arquivos atuais. Ela continua no histórico do Git, então só deixa de valer se tiver sido trocada no servidor (`scripts/trocar-chave-waha.sh`). A extração não confirmou essa troca. |
| A4 | 🟢 resolvido no repositório | `app/.dockerignore` exclui `credentials.json`, arquivos `.env`, bancos locais, `node_modules` e `__tests__`. 🔴 O conteúdo da imagem em uso no servidor não foi conferido nesta extração. |
| A5 | 🟢 no repositório / 🔴 no servidor | Os scripts `.sh` procuram `clientes/` ao lado do próprio arquivo, mas estão em `scripts/`. Executados dali, não encontrariam as pastas. A documentação usa `./novo-cliente.sh`, o que sugere cópias na raiz do servidor. |
| A6 | 🟢 | `CLAUDE.md` cita `DOCUMENTACAO-SLOTME.md` sem pasta. O arquivo está em `docs/`. |
| A7 | 🟢 | Há comentários de cabeçalho que ainda citam Evolution API ou Z-API (`app/webhook-dispatcher.js`, `app/whatsapp.js`, `clientes/_template/docker-compose.yml`), embora o projeto declare uso do WAHA. |
| A8 | 🟢 | `better-sqlite3` está na versão 12.x no motor e 9.x no painel. |
| A9 | 🟢 | `app/server.js` usa a identidade de um cliente específico como valor padrão quando `dados.json` e `.env` não informam o negócio. |
| A10 | 🟢 regra / 🔴 no servidor | `painel/.dockerignore` exclui `.env`, mas não `.env.*`, e `painel/Dockerfile` usa `COPY . .`. Uma cópia de segurança do `.env` deixada em `painel/` entraria na imagem no próximo build. |
| A11 | 🟡 | Os 4 clientes com compose versionado não representam o total do servidor: a anotação do deploy de 2026-11-27 cita 7 clientes. |
