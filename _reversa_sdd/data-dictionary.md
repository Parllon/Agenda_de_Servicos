# Dicionário de dados — SlotMe

> Gerado pelo Reversa Arqueólogo.
> Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.

## SQLite do cliente (`/data/agendamentos.db`)

🟢 Definido em `app/db.js`, em modo WAL. Não há chaves estrangeiras declaradas. Colunas marcadas com † são acrescentadas por migração no próprio código.

### `profissionais`

| Campo | Tipo | Obrigatório | Padrão | Descrição |
|---|---|---|---|---|
| `id` | INTEGER PK | sim | do seed | `id` da ficha ou posição na lista |
| `nome` | TEXT | sim | — | nome exibido |
| `calendar_id` | TEXT | sim | — | agenda Google |
| `subject_email` | TEXT | não | NULL | previsto para Domain-Wide Delegation |
| `foto_url` † | TEXT | não | NULL | URL ou caminho público da foto |
| `telegram_chat_id` † | TEXT | não | NULL | aviso individual |

### `servicos`

| Campo | Tipo | Obrigatório | Padrão | Descrição |
|---|---|---|---|---|
| `id` | INTEGER PK | sim | gerado | pode mudar a cada seed |
| `nome` | TEXT | sim | — | nome do serviço |
| `duracao_min` | INTEGER | sim | — | duração em minutos |
| `valor` | REAL | sim | — | preço em reais |
| `profissional_id` † | INTEGER | não | NULL | dono do serviço |

### `agendamentos`

| Campo | Tipo | Obrigatório | Padrão | Descrição |
|---|---|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | sim | gerado | |
| `google_event_id` | TEXT | não | NULL | evento na agenda da profissional |
| `google_event_id_central` † | TEXT | não | NULL | cópia na agenda central |
| `profissional_id` | INTEGER | não | NULL | referência lógica |
| `servico_nome` | TEXT | não | NULL | cópia do texto enviado |
| `cliente_nome` | TEXT | não | NULL | |
| `cliente_telefone` | TEXT | não | NULL | só dígitos, com `55` |
| `inicio` | TEXT | sim | — | ISO 8601, como recebido |
| `fim` | TEXT | sim | — | ISO 8601, como recebido |
| `status` | TEXT | não | `confirmado` | `confirmado` ou `cancelado` |
| `lembrete_enviado` | INTEGER | não | 0 | lembrete antes do horário |
| `lembrete_vespera_enviado` † | INTEGER | não | 0 | lembrete da véspera |
| `criado_em` | TEXT | não | `datetime('now')` | UTC |

🟢 Índices: `idx_ag_lembrete (status, lembrete_enviado, inicio)` e `idx_ag_telefone (cliente_telefone, status, inicio)`.
🟢 Não há coluna de valor nem estado para atendimento concluído.

### `eventos`

| Campo | Tipo | Obrigatório | Padrão |
|---|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | sim | gerado |
| `sessao_id` | TEXT | sim | — |
| `tipo` | TEXT | sim | — |
| `criado_em` | TEXT | não | `datetime('now')`, UTC |

🟢 Índice: `idx_evt_tipo (tipo, criado_em)`.

## Ficha do cliente (`dados.json`)

🟢 Referência: `clientes/_template/dados.json`. A coluna "Lido por" cobre o que foi analisado até agora (`server.js` e `seed.js`).

### `negocio`

| Campo | Lido por | Uso |
|---|---|---|
| `nome`, `subtitulo`, `cidade` | server | identidade da página |
| `telefone`, `whatsapp_contato` | server | link `wa.me` e reconhecimento do dono |
| `og_imagem` | server | imagem de prévia; URL `http...` ou caminho começado por `/` |
| `permitir_dois_servicos` | server | só o booleano `true` liga |
| `tema_custom` | server | `cor_primaria`, `cor_destaque`, `modo` |
| `telegram_chat_id` | server | recebe todos os avisos |
| `whatsapp_aviso` | server | destino do aviso à dona |
| `calendar_central` | server | agenda da cópia |
| `email_dono` | server | escolhe a mensagem de boas-vindas |
| `rede_social` | — | 🟢 gravado pelo cadastro e pelo assistente; nenhum código o lê |

### `profissionais[]`

| Campo | Lido por | Uso |
|---|---|---|
| `id` | seed | opcional |
| `nome`, `calendar_id` | seed | exigidos pelo banco |
| `subject_email`, `foto_url`, `telegram_chat_id` | seed | opcionais |
| `servicos[]` | seed | `nome`, `duracao_min`, `valor` |
| `email` | painel | 🟢 não vai para o banco; `agendas.js` compartilha a agenda com ele |
| `pausa` | painel | 🟢 almoço: ver abaixo |

🟢 A seção `mensagens` está em "Objetos das notificações".

## Objetos trocados com o navegador

**Horário:** `{ inicio: string ISO, fim: string ISO, label: "HH:MM" }`

**Pedido de agendamento (`POST /agendamento`):**

| Campo | Obrigatório | Validação no servidor |
|---|---|---|
| `profissionalId` | sim | precisa existir |
| `clienteNome` | sim | duas palavras ou mais |
| `clienteTelefone` | sim | `^55\d{10,11}$` |
| `inicio` | sim | janela e antecedência |
| `fim` | sim | só presença; participa do freebusy |
| `servicoNome` | não | nenhuma |
| `valor` | não | nenhuma; vira 0 se ausente |
| `sessaoId` | não | nenhuma |

**Evento de funil (`POST /evento`):** `{ sessaoId, tipo }`, com `tipo` em lista fechada.

## Objetos do WhatsApp (módulo `motor-whatsapp`)

🟢 Nenhuma tabela nova. O módulo lê `agendamentos` e `profissionais` e altera só `agendamentos.status`.

**Evento recebido do WAHA** (somente os campos que o código lê):

| Campo | Tipo | Uso |
|---|---|---|
| `event` | string | só `message` é processado |
| `payload.from` | string | `…@c.us` ou `…@lid` |
| `payload.body` | string | texto da mensagem |
| `payload.fromMe` | booleano | mensagem própria é ignorada |

**Envio ao WAHA (`POST /api/sendText`):** `{ chatId, text, session }`, com o cabeçalho `X-Api-Key`.

**Opções de `enviarWhatsapp`:** `imediato`, `respeitarHorario`, `instancia`, `semPrefixo`.

**Resultado do envio:** `{ ok: true, data }`, `{ ok: false, error }`, `{ ok: false, desativado: true }` ou `{ ok: false, adiado: true }`.

**Resposta de `/webhook-whatsapp/pendentes`:** `{ salao, contato, horarios: [{ inicio, servico }] }`.

**Pedido de `/webhook-whatsapp/ambiguo`:** `{ from, itens: [{ salao, contato, inicio, servico }] }`.

**Alvo do distribuidor:** `{ slug, host, porta, token }`, montado a partir de `CLIENTE`, `WHATSAPP_MODE` e `WEBHOOK_TOKEN` do `.env`.

**Campos da ficha usados aqui:** `negocio.email_dono` escolhe o texto de boas-vindas (iCloud ou Google); `whatsapp_aviso`, `whatsapp_contato` e `telefone` reconhecem o dono; `whatsapp_contato` ou `telefone` formam o link de contato da lista.

## Objetos das notificações (módulo `motor-notificacoes`)

🟢 Nenhuma tabela nova. O cron lê `agendamentos` e altera `lembrete_enviado` e `lembrete_vespera_enviado` (0 → 1 após envio com sucesso). Não há registro de tentativa, erro ou horário do envio.

**Seção `mensagens` do `dados.json`:** objeto opcional. Cada chave é um tipo, e o valor é um texto ou uma lista de textos. Chave desconhecida é ignorada.

| Chave | Marcadores preenchidos |
|---|---|
| `confirmacao` | `{nome}` `{servico}` `{profissional}` `{data}` `{hora}` |
| `vespera`, `lembrete1h` | `{nome}` `{servico}` `{hora}` |
| `reagendar` | `{nome}` `{link}` |
| `confirmado`, `cancelado` | `{nome}` |
| `boas_vindas_google`, `boas_vindas_iphone` | `{negocio}` `{link_pagina}` `{link_agenda}` `{email}` |

**Item do lote do cron:** `{ _id, telefone, mensagem }`.

**Dados de `montarAviso`:** `{ cliente, servico, profissional, data, hora, telefone? }`, com tipo `novo`, `remarcar` ou `cancelado`.

**Envio ao Telegram:** `POST https://api.telegram.org/bot<token>/sendMessage` com `{ chat_id, text, parse_mode: "HTML" }`.

**Campos da ficha usados aqui:** `negocio.nome`, `whatsapp_contato` e `telefone` formam o rodapé; `negocio.telegram_chat_id`, `negocio.whatsapp_aviso` e `profissionais[].telegram_chat_id` definem os destinos dos avisos.

## Agenda por assinatura (módulo `motor-agenda-ics`)

🟢 Nada é gravado. O token é calculado a cada pedido.

| Objeto | Campos |
|---|---|
| Resultado do token | `{ alvo: "todos" }` ou `{ alvo: "prof", id }` |
| Evento do calendário | `{ id, titulo, descricao, inicio, fim, diaInteiro }` |
| Links no painel | `{ ativo, dono, profissionais: [{ id, nome, url }] }` |
| Cache em memória | por `calendarId`: `{ em, eventos }`, 5 minutos |

## Estado da página (módulo `motor-interface`)

| Campo | Conteúdo |
|---|---|
| `passo` | 1 a 5 |
| `profissional` | `{ id, nome, foto_url }` |
| `servicos` | até dois `{ id, nome, duracao_min, valor }` |
| `data`, `horario` | dia `AAAA-MM-DD` e `{ inicio, fim, label }` |
| `nome`, `telefone` | texto; telefone só com dígitos, sem `55` |
| `diasDisponiveis` | nulo, `"loading"` ou conjunto de dias |

🟢 `window.__CFG`: rótulos do tema e `permitirDoisServicos`. `sessionStorage.slotme_sid`: identificação da visita.

**`negocio.tema_custom`:** `{ cor_primaria: "#RRGGBB", cor_destaque: "#RRGGBB" ou "", modo: "claro" ou "escuro" }`.

## Almoço (`profissionais[].pausa`)

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `inicio` | `HH:MM` | sim | início |
| `fim` | `HH:MM` | sim | depois do início |
| `evento_id` | texto | não | série "Almoço" na agenda Google; preenchido na sincronização |

🟢 O evento leva `extendedProperties.private.slotme = "pausa"`.

## Registro de pedido (`painel/pedidos/<protocolo>.json`)

| Campo | Tipo | Descrição |
|---|---|---|
| `protocolo` | `SLT-XXXXXX` | chave e nome do arquivo |
| `status` | texto | `recebido`, `aguardando`, `provisionando`, `pronto`, `erro` |
| `slug`, `url`, `porta` | texto, texto, número | destino; o slug pode mudar na fase `config` |
| `contato` | objeto | `nome`, `email` (minúsculo), `whatsapp` |
| `fases` | objeto | `config`, `google`, `almoco`, `fotos`, `docker`, `dns`: `ok` ou `falhou` |
| `avisos` | lista de textos | o que não coube no modelo |
| `erro` | texto ou nulo | até 2000 caracteres |
| `criado_em`, `atualizado_em`, `trial_ate` | ISO | o teste dura 30 dias |
| `pedido` | objeto | o recebido, com as fotos trocadas por `"recebida"` ou nulo |
| `chave_status` | 32 hex | libera o link da agenda no status |
| `log_docker` | texto | últimos 4000 caracteres |

🟢 Fotos aguardam em `painel/pedidos/fotos/<protocolo>-<n>.jpg` e saem depois de copiadas.

## Pedido recebido do site

| Campo | Conteúdo |
|---|---|
| `versao`, `protocolo` | 1 ou 2; `SLT-XXXXXX` |
| `consentimentos` | `termo_teste`, `lgpd` |
| `contato` | `nome`, `whatsapp`, `email_google` |
| `negocio` | `nome`, `cidade`, `bairro`, `instagram`, `especialidade_rotulo` |
| `servicos[]` | `nome`, `duracao_min`, `valor` |
| `profissionais[]` | `nome`, `email`, `servicos` (nomes), `horario_diferente`, `pausa`, `foto` |
| `horarios` | `semana[7]` com `dia`, `aberto`, `abre`, `fecha`; `pausa`; `pausa_por_profissional` |
| `visual` | `tema`, `tema_sugerido`, `tema_custom`, `perfil` |
| `avisos_whatsapp` | `ativo`, `numero` |
| `observacoes` | até 1000 caracteres |

🟢 `bairro` e `observacoes` não vão para a ficha.

## SQLite do painel (`metricas.db`)

### `lp_eventos`

| Campo | Tipo | Obrigatório | Padrão |
|---|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | sim | gerado |
| `slug` | TEXT | sim | — |
| `sessao_id` | TEXT | sim | — |
| `tipo` | TEXT | sim | — |
| `criado_em` | TEXT | não | `datetime('now')`, UTC |
| `utm_source` †, `utm_medium` †, `utm_campaign` † | TEXT | sim | vazio |

🟢 Índice: `idx_lp_slug_tipo (slug, tipo, criado_em)`. † acrescentadas por migração.

## Respostas de métricas

| Rota | Formato |
|---|---|
| `/api/metricas` | `{ clientes: { slug: { nome, lp, funil, agendamentosConfirmados, agendamentosCancelados, porDia, ultimoAgendamento } }, site: { slug: { visitas, cliques, funil, erros_envio, por_origem } } }` |
| `/api/metricas/salao/:slug` | `{ ficha: { nome, profissionais, whatsapp, url, expedienteInicio, expedienteFim, folgas }, metricas: { …, periodo, servicos, profissionais, calor } }` |

## Variáveis de ambiente que o molde não traz

| Variável | Quem grava | Lida por |
|---|---|---|
| `AGENDA_ICS_SEGREDO` | `criar.js`, `gerar-segredos-agenda.js` | motor e painel |
| `CADASTRO_PROTOCOLO` | `provisionar.js`, `gerar-segredos-agenda.js` | motor |
| `BLOQUEAR_DIA_ATUAL` | só à mão (ver PC-04) | motor |
| `CALENDAR_CENTRAL`, `TELEGRAM_CHAT_SALAO`, `WHATSAPP_AVISO_SALAO` | à mão | motor |
