# Matriz código × spec — SlotMe

> Gerado pelo Reversa Redator. Escala: 🟢 lido por inteiro e descrito na spec · 🟡 lido só em parte ou só resumido · n/a sem comportamento próprio.
> Base: os 99 arquivos versionados na `origin/main` (`9bff85b`), sem `package-lock.json` e sem as ferramentas (`.claude`, `.agents`, `.reversa`, `_reversa_sdd`).
> "Cobertura" mede **se a spec descreve o arquivo**, e não se descreve **tudo** o que o arquivo faz. Detalhes de cada unidade: a pasta de cada funcionalidade.

## Siglas das funcionalidades

| Sigla | Pasta |
|---|---|
| AO | `agendamento-online` |
| LR | `lembretes-e-respostas-whatsapp` |
| AG | `avisos-a-gestao` |
| AS | `agenda-por-assinatura` |
| PC | `personalizacao-por-cliente` |
| CA | `cadastro-automatico` |
| PL | `painel-de-clientes` |
| AL | `almoco-por-profissional` |
| MF | `metricas-de-funil` |
| PD | `provisionamento-e-deploy` |

## Resumo

| Grupo | Arquivos | 🟢 | 🟡 | n/a | Sem spec |
|---|---|---|---|---|---|
| Código e configuração do produto | 71 | 63 | 8 | 0 | **0** |
| Testes | 20 | 19 | 0 | 1 (`setup.js`) | 0 |
| Dependências e configuração de teste | 3 | 0 | 0 | 3 | 0 |
| Documentos de origem | 5 | 0 | 0 | 5 | 0 |
| **Total** | **99** | **82** | **8** | **9** | **0** |

- 🟢 **Nenhum arquivo de código ficou sem unidade.** Dos 71 arquivos de produto, 63 (89%) foram lidos por inteiro; 8 (11%) são telas e estilos, resumidos a partir da escavação.
- 🟡 Os 8 arquivos parciais são HTML e CSS: `app/public/index.html`, `app/public/styles.css`, `painel/public/index.html`, `styles.css`, `cadastro.html`, `cadastro.css`, `salao.html` e `metricas.css`. As specs descrevem o **comportamento** das telas, e não o desenho visual de cada uma.
- 🟡 Os 19 testes com casos foram lidos pelos **nomes dos casos** (e, nos casos de almoço e de coleta, também pelo corpo); a spec cita o que eles garantem, mas não reproduz as verificações.

---

## 1. Motor (`app/`)

| Arquivo | Unidade | Cobertura | O que a spec cobre |
|---|---|---|---|
| `app/server.js` | AO (principal), LR, AG, AS, PC | 🟢 | rotas de consulta e marcação, webhook, `.ics`, página, `/link` e identidade. Está dividido em 5 specs |
| `app/utils.js` | AO | 🟢 | `gerarSlotsDoDia` |
| `app/google.js` | AO | 🟢 | cliente do Google |
| `app/db.js` | AO | 🟢 | esquema e migrações |
| `app/seed.js` | AO | 🟢 | carga da ficha |
| `app/public/app.js` | AO (principal), PC | 🟢 | os 5 passos, calendário, validações, funil, fotos |
| `app/public/index.html` | AO, PC | 🟡 | estrutura dos 5 passos e marcadores; desenho não detalhado |
| `app/public/styles.css` | AO | 🟡 | animações e seleção; não detalhado |
| `app/whatsapp.js` | LR | 🟢 | envio, fila, provedores |
| `app/mensagens.js` | LR (principal), PC | 🟢 | os 8 tipos, marcadores, rodapé, troca por salão |
| `app/cron-lembretes.js` | LR | 🟢 | lembrete próximo e véspera |
| `app/testar-vespera.js` | LR | 🟢 | disparo manual |
| `app/pendentes.js` | LR | 🟢 | pendentes e lista de ambiguidade |
| `app/webhook-dispatcher.js` | LR | 🟢 | distribuidor |
| `app/telegram.js` | AG | 🟢 | aviso e conversão |
| `app/agenda-ics.js` | AS | 🟢 | token, iCalendar, leitura do Google |
| `app/temas.js` | PC | 🟢 | 8 temas, 7 perfis, cor própria |
| `app/Dockerfile` | PD | 🟢 | imagem do motor |
| `app/.dockerignore` | PD | 🟢 | o que fica fora da imagem |
| `app/package.json` | PD | n/a | dependências em `../dependencies.md` |
| `app/jest.config.js` | — | n/a | configuração de teste |

## 2. Testes do motor

| Arquivo | Unidade | Cobertura |
|---|---|---|
| `app/__tests__/api.test.js` | AO | 🟢 |
| `app/__tests__/slots.test.js` | AO | 🟢 |
| `app/__tests__/mensagens.test.js` | LR | 🟢 |
| `app/__tests__/webhook-auth.test.js` | LR | 🟢 |
| `app/__tests__/webhook-respostas.test.js` | LR | 🟢 |
| `app/__tests__/pendentes.test.js` | LR | 🟢 |
| `app/__tests__/dispatcher.test.js` | LR | 🟢 |
| `app/__tests__/contrato-distribuidor.test.js` | LR | 🟢 |
| `app/__tests__/agenda-ics.test.js` | AS | 🟢 |
| `app/__tests__/xss-pagina.test.js` | PC (também AO) | 🟢 |
| `app/__tests__/xss-navegador.test.js` | PC (também AO) | 🟢 |
| `app/__tests__/setup.js` | — | n/a (define `PERFIL_PROFISSIONAL=profissional` para os testes) |

🟡 Sem testes no motor: `whatsapp.js`, `cron-lembretes.js`, `telegram.js`, `temas.js`, `seed.js`, a página `app.js` e `/dias-disponiveis`, `/evento`, agenda central.

## 3. Painel: servidor e regras (`painel/`)

| Arquivo | Unidade | Cobertura | O que a spec cobre |
|---|---|---|---|
| `painel/server.js` | PL (principal), CA, MF, AS, AL | 🟢 | filtro, login, salões, pedidos, métricas, telas, retomada |
| `painel/lib/acesso.js` | PL | 🟢 | internet × rede local |
| `painel/lib/clientes.js` | PL | 🟢 | ficha, `.env`, validação, portas |
| `painel/lib/env.js` | PL | 🟢 | leitura e escrita do `.env` |
| `painel/lib/criar.js` | PL | 🟢 | criação da pasta |
| `painel/lib/aplicar.js` | PL | 🟢 | aplicar |
| `painel/lib/pausar.js` | PL | 🟢 | pausar, reativar, situação |
| `painel/lib/deletar.js` | PL | 🟢 | excluir |
| `painel/lib/ambiente-docker.js` | PL | 🟢 | ambiente fechado do Docker |
| `painel/lib/cloudflare.js` | PL (principal), CA | 🟢 | DNS, rota, reinício do túnel |
| `painel/lib/tokens-webhook.js` | PL | 🟢 | senha do webhook |
| `painel/lib/agenda-links.js` | AS (principal), PL | 🟢 | token e links |
| `painel/lib/pedido.js` | CA (principal), AL | 🟢 | validação, slug, conversão |
| `painel/lib/pedidos-store.js` | CA | 🟢 | registro de pedidos |
| `painel/lib/provisionar.js` | CA | 🟢 | fases e fila |
| `painel/lib/agendas.js` | CA (principal), AL | 🟢 | agendas Google |
| `painel/lib/pausas.js` | AL | 🟢 | série de almoço |
| `painel/lib/metricas.js` | MF | 🟢 | agregação |
| `painel/lib/coletor.js` | MF | 🟢 | coleta |
| `painel/compartilhar-admin.js` | CA | 🟢 | acesso da administração às agendas |
| `painel/gerar-segredos-agenda.js` | AS | 🟢 | segredos e protocolos |
| `painel/gerar-tokens-webhook.js` | PL | 🟢 | script de senhas |
| `painel/Dockerfile` | PD | 🟢 | imagem do painel |
| `painel/.dockerignore` | PD | 🟢 | o que fica fora |
| `painel/docker-compose.yml` | PD | 🟢 | painel |
| `painel/package.json` | PD | n/a | dependências em `../dependencies.md` |

## 4. Painel: telas (`painel/public/`)

| Arquivo | Unidade | Cobertura | Observação |
|---|---|---|---|
| `app.js` | PL | 🟢 | lista, formulário, aplicar, pausar, excluir, links |
| `index.html` | PL | 🟡 | estrutura; desenho não detalhado |
| `styles.css` | PL | 🟡 | |
| `cadastro.js` | CA | 🟢 | assistente de cadastro |
| `cadastro.html` | CA | 🟡 | |
| `cadastro.css` | CA | 🟡 | |
| `metricas-comum.js` | MF | 🟢 | |
| `metricas.html` | MF | 🟢 | visão geral (alertas e cálculos lidos) |
| `salao.html` | MF | 🟡 | detalhe do salão, lido só pela escavação |
| `metricas.css` | MF | 🟡 | |

## 5. Testes do painel

| Arquivo | Unidade | Cobertura |
|---|---|---|
| `painel/__tests__/acesso.test.js` | PL | 🟢 |
| `painel/__tests__/ambiente-docker.test.js` | PL | 🟢 |
| `painel/__tests__/seguranca.test.js` | CA, PL | 🟢 |
| `painel/__tests__/tokens-webhook.test.js` | PL | 🟢 |
| `painel/__tests__/tokens-webhook-script.test.js` | PL | 🟢 |
| `painel/__tests__/pausas.test.js` | AL (também CA) | 🟢 |
| `painel/__tests__/metricas.test.js` | MF | 🟢 |
| `painel/__tests__/coletor.test.js` | MF | 🟢 |

🟡 Sem testes no painel: `clientes.js`, `criar.js`, `aplicar.js`, `pausar.js`, `deletar.js`, `cloudflare.js`, `pedido.js` (só validação de controle e almoço), `pedidos-store.js`, `provisionar.js`, `agendas.js`, as telas e as rotas de salões e pedidos.

## 6. Infraestrutura, scripts e configuração

| Arquivo | Unidade | Cobertura |
|---|---|---|
| `clientes/_template/docker-compose.yml` | PD | 🟢 |
| `clientes/_template/.env` | PC, PD | 🟢 |
| `clientes/_template/dados.json` | PC | 🟢 |
| `clientes/bya/docker-compose.yml` | PD | 🟢 (idêntico ao molde) |
| `clientes/julia_macedo/docker-compose.yml` | PD | 🟢 (idêntico ao molde) |
| `clientes/navalha_de_ouro/docker-compose.yml` | PD | 🟢 (idêntico ao molde) |
| `clientes/studio_beleza/docker-compose.yml` | PD | 🟢 (idêntico ao molde) |
| `dispatcher/docker-compose.yml` | PD (também LR) | 🟢 |
| `waha/docker-compose.yml` | PD (também LR) | 🟢 |
| `cloudflared_config.yml` | PD (também PL) | 🟢 |
| `scripts/novo-cliente.sh` | PD | 🟢 |
| `scripts/atualizar-cliente.sh` | PD | 🟢 |
| `scripts/trocar-chave-waha.sh` | PD | 🟢 |
| `scripts/testar-agendas.js` | PD (também CA) | 🟢 |
| `.gitignore` | PD | 🟢 |
| `.gitattributes` | PD | 🟢 |

## 7. Documentos de origem

Usados como evidência nas specs, sem comportamento próprio.

| Arquivo | Uso |
|---|---|
| `CLAUDE.md` | regras de operação e contexto do negócio |
| `docs/DOCUMENTACAO-SLOTME.md` | referência de operação; **parte desatualizada** (data de 2026-06-27; lista de salões e de mensagens) |
| `docs/CHECKLIST-NOVO-CLIENTE.md` | perguntas de entrada de um salão novo |
| `docs/superpowers/specs/2026-11-27-webhook-protegido-e-resposta-ambigua-design.md` | fonte do ADR 0013 |
| `docs/superpowers/plans/2026-11-27-webhook-protegido-e-resposta-ambigua.md` | plano de implementação do mesmo desenho |

---

## 8. Arquivos que atravessam várias funcionalidades

São os mais sensíveis a mudança: um erro neles afeta várias specs.

| Arquivo | Funcionalidades | Linhas aproximadas |
|---|---|---|
| `app/server.js` | AO, LR, AG, AS, PC | cerca de 975 |
| `painel/server.js` | PL, CA, MF, AS, AL | cerca de 430 |
| `painel/lib/clientes.js` | PL, CA, MF, AL | cerca de 196 |
| `painel/lib/agendas.js` | CA, AL | cerca de 116 |
| `painel/lib/cloudflare.js` | PL, CA | cerca de 167 |
| `app/mensagens.js` | LR, PC | cerca de 215 |
| `app/public/app.js` | AO, PC | cerca de 540 |

🟡 `app/server.js` e `painel/server.js` concentram as rotas de várias funcionalidades num arquivo só (DT-09), por isso a rastreabilidade por funcionalidade os cita várias vezes.

## 9. Funcionalidades × arquivos principais

| Funcionalidade | Arquivos principais | Testes |
|---|---|---|
| AO | `app/server.js` (rotas), `utils.js`, `google.js`, `db.js`, `seed.js`, `public/app.js` | `api`, `slots` |
| LR | `whatsapp.js`, `mensagens.js`, `cron-lembretes.js`, `pendentes.js`, `webhook-dispatcher.js`, webhook em `server.js` | `mensagens`, `webhook-auth`, `webhook-respostas`, `pendentes`, `dispatcher`, `contrato-distribuidor` |
| AG | `telegram.js`, `avisarGestao` em `server.js` | nenhum direto |
| AS | `agenda-ics.js`, `painel/lib/agenda-links.js`, `gerar-segredos-agenda.js` | `agenda-ics` |
| PC | `temas.js`, identidade e `/link` em `server.js`, `mensagens.js`, `_template` | `xss-pagina`, `xss-navegador` |
| CA | `pedido.js`, `pedidos-store.js`, `provisionar.js`, `agendas.js`, `compartilhar-admin.js`, `cadastro.js` | `seguranca`, `acesso` (parcial) |
| PL | `clientes.js`, `env.js`, `criar.js`, `aplicar.js`, `pausar.js`, `deletar.js`, `acesso.js`, `cloudflare.js`, `tokens-webhook.js`, `public/app.js` | `acesso`, `ambiente-docker`, `tokens-webhook*` |
| AL | `pausas.js` | `pausas` |
| MF | `metricas.js`, `coletor.js`, `metricas-comum.js`, `metricas.html`, `salao.html` | `metricas`, `coletor` |
| PD | Dockerfiles, compose, `cloudflared_config.yml`, scripts, regras do Git | nenhum |

## 10. O que a matriz mostra

1. 🟢 **Cobertura total por arquivo.** Todo arquivo de produto pertence a pelo menos uma funcionalidade.
2. 🟡 **Cobertura menor por desenho.** HTML e CSS (8 arquivos) foram descritos pelo que **fazem**, e não por como **parecem**. Uma reconstrução fiel do visual precisa de captura de telas, que o agente `reversa-visor` pode fazer quando houver a página aberta.
3. 🟢 **Maior risco:** funcionalidades **sem teste nenhum**: AG (`avisos-a-gestao`) e PD (`provisionamento-e-deploy`); e, no painel, quase tudo de PL e de CA que toca Docker, Cloudflare e agendas.
4. 🟡 **Um arquivo, muitas specs.** As duas `server.js` carregam cinco funcionalidades cada. Se um dia forem divididas, as specs já dizem como.
5. 🟢 **Nada ficou de fora**, mas há **conhecimento fora do código** que a matriz não alcança: o servidor (que salões existem, rotas do túnel, cópias dos scripts, versão do Compose) e o site do cadastro (outro repositório). Essas dúvidas estão nas lacunas de cada funcionalidade.
