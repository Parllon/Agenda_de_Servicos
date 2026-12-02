# Análise de código — SlotMe

> Gerado pelo Reversa Arqueólogo, um módulo por vez.
> Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA, precisa de validação humana.
> Análise estática: nada foi executado e nada foi conferido no servidor.
> Dados: `data-dictionary.md`. Fluxogramas: `flowcharts/`.

---

## Módulo 1 — `motor-agendamento`

> **Atualização de 2026-11-29:** a análise deste módulo foi feita antes dos PRs #1 e #2. As referências de linha do `server.js` podem estar deslocadas (por exemplo, o limite do corpo passou de `:46` para `:48`, e o arquivo de 915 para 974 linhas). Só o MA-01, a seção 1.10 e a seção 1.11 foram revistos; o restante do módulo não foi refeito.

Calcula os horários livres, cria o agendamento no Google Calendar e no SQLite e carrega a ficha do cliente no banco.

| Arquivo | Linhas | Papel |
|---|---|---|
| `app/server.js` | 915 | API e página. Neste módulo: boot, rotas de consulta, `POST /agendamento` e `POST /evento` |
| `app/utils.js` | 57 | geração da grade de horários (função pura) |
| `app/google.js` | 34 | cliente do Google Calendar |
| `app/db.js` | 93 | esquema e migrações do SQLite |
| `app/seed.js` | 58 | carga de `dados.json` no banco |

As rotas de webhook, agenda por assinatura e boas-vindas também ficam em `server.js`. Elas são analisadas nos módulos `motor-whatsapp` e `motor-agenda-ics`.

### 1.1 Inicialização (`server.js`)

1. 🟢 Aplica Helmet sem CSP (`:26-31`), CORS pela lista `CORS_ORIGIN`, liberando qualquer origem se ela estiver vazia (`:36-44`), e limite de 10 KB no corpo (`:46`).
2. 🟢 Lê a seção `negocio` do `dados.json`. Se a leitura falhar, só registra aviso e segue (`:51-59`).
3. 🟢 Resolve o tema: `TEMA=custom` com `tema_custom.cor_primaria` gera a paleta; senão usa o preset de `TEMA`, com `tema_1` como padrão (`:65-73`).
4. 🟢 Identidade: `dados.json`, depois `.env`, depois um valor fixo no código (`:76-80`).
5. 🟢 Monta o HTML da página uma única vez (`:125-144`).

🟢 `negocio`, tema e variáveis de ambiente ficam em memória até o processo reiniciar. Profissionais e serviços são lidos do banco a cada requisição.

🟢 `google.js` lê o arquivo de credenciais quando é carregado (`:5-7`). Sem o arquivo, o servidor não sobe.

### 1.2 Funções principais

| Função | Local | Entrada | Retorno |
|---|---|---|---|
| `gerarSlotsDoDia` | `utils.js:21` | data, duração, blocos ocupados, agora, configuração | lista de `{inicio, fim, label}` |
| `getCalendarClient` | `google.js:20` | `subject` opcional | cliente Calendar, guardado em cache por `subject` |
| `inicioHojeSP` | `server.js:257` | — | 00:00 de hoje no fuso configurado |
| `paginaInicial` | `server.js:126` | — | HTML com tema e textos |
| `avisarGestao` | `server.js:103` | chats, tipo, dados | nada; dispara sem esperar resposta |

🟢 `getCalendarClient` é sempre chamada sem argumento nas rotas. A coluna `subject_email` é gravada pelo seed, mas o agendamento não a usa.

### 1.3 Algoritmo de horários livres (`utils.js:21-55`)

1. Calcula o primeiro início permitido: agora + antecedência mínima.
2. Coloca um cursor no início do expediente.
3. Enquanto o cursor for menor que o fim do expediente, o candidato vai de `cursor` até `cursor + duração`.
4. O candidato entra na lista se terminar dentro do expediente, não cruzar bloco ocupado e começar no primeiro início permitido ou depois.
5. O cursor avança `SLOT_STEP_MIN`.

🟢 Há colisão quando `inicio < ocupado.fim && fim > ocupado.inicio`. Horários que só se encostam não colidem.

🟢 O passo da grade é independente da duração. Um serviço de 90 minutos pode começar de 30 em 30 minutos.

### 1.4 Consultas de disponibilidade

| Etapa | `/horarios-disponiveis` (`:295`) | `/dias-disponiveis` (`:361`) |
|---|---|---|
| Parâmetros obrigatórios | `profissionalId`, `data` | `profissionalId`, `inicio`, `fim` |
| Duração | `duracaoMin`, padrão 40, enviada pelo navegador | igual |
| Fora da janela | lista vazia com `motivo` | corta o intervalo para caber na janela |
| Folga | lista vazia com `motivo` | pula o dia |
| Bloqueio do dia atual | lista vazia com `motivo` | pula o dia |
| Consulta ao Google | um freebusy do dia | um freebusy do período inteiro |
| Erro | 500 | 500 |

🟢 A janela vai de hoje até hoje + `JANELA_DIAS`.

🟢 A disponibilidade vem somente do freebusy da agenda da profissional escolhida. A tabela `agendamentos` não é consultada. A agenda central também não bloqueia horários.

### 1.5 Criação do agendamento (`POST /agendamento`, `:418-556`)

Validações, nesta ordem:

| # | Regra | Resposta |
|---|---|---|
| 1 | 🟢 Limite de 5 requisições por IP a cada 15 minutos | 429 |
| 2 | 🟢 `profissionalId`, `clienteNome`, `clienteTelefone`, `inicio` e `fim` presentes | 400 |
| 3 | 🟢 Nome com pelo menos duas palavras | 400 |
| 4 | 🟢 Telefone no formato `55` + 10 ou 11 dígitos | 400 |
| 5 | 🟢 `inicio` de hoje até o fim do dia hoje + `JANELA_DIAS` | 400 |
| 6 | 🟢 `inicio` respeita a antecedência mínima | 400 |
| 7 | 🟢 Profissional existe | 404 |
| 8 | 🟢 Intervalo `inicio`–`fim` livre no freebusy | 409 |

Efeitos, nesta ordem:

1. 🟢 Cria o evento na agenda da profissional.
2. 🟢 Se houver agenda central diferente dela, cria a cópia. Falha na cópia só gera log.
3. 🟢 Grava em `agendamentos` com status `confirmado`.
4. 🟢 Envia a confirmação por WhatsApp sem esperar o resultado.
5. 🟢 Avisa a gestão por Telegram e, se configurado, por WhatsApp, também sem esperar.
6. 🟢 Com `sessaoId`, registra o evento `agendamento_criado`.
7. 🟢 Responde 201 com o `eventId`.

🟢 O valor do serviço não é gravado no banco. Ele aparece só na descrição do evento do Google.

### 1.6 Funil de eventos (`POST /evento`, `:889-907`)

🟢 Aceita seis tipos: `pagina_vista`, `profissional_selecionado`, `servico_selecionado`, `horario_selecionado`, `dados_preenchidos` e `agendamento_criado`. Limite de 60 por minuto por IP. Falha de gravação não vira erro para o navegador.

### 1.7 Carga da ficha (`seed.js`)

1. 🟢 Exige `CAMINHO_DADOS_JSON`, arquivo existente, JSON válido e ao menos um profissional.
2. 🟢 Apaga todas as linhas de `profissionais` e `servicos`.
3. 🟢 Insere cada profissional com `id = p.id` ou, sem ele, a posição na lista mais 1.
4. 🟢 Insere os serviços de cada um. Os IDs dos serviços são gerados pelo banco.

🟢 `agendamentos` e `eventos` não são tocados.

### 1.8 Parâmetros do ambiente

| Variável | Padrão no código | Efeito |
|---|---|---|
| `TIMEZONE` | `America/Sao_Paulo` | fuso de formatação e do Google |
| `TIMEZONE_OFFSET` | `-03:00` | deslocamento fixo (sem horário de verão) |
| `EXPEDIENTE_INICIO` / `EXPEDIENTE_FIM` | 9 / 19 | horas inteiras, iguais para todos os profissionais |
| `SLOT_STEP_MIN` | 30 | passo da grade |
| `ANTECEDENCIA_AGENDAMENTO_MIN` | 120 | antecedência para marcar |
| `BLOQUEAR_DIA_ATUAL` | desligado | só `true` liga |
| `FOLGAS` | `0` (domingo) | dias da semana fechados; vazio abre todos |
| `JANELA_DIAS` | 30 | dias à frente |
| `LANDING_URL` | `http://localhost:8090` | links enviados |
| `CALENDAR_CENTRAL` | vazio | segunda cópia do evento; `negocio.calendar_central` tem prioridade |

🟢 `negocio.permitir_dois_servicos` libera até dois serviços. O navegador soma nomes, durações e valores e envia como um serviço só (`app/public/app.js:60-68`).

### 1.9 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| MA-01 | ✅ **Corrigido** (era Alta) | 🟢 | **Corrigido pelos PRs #1 e #2, publicados em 2026-11-29:** a busca agora está em `app/pendentes.js:6-15`, considera só horários que ainda não terminaram, em ordem de início, e "2"/"3" não cancelam quando há mais de um pendente (ver módulo 2). Texto original, mantido como histórico: **A resposta pelo WhatsApp pode agir no agendamento errado.** A busca em `server.js:753-758` pega o agendamento `confirmado` mais antigo do telefone, sem exigir data futura. Só o próprio webhook muda status, então horários passados continuam `confirmado`. Para quem já teve um horário não cancelado, "2" ou "3" tende a atingir o antigo: o código apaga o evento passado, avisa o salão e responde que cancelou, e o horário futuro continua marcado. |
| MA-02 | Alta | 🟢 | `POST /agendamento` confia no navegador para `fim`, `servicoNome` e `valor`. Não confere se o serviço existe, se é daquele profissional, se `fim` corresponde à duração, nem expediente, folga, bloqueio do dia atual ou grade. Uma requisição montada à mão pode marcar num domingo ou de madrugada, com outro preço, desde que passe pela janela, pela antecedência e pelo freebusy. As consultas também aceitam a duração enviada pelo navegador. |
| MA-03 | Média | 🟢 código / 🟡 ocorrência | Duas requisições simultâneas podem passar pelo freebusy antes de qualquer uma criar o evento. Não há trava nem restrição no banco, então dois agendamentos no mesmo horário são possíveis. |
| MA-04 | Média | 🟢 código / 🟡 resposta do Google | O código lê só `busy` e ignora um eventual campo `errors` do freebusy. Uma agenda sem acesso tende a aparecer livre, e a falha surge só na confirmação. Isso combina com o comportamento descrito no `CLAUDE.md` para `calendar_id` inválido. |
| MA-05 | Média | 🟢 código / 🟡 efeito | `/horarios-disponiveis` monta o dia sem `OFFSET` (`:332-333`). O Dockerfile do motor não define `TZ`, e o molde do `.env` também não. Com o container em UTC, a consulta termina às 20:59 de São Paulo. Se o expediente passar das 21h, horários ocupados depois disso podem aparecer livres; a confirmação os recusa com 409. `/dias-disponiveis` usa o deslocamento. |
| MA-06 | Média | 🟢 | O seed apaga e reinsere sem transação. Se uma inserção falhar no meio (ID repetido ou campo obrigatório ausente), o banco fica com a ficha incompleta. |
| MA-07 | Média | 🟡 | Sem `id` na ficha, o ID depende da posição na lista. Remover ou reordenar profissionais faria agendamentos antigos apontarem para outra pessoa. No cancelamento, o código procuraria o evento na agenda errada, e como 404 conta como sucesso (`:821-825`), o evento original ficaria na agenda. Falta conferir em `painel-clientes` se o painel preserva os IDs. |
| MA-08 | Baixa | 🟢 | Se o evento for criado no Google e a gravação no banco falhar, a resposta é 500 e o evento permanece, sem lembrete nem cancelamento por WhatsApp. |
| MA-09 | Baixa | 🟢 | A página usa 30 dias fixos (`app/public/app.js:400`). Um `JANELA_DIAS` maior no servidor não aparece no calendário. |
| MA-10 | Baixa | 🟢 | `SLOT_STEP_MIN=0` prende a geração de horários num laço sem fim. Não há validação do valor. |
| MA-11 | Baixa | 🟢 | `/evento` aceita `agendamento_criado` vindo do navegador, embora o comentário em `:542` trate o registro do servidor como a fonte de verdade. `sessaoId` não tem validação de tipo nem de tamanho próprio, além do limite de 10 KB do corpo. |
| MA-12 | A avaliar | 🟢 sem escape / 🔴 risco | Nome, subtítulo e cidade entram no HTML de `/` e `/link` sem escape (`:133-135`, `:157-174`). Falta conferir em `painel-cadastro-automatico` o quanto o cadastro público valida esses campos. |

### 1.10 Cobertura de testes

🟢 `slots.test.js` cobre grade, colisão e antecedência. `api.test.js` cobre listagens, validações básicas, sucesso e conflito.

🟢 Nesses dois arquivos não há teste de folga, bloqueio do dia atual, `/dias-disponiveis`, agenda central, seed, `/evento` ou dos casos MA-02 a MA-07.

🔴 Os testes não foram executados na análise original. Em 2026-11-29, já com os PRs #1 e #2, a suíte inteira do motor passou (136 de 136). Isso não acrescenta cobertura aos casos MA-02 a MA-07.

### 1.11 Questões levadas ao módulo `motor-whatsapp` (revistas em 2026-11-29)

| Questão original | Situação |
|---|---|
| O distribuidor repassava sem `token` | ✅ Resolvida: envia o cabeçalho `X-Webhook-Token` (`webhook-dispatcher.js:89`). |
| Sem `WEBHOOK_TOKEN`, a rota não autenticava; o molde não trazia a variável | ✅ Resolvida: sem token a rota recusa com 403 (`server.js:687-699`) e o molde traz a variável. Em 2026-11-29, os 7 salões responderam 403 sem token pela rede local. |
| Caminho do webhook do WAHA no servidor | 🟡 Segundo o relato do Claude do servidor em 2026-11-29, aponta para `webhook-dispatcher:3000/webhook-whatsapp`. |
| Busca por telefone exata, sem tratar o nono dígito | Continua. Ver WA-01. |

---

## Módulo 2 — `motor-whatsapp`

> Analisado em 2026-11-29, já com os PRs #1 e #2. Análise do código; nada foi enviado nem recebido durante a análise.

Envia as mensagens, recebe as respostas dos clientes e, no número central, distribui cada mensagem entre os salões.

| Arquivo | Linhas | Papel |
|---|---|---|
| `app/whatsapp.js` | 225 | envio, com pausas e fila |
| `app/webhook-dispatcher.js` | 223 | distribuidor do número central (processo próprio) |
| `app/pendentes.js` | 34 | horários que uma resposta pode cancelar e texto da lista |
| `app/server.js` `:105-115`, `:645-946` | — | avisos à dona, boas-vindas, senha e rotas do webhook |

Os textos das mensagens (`mensagens.js`) e o cron (`cron-lembretes.js`) ficam no módulo `motor-notificacoes`.

### 2.1 Caminho de uma resposta

🟢 WAHA → `webhook-dispatcher` → `POST /webhook-whatsapp` de **todos** os salões em modo `central` → cada salão procura o telefone no próprio banco → só quem tem horário pendente age.

🟡 O apontamento do WAHA para o distribuidor é configuração do servidor, fora do repositório.

### 2.2 Funções principais

| Função | Local | Entrada | Retorno |
|---|---|---|---|
| `enviarWhatsapp` | `whatsapp.js:153` | telefone, texto, opções | `{ok:true,data}` ou `{ok:false,…}` |
| `enviarWhatsappLote` | `whatsapp.js:204` | lista de `{telefone,mensagem}` | um resultado por item |
| `enfileirar` | `whatsapp.js:75` | tarefa | promessa da tarefa, em série |
| `_postEnvio` | `whatsapp.js:108` | telefone, texto | resposta do provedor; lança em erro |
| `listarPendentes` | `pendentes.js:6` | banco, telefone | linhas de `agendamentos` |
| `montarAvisoAmbiguo` | `pendentes.js:19` | itens, fuso | texto |
| `exigirTokenWebhook` | `server.js:692` | requisição | segue ou 403 |
| `resolverTelefone` | `server.js:704` | `from` do WAHA | número ou `null` |
| `ehMensagemDoDono` | `server.js:663` | telefone, texto | booleano |
| `alvosCentral` | `webhook-dispatcher.js:64` | pasta de clientes | `{slug,host,porta,token}[]` |
| `tratarWebhook` | `webhook-dispatcher.js:169` | corpo cru, alvos | nada |

### 2.3 Envio (`whatsapp.js`)

1. 🟢 Com `WHATSAPP_MODE=desativado`, não envia e devolve `{ok:false, desativado:true}`.
2. 🟢 Com `respeitarHorario` e fora da janela, devolve `adiado`. Nenhum chamador do motor passa essa opção.
3. 🟢 Aplica o prefixo `[salão]` se ligado, salvo com `semPrefixo`.
4. 🟢 Entra na fila do processo. Antes de cada envio há pausa aleatória (3 a 12 s por padrão). No modo central, `imediato` é ignorado.
5. 🟢 Em modo central com `WAHA_URL`, chama `POST {WAHA_URL}/api/sendText` com `chatId = <telefone>@c.us`. Senão, usa Evolution ou Z-API conforme `WHATSAPP_PROVIDER`.
6. 🟢 Tempo limite de 15 s. Erro é registrado no log e vira `{ok:false}`; a função não rejeita e não tenta de novo.

🟢 O lote envia um por vez e espera de 30 a 120 s entre os itens.

🟢 `dentroDoHorario` usa a hora local do processo (8 às 21 por padrão). O Dockerfile do motor e o molde não definem `TZ`. O uso fica no cron, a analisar em `motor-notificacoes`.

### 2.4 Senha do webhook (`server.js:687-699`)

🟢 Aceita o cabeçalho `X-Webhook-Token` ou `?token=`. Compara com `timingSafeEqual`. Sem `WEBHOOK_TOKEN` configurado, recusa tudo e avisa no boot (exceto no modo `desativado`). Vale para as três rotas do webhook.

### 2.5 Identificação do remetente

| `from` | Tratamento |
|---|---|
| `…@c.us` | usa o que vem antes do `@` |
| `…@lid` | consulta `GET /api/{sessão}/contacts/{lid}` no WAHA e usa o `id` devolvido |
| outro (grupo etc.) | ignora |

🟢 A consulta não define tempo limite próprio, não confere o status HTTP e não confere se o `id` devolvido é um telefone.

### 2.6 `POST /webhook-whatsapp`

🟢 Responde 200 antes de processar. Depois, nesta ordem:

1. Ignora evento diferente de `message` e mensagem própria (`fromMe`).
2. Resolve o telefone.
3. Se for mensagem do dono (o texto contém `CADASTRO_PROTOCOLO`, ou o número é um dos números do salão e o texto tem "ativar" ou "agenda"), envia as boas-vindas com o link da página e o da agenda.
4. Ignora texto diferente de `1`, `2` ou `3`.
5. Busca os pendentes. Sem nenhum: no central, silêncio; no próprio, responde que não encontrou.
6. Com mais de um pendente e resposta `2` ou `3`: não cancela e envia a lista.
7. Age sobre o de início mais próximo.

| Resposta | Banco | Google | Aviso à gestão | Mensagem ao cliente |
|---|---|---|---|---|
| `1` | grava `confirmado`, que já era o valor | nada | nenhum | `confirmado` |
| `2` | `cancelado` | apaga o evento e a cópia central | `remarcar` | `reagendar`, com o link |
| `3` | `cancelado` | apaga o evento e a cópia central | `cancelado` | `cancelado` |

🟢 O cancelamento só grava no banco depois de apagar no Google. Resposta 404 ou 410 conta como sucesso. Outro erro mantém o horário e pede para falar com o salão.

### 2.7 Rotas usadas pelo distribuidor

| Rota | Entrada | Saída |
|---|---|---|
| `POST /webhook-whatsapp/pendentes` | `{from}` | 200 `{salao, contato, horarios:[{inicio, servico}]}`; 502 se não identificar o remetente; 500 em erro |
| `POST /webhook-whatsapp/ambiguo` | `{from, itens}` | espera o envio: 200, ou 502 se falhar; 400 sem itens; 500 em erro |

### 2.8 Distribuidor (`webhook-dispatcher.js`)

1. 🟢 Aceita `POST /webhook-whatsapp` (até cerca de 1 MB), responde 200 na hora e processa depois. Qualquer `GET` serve de verificação de saúde.
2. 🟢 A cada mensagem, lê `clientes/*/.env` e escolhe os de `WHATSAPP_MODE=central`, ignorando `_template`. O host é `<CLIENTE>-app`.
3. 🟢 Mensagem recebida cujo texto é `2` ou `3`: consulta os pendentes em todos, em paralelo.
4. 🟢 Com dois ou mais no total: não repassa. Pede a um salão com horário que envie a lista, ordenada por início, e tenta o próximo se falhar.
5. 🟢 Nos demais casos, inclusive `1` e qualquer outro texto, repassa o corpo original a todos.
6. 🟢 Salão que não responde à consulta fica fora da contagem.
7. 🟢 Tempo limite: 8 s; 60 s para `/ambiguo`.

### 2.9 Parâmetros do ambiente

| Variável | Padrão no código | Efeito |
|---|---|---|
| `WHATSAPP_MODE` | `proprio` | `proprio`, `central` ou `desativado` (o molde usa `desativado`) |
| `WHATSAPP_PROVIDER` | `zapi` | `zapi` ou `evolution` (o molde usa `evolution`) |
| `WAHA_URL`, `WAHA_API_KEY`, `WAHA_SESSION` | vazio (consulta de `@lid`: `http://waha:3000`), vazio, `agendamento` | acesso ao WAHA |
| `WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN` | — | Evolution ou Z-API |
| `WHATSAPP_INSTANCE`, `_CENTRAL`, `_AVISOS` | — | instâncias |
| `WHATSAPP_PREFIXO_NOME`, `_LABEL` | desligado | prefixo com o nome do salão |
| `WEBHOOK_TOKEN` | vazio | senha das rotas do webhook |
| `CADASTRO_PROTOCOLO` | vazio | reconhece o "oi" do dono |
| `ENVIO_DELAY_MIN_MS` / `MAX` | 3000 / 12000 | pausa antes do envio |
| `ENVIO_DIGITANDO_MIN_MS` / `MAX` | 1500 / 4000 | "digitando" (Evolution) |
| `ENVIO_LOTE_MIN_MS` / `MAX` | 30000 / 120000 | intervalo no lote |
| `ENVIO_HORA_INICIO` / `FIM` | 8 / 21 | janela de `dentroDoHorario` |
| `DISPATCH_PORT`, `CLIENTES_DIR`, `ALVO_PORTA` | 3000, `/clientes`, 3000 | distribuidor |
| `DISPATCH_TIMEOUT_MS`, `DISPATCH_AVISO_TIMEOUT_MS` | 8000, 60000 | tempos limite |

### 2.10 Regras de negócio no código

- 🟢 "Pendente" é `confirmado` com `fim` no futuro; o atraso não impede responder durante o atendimento.
- 🟢 `2` e `3` fazem o mesmo nos dados; mudam as mensagens.
- 🟢 A resposta não depende de um lembrete anterior: um `2` ou `3` enviado a qualquer momento por quem tem um só pendente cancela sem pedir confirmação.
- 🟢 Na dúvida entre dois ou mais horários conhecidos, não cancela.
- 🟢 No central, salão sem horário daquele telefone não responde a `1`, `2` ou `3`.

### 2.11 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| WA-01 | **Alta** | 🟢 código / 🟡 frequência | **Resposta pode ser ignorada por causa do nono dígito.** `listarPendentes` compara o telefone exatamente. O próprio código registra que o WhatsApp às vezes entrega o número sem o 9 (`server.js:654`) e trata isso só para o dono (`mesmoNumero`). Se o agendamento foi gravado com o 9 e a resposta chegar sem ele, nada é encontrado: no central o cliente não recebe resposta e o horário continua marcado. Se dois salões tiverem o mesmo cliente gravado em formatos diferentes, a contagem vê um só e a trava de ambiguidade não atua. |
| WA-02 | Média | 🟢 | **Salão que não responde à consulta não é contado.** Se o cliente tem horário nele e em outro, o distribuidor vê um só e repassa a todos. Se o primeiro salão processar o repasse, os dois horários são cancelados. Escolha deliberada para um salão parado não travar os demais. O log registra `sem resposta à consulta`. |
| WA-03 | Média | 🟢 | **Todos os salões registram o telefone e o texto de toda mensagem.** O distribuidor repassa tudo ao número central, e cada salão grava no log `de <telefone> \| texto` antes de filtrar (`server.js:793`). Conversas de clientes de um salão ficam nos logs dos outros. Ponto de privacidade (LGPD). |
| WA-04 | Média | 🟢 | **Mensagem que falha ou está na fila pode se perder.** A fila fica em memória, sem nova tentativa nem registro do que faltou. Recriar o container descarta o que aguardava. A confirmação e as respostas só deixam rastro no log; os lembretes são analisados no próximo módulo. |
| WA-05 | Média | 🟢 código / 🟡 efeito | **A proteção contra rajada vale só dentro de cada processo.** Cada salão tem `app` e `cron`, com filas separadas, e todos usam o mesmo número central. Envios de processos diferentes podem sair juntos. |
| WA-06 | Baixa | 🟢 código / 🔴 no servidor | Pelo WAHA não há "digitando". E, se o `.env` mantiver `WHATSAPP_PROVIDER=evolution` (valor do molde), cada envio chama antes o endereço da Evolution, com o telefone e o token dela, esperando até 10 s; a falha é ignorada. |
| WA-07 | Baixa | 🟢 limite / 🟡 ocorrência | O salão limita o corpo a 10 KB (`server.js:48`) e o distribuidor aceita cerca de 1 MB. Um evento maior do WAHA seria recusado (413). No teste relatado, respostas simples funcionaram. O log do distribuidor mostraria `(413)`. |
| WA-08 | Baixa | 🟢 | Se o evento principal já não existir no Google (404 ou 410), o código marca como cancelado sem tentar apagar a cópia da agenda central (`server.js:844-888`). |
| WA-09 | Baixa | 🟢 | `1` não muda nenhum dado nem avisa o salão: não há registro de que o cliente confirmou. Com horários em dois salões, os dois respondem. |
| WA-10 | Baixa | 🟢 repositório / 🔴 servidor | O distribuidor não pede senha de quem chama e acrescenta a de cada salão. A proteção depende da rede: o compose não publica porta e o `cloudflared_config.yml` do repositório não aponta para ele. Qualquer container da `agenda-net` pode forjar uma resposta. |
| WA-11 | Baixa | 🟢 código / 🔴 geração | Quem enviar uma mensagem contendo o protocolo do cadastro recebe os links, inclusive o da agenda, seja qual for o número. O formato é `SLT-` mais 6 caracteres, e o painel o recebe pronto. O conteúdo da agenda será visto em `motor-agenda-ics`. |

**Menores:** token entre aspas no `.env` não seria entendido pelo distribuidor; um `@lid` devolvido pelo WAHA como `id` contaria como cliente sem horário; envio de `/ambiguo` com mais de 60 s pode fazer outro salão repetir a lista; `/ambiguo` envia o texto montado a partir dos itens recebidos, sem conferi-los contra o banco (exige o token); comentários de cabeçalho ainda citam Evolution (ver A7 em `inventory.md`).

### 2.12 Cobertura de testes

🟢 `webhook-auth`, `webhook-respostas`, `pendentes`, `dispatcher` e `contrato-distribuidor` (HTTP real com dois salões simulados) cobrem a senha, a escolha do horário, a trava de ambiguidade e o distribuidor. Em 2026-11-29 a suíte inteira do motor passou (136 de 136).

🟢 Não há teste de `whatsapp.js`: os testes do webhook o substituem por um simulado. Fila, pausas, escolha do provedor e chamada ao WAHA não são testadas.

### 2.13 Lacunas

- 🔴 Com que formato o WhatsApp entrega os números dos clientes reais (WA-01).
- 🔴 Valor de `WHATSAPP_PROVIDER` nos salões do servidor (WA-06).
- 🔴 Se o WAHA reenvia um evento quando o distribuidor está fora do ar.

---

## Módulo 3 — `motor-notificacoes`

> Analisado em 2026-11-29. Análise do código; o cron não foi executado e nada foi enviado.

Decide o que dizer e quando: textos das mensagens, lembretes agendados e avisos à gestão. O transporte do WhatsApp está no módulo 2.

| Arquivo | Linhas | Papel |
|---|---|---|
| `app/mensagens.js` | 215 | textos padrão, personalização por salão, rodapé |
| `app/cron-lembretes.js` | 117 | lembretes (container `<cliente>-cron`) |
| `app/telegram.js` | 70 | envio ao Telegram e texto dos avisos |
| `app/testar-vespera.js` | 69 | disparo manual da véspera |
| `app/server.js` `:92-115`, `:506-542`, `:670-678`, `:898-910` | — | quem chama os avisos |

### 3.1 Funções principais

| Função | Local | Entrada | Retorno |
|---|---|---|---|
| `montarMensagem` | `mensagens.js:201` | tipo, dados | texto; lança em tipo desconhecido |
| `rodapeContato` | `mensagens.js:171` | — | texto ou vazio |
| `processarLembretes` | `cron-lembretes.js:23` | — | nada |
| `processarVespera` | `cron-lembretes.js:64` | — | nada |
| `enviarTelegram` | `telegram.js:17` | chat, texto | nada; lança em erro HTTP |
| `notificar` | `telegram.js:33` | chats, texto | nada; não espera |
| `montarAviso` | `telegram.js:44` | tipo, dados | texto em HTML |
| `htmlParaWhatsapp` | `telegram.js:66` | HTML | texto com `*negrito*` |

### 3.2 Montagem das mensagens

1. 🟢 Há 8 tipos: `confirmacao`, `vespera`, `lembrete1h`, `reagendar`, `confirmado`, `cancelado`, `boas_vindas_google` e `boas_vindas_iphone`. Os seis primeiros têm 10 variações cada; as boas-vindas, uma.
2. 🟢 Na carga do processo, cada tipo usa a seção `mensagens` do `dados.json`, se for texto ou lista não vazia. Senão, o padrão. A substituição é por tipo, e a lista do salão troca a padrão inteira.
3. 🟢 A cada envio, sorteia uma variação e troca só os marcadores presentes nos dados recebidos.
4. 🟢 `confirmacao` e `vespera` ganham rodapé somente no modo central e com `whatsapp_contato` ou `telefone`. O link é `{LANDING_URL}/link`; sem `LANDING_URL`, é o `wa.me` direto.

🟢 Textos, nome e contato ficam em memória: mudar o `dados.json` exige reiniciar `app` e `cron`.

**Marcadores que cada envio realmente preenche:**

| Tipo | Preenchidos | Chamador |
|---|---|---|
| `confirmacao` | `nome`, `servico`, `profissional`, `data`, `hora` | `server.js:513` |
| `vespera`, `lembrete1h` | `nome`, `servico`, `hora` | `cron-lembretes.js` |
| `reagendar` | `nome`, `link` | `server.js:924` |
| `confirmado`, `cancelado` | `nome` | `server.js:915`, `:939` |
| `boas_vindas_*` | `negocio`, `link_pagina`, `link_agenda`, `email` | `server.js:672` |

### 3.3 Lembrete antes do horário (`cron-lembretes.js:23-61`)

1. 🟢 Roda a cada 30 minutos e, ao subir, se `dentroDoHorario()`.
2. 🟢 Seleciona `confirmado`, `lembrete_enviado = 0`, com `inicio` entre agora + (`ANTECEDENCIA_MIN` − 15) e agora + (`ANTECEDENCIA_MIN` + 15), extremos incluídos. Com o padrão, de 45 a 75 minutos antes.
3. 🟢 Monta todos os textos e envia em lote.
4. 🟢 Só depois do lote inteiro grava `lembrete_enviado = 1` nos que deram certo.

🟢 A janela tem a mesma largura do intervalo do cron. Com horários em `:00` e `:30`, cada agendamento cai em **uma única** execução.

### 3.4 Lembrete da véspera (`cron-lembretes.js:64-102`)

1. 🟢 Roda uma vez por dia, às `LEMBRETE_VESPERA_HORA` (padrão 21), no fuso configurado.
2. 🟢 "Amanhã" é calculado com o fuso e o deslocamento fixo, sem depender do fuso do servidor.
3. 🟢 Seleciona `confirmado` com `lembrete_vespera_enviado = 0` dentro desse dia.
4. 🟢 Envia em lote e grava a marca no fim, só nos que deram certo.

🟢 Os dois lembretes são independentes: quem marcou com antecedência recebe confirmação, véspera e lembrete.

**Duração do lote:** 🟢 código / 🟡 estimativa. Cada item tem pausa de 3 a 12 s e, entre itens, de 30 a 120 s: em média, cerca de 83 s. Vinte itens levam perto de 27 minutos; quarenta, perto de 55.

### 3.5 Avisos à gestão

| Situação | Tipo | Leva telefone |
|---|---|---|
| Novo agendamento | `novo` | sim |
| Resposta `2` | `remarcar` | não |
| Resposta `3` | `cancelado` | não |
| Resposta `1`, lembretes, falhas | nenhum aviso | — |

| Canal | Destinos | Liga com |
|---|---|---|
| Telegram | profissional e salão, sem repetir o mesmo chat | `TELEGRAM_BOT_TOKEN` e o chat |
| WhatsApp | só o salão | `negocio.whatsapp_aviso` ou `WHATSAPP_AVISO_SALAO` |

🟢 O chat do salão vem de `negocio.telegram_chat_id` ou `TELEGRAM_CHAT_SALAO`.

🟢 Os dois canais usam o mesmo `montarAviso`. Nenhum espera o resultado; falha só vai para o log.

### 3.6 Parâmetros do ambiente

| Variável | Padrão no código | Efeito |
|---|---|---|
| `ANTECEDENCIA_MIN` | 60 | centro da janela do lembrete |
| `LEMBRETE_VESPERA_HORA` | 21 | hora da véspera |
| `TIMEZONE` / `TIMEZONE_OFFSET` | `America/Sao_Paulo` / `-03:00` | agenda do cron e formato da hora |
| `TELEGRAM_BOT_TOKEN` | vazio | sem ele, o Telegram não faz nada |
| `TELEGRAM_CHAT_SALAO` | vazio | alternativa ao campo da ficha |
| `WHATSAPP_AVISO_SALAO` | vazio | alternativa ao campo da ficha |

🟢 `ANTECEDENCIA_MIN` (lembrete) é diferente de `ANTECEDENCIA_AGENDAMENTO_MIN` (prazo para marcar).

🟢 A tolerância de 15 minutos é fixa no código.

### 3.7 Regras de negócio no código

- 🟢 Só agendamento `confirmado` recebe lembrete.
- 🟢 Lembrete com falha continua sem marca.
- 🟢 Os lembretes usam o primeiro nome do cliente.
- 🟢 A confirmação oferece `2` e `3`; a véspera, `1`, `2` e `3`; o lembrete próximo, nenhuma opção.
- 🟢 E-mail do dono `@icloud.com`, `@me.com` ou `@mac.com` recebe as boas-vindas de iPhone; os demais, inclusive vazio, as do Google.

### 3.8 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| NO-01 | **Alta** | 🟢 | **Véspera que falha não é tentada de novo, e ninguém é avisado.** O cron roda uma vez por dia, só olha "amanhã" e não repõe execução perdida. Sessão do WAHA caída, container parado ou reiniciado na hora do disparo: os lembretes daquele dia se perdem. No lembrete antes do horário é parecido, pois a janela já passou na execução seguinte (3.3). O log mostra quantos foram selecionados, não quantos saíram; só a falha individual de envio é registrada. |
| NO-02 | **Alta** | 🟢 código / 🟡 abuso e entrega | **O formulário público permite mandar texto escolhido por terceiro pelo número do SlotMe.** Telefone, nome e `servicoNome` vêm do navegador, e o serviço não é conferido (ver MA-02). O texto entra na confirmação enviada ao telefone informado e nos avisos ao salão. Há limite de 5 pedidos por IP em 15 minutos e é preciso um horário livre. O risco principal é denúncia ou bloqueio do número, compartilhado por todos os salões. Segundo o `CLAUDE.md`, o erro 463 impede a entrega a quem nunca escreveu ao número, o que reduz o alcance. |
| NO-03 | **Alta** | 🟢 | **Salvar a ficha na tela de edição do painel apaga campos usados nas mensagens.** A tela remonta `negocio` sem `email_dono`, `rede_social` e `og_imagem` (`painel/public/app.js:328-348`), e `gravar` substitui o arquivo sem mesclar (`painel/lib/clientes.js:147-153`). Também só conhece 6 tipos, então apaga `boas_vindas_*` personalizadas. Efeitos: dono de iCloud passa a receber o texto do Google, com o e-mail em branco; o link `/link` perde a imagem; e a criação de agendas exige `email_dono` (`painel/lib/agendas.js:85-87`). 🔴 Quais salões no servidor já foram salvos assim. |
| NO-04 | Média | 🟢 | **Marcador fora da tabela 3.2 chega literal ao cliente.** Por exemplo, `{data}` ou `{profissional}` numa `vespera` personalizada, ou `{link}` em `cancelado`. O cabeçalho de `mensagens.js` lista os marcadores sem dizer em qual tipo cada um vale. Não há validação ao salvar. |
| NO-05 | Média | 🟢 código / 🟡 efeito | **A marca de enviado só é gravada no fim do lote.** Se o container cair no meio, os já enviados ficam sem marca. O lembrete antes do horário pode se repetir na execução feita ao subir; na véspera, o restante se perde. |
| NO-06 | Média | 🟢 | **O lote é uma foto do início.** O status não é conferido de novo antes de cada envio: horário cancelado enquanto espera na fila ainda recebe lembrete. Em lotes longos, o lembrete próximo pode chegar em cima da hora ou depois, e a véspera, tarde da noite. A janela de horário não é conferida no envio. |
| NO-07 | Média | 🟢 | **Quem marca depois do disparo da véspera para o dia seguinte não recebe esse lembrete.** Recebe a confirmação e, depois, o lembrete próximo. |
| NO-08 | Média | 🟢 código / 🟡 resposta do Telegram | **Dados do cliente entram no HTML do Telegram sem escape** (`telegram.js:51-59`, com `parse_mode: 'HTML'`). Um `<` no nome ou no serviço tende a fazer o Telegram recusar o aviso inteiro. Marcação válida, como um link, seria interpretada. |
| NO-09 | Média | 🟢 | **As boas-vindas dizem "Avisos ativados" sem ativar nada.** A resposta não grava nem confere o destino. Os avisos por WhatsApp dependem de `whatsapp_aviso`, que o cadastro automático deixa vazio se a opção estiver desligada (`painel/lib/pedido.js:227-228`). Quem escreveu pode também não ser o número configurado. |
| NO-10 | Baixa | 🟢 código / 🟡 fuso do container | `dentroDoHorario` usa a hora local, e nem o Dockerfile nem o molde definem `TZ`. Em UTC, a execução ao subir valeria das 5h às 18h de São Paulo, e não das 8h às 21h. Só essa execução usa a função no motor. |
| NO-11 | Baixa | 🟢 | O cron compara `inicio` como texto. Funciona com o formato em `Z` que a página envia. Um pedido montado com `-03:00` seria comparado errado; `pendentes.js` já usa `datetime()`. |
| NO-12 | Baixa | 🟢 | `testar-vespera.js` envia de verdade e grava as marcas, então a execução das 21h não reenvia. Na linha 63, a precedência do ternário mostra `adiado/fora de horario` para qualquer erro e esconde a causa. |

**Menores:** variações da véspera dizem "Boa noite" e as do lembrete próximo dizem "daqui a pouco", mesmo se os horários forem reconfigurados; a chamada ao Telegram não define tempo limite próprio; com WhatsApp `desativado`, o lote ainda espera entre os itens; `processarLembretes` e `processarVespera` não tratam exceção de banco ou de montagem; `DOCUMENTACAO-SLOTME.md` §11 cita 6 tipos (são 8) e rodapé com `wa.me` (hoje usa `/link` quando há `LANDING_URL`).

### 3.9 Cobertura de testes

🟢 `mensagens.test.js` cobre os 6 tipos de cliente: quantidade, marcadores, conteúdo e opções de cada variação, e ausência de rodapé no modo próprio.

🟢 `agenda-ics.test.js` cobre as boas-vindas. Os demais testes de rota substituem `telegram.js` por um simulado.

🟢 Não há teste de `cron-lembretes.js`, de `telegram.js`, do rodapé no modo central nem da personalização pelo `dados.json`. O cron agenda tarefas ao ser importado e não exporta funções, o que dificulta testá-lo.

### 3.10 Questões levadas ao módulo `painel-clientes`

- 🟢 Confirmar o alcance do NO-03 nos demais campos da ficha.
- 🟢 **Resposta ao MA-07:** a cada gravação, `normalizarDados` renumera os profissionais pela posição (`painel/lib/clientes.js:135-137`). Remover ou reordenar alguém muda os IDs. As consequências descritas no MA-07 se aplicam a salões editados pelo painel.
- 🔴 Se há validação de `LEMBRETE_VESPERA_HORA` e `ANTECEDENCIA_MIN`.

### 3.11 Lacunas

- 🔴 Fuso real dos containers no servidor (NO-10).
- 🔴 Se os salões usam Telegram, WhatsApp ou os dois para os avisos.
- 🔴 Volume diário de lembretes por salão, que define o peso do NO-06.

---

## Módulo 4 — `motor-agenda-ics`

> Analisado em 2026-11-29. Análise do código; nenhum link real foi aberto.

Publica a agenda do salão como calendário por assinatura (`.ics`), somente leitura, para quem não usa o Google Agenda, e entrega os links ao dono.

| Arquivo | Linhas | Papel |
|---|---|---|
| `app/agenda-ics.js` | 167 | token, formato iCalendar, leitura do Google com cache |
| `app/server.js` `:560-678` | — | rotas `/assinar` e `/agenda`, boas-vindas |
| `painel/lib/agenda-links.js` | 46 | calcula os mesmos links na tela do painel |
| `painel/gerar-segredos-agenda.js` | 42 | cria o segredo para clientes antigos |

### 4.1 Funções principais

| Função | Local | Entrada | Retorno |
|---|---|---|---|
| `tokenDe` | `agenda-ics.js:21` | segredo, alvo | 32 caracteres hex |
| `resolverToken` | `agenda-ics.js:37` | segredo, token, IDs | `{alvo:'todos'}`, `{alvo:'prof',id}` ou `null` |
| `montarIcs` | `agenda-ics.js:88` | nome, eventos, domínio | texto iCalendar |
| `escapar` / `dobrar` | `agenda-ics.js:48` / `:58` | texto / linha | texto escapado / linha dobrada em 75 bytes |
| `eventosDaAgenda` | `agenda-ics.js:139` | calendar, ID, período | eventos do Google, com cache |
| `deGoogle` | `agenda-ics.js:127` | evento, prefixo | evento no formato do `montarIcs` |
| `linkAgenda` | `server.js:574` | alvo | URL de `/assinar` ou vazio |
| `linksDoCliente` | `agenda-links.js:33` | slug | `{ativo, dono, profissionais[]}` |

### 4.2 Token

1. 🟢 `HMAC-SHA256(AGENDA_ICS_SEGREDO, alvo)`, cortado em 32 caracteres hex (128 bits). `alvo` é `todos` ou `prof:<id>`.
2. 🟢 O servidor não guarda tokens: recalcula o do dono e o de cada ID do banco e compara com `timingSafeEqual`.
3. 🟢 Sem segredo, ou com token fora do formato, a resposta é 404.
4. 🟢 O cálculo está duplicado no painel de propósito, porque são containers separados.

### 4.3 Rotas

| Rota | Efeito |
|---|---|
| `GET /assinar/:token` | página com botão `webcal://` e botão do Google Agenda; em iPhone, iPad e Mac tenta abrir o `webcal` sozinha, uma vez por sessão; `no-store` e `noindex` |
| `GET /agenda/:token.ics` e `/agenda/:token` | o arquivo do calendário, com `Cache-Control: private, max-age=300` |

🟢 Limite de 30 por minuto por IP, além do limite geral. Os nomes são escapados no HTML da página.

### 4.4 Geração do calendário

1. 🟢 Dono: todas as profissionais, com `[Nome]` no título quando há mais de uma. Profissional: só a própria, sem prefixo.
2. 🟢 Período: de 30 dias atrás até o maior valor entre `JANELA_DIAS` e 90 dias à frente.
3. 🟢 Fonte: `events.list` do Google, uma agenda por vez, com eventos recorrentes expandidos e todas as páginas. Cancelados saem. O SQLite não é lido.
4. 🟢 Cada evento leva título, **descrição completa**, início e fim. Horários vão em UTC; evento de dia inteiro vai como data. Sem título vira "Ocupado".
5. 🟢 A descrição dos eventos criados pelo sistema contém nome, telefone, serviço e valor (`server.js:463-469`).
6. 🟢 Entram também os eventos criados à mão e o "Almoço". A agenda central não entra.
7. 🟢 Qualquer falha na leitura do Google devolve 503.
8. 🟢 O cache é em memória, por agenda, por 5 minutos.

### 4.5 Entrega dos links

🟢 Há dois caminhos: a resposta ao "oi" do dono (`server.js:645-678` e módulo 2) e a tela de edição do cliente no painel, que mostra o link do dono e um por profissional.

🟢 As boas-vindas levam só o link do dono. Sem segredo, o texto vai com "(peça o link da agenda ao suporte)".

🟢 `gerar-segredos-agenda.js` cria `AGENDA_ICS_SEGREDO` só em quem não tem e copia `CADASTRO_PROTOCOLO` dos pedidos prontos. Nunca troca um segredo existente. Aceita `--simular`. Os containers precisam ser recriados depois.

### 4.6 Parâmetros do ambiente

| Variável | Padrão no código | Efeito |
|---|---|---|
| `AGENDA_ICS_SEGREDO` | vazio | liga a função; trocar invalida todos os links |
| `LANDING_URL` | `http://localhost:8090` | o domínio dos links vem daqui no motor |
| `JANELA_DIAS` | 30 | só aumenta o período se passar de 90 |
| `CADASTRO_PROTOCOLO` | vazio | reconhece o "oi" do dono |

🟢 O `.env` molde não traz `AGENDA_ICS_SEGREDO` nem `CADASTRO_PROTOCOLO`.

### 4.7 Regras de negócio no código

- 🟢 Somente leitura: nada que o assinante faça volta para o Google.
- 🟢 O Google é a fonte, para que bloqueios manuais apareçam e cancelamentos sumam sozinhos.
- 🟢 Quem tem o link vê a agenda: não há login.
- 🟢 O link de uma profissional não permite chegar ao link do dono.

### 4.8 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| AG-01 | **Alta** | 🟢 código / 🔴 ocorrência | **O link de uma profissional pode passar a mostrar a agenda de outra.** O token depende de `prof:<id>`, e o painel renumera os IDs pela posição a cada gravação (`painel/lib/clientes.js:135-137`). Exemplo: Ana é 1 e Bia é 2. Ana sai e a ficha é salva: Bia vira 1. O link que Ana já assinou continua válido e passa a mostrar a agenda de Bia, com nomes e telefones de clientes, e o link de Bia para de funcionar (404). Reordenar ou inserir alguém no meio tem o mesmo efeito. É uma consequência nova do MA-07. |
| AG-02 | Média | 🟢 | **O protocolo do cadastro dá acesso à agenda inteira.** Responde a pergunta aberta no WA-11: o link enviado é o do dono, com todas as profissionais e a descrição dos eventos (nome, telefone, serviço e valor). Basta mandar uma mensagem contendo o protocolo, de qualquer número, e não há prazo de validade. No modo central, o texto com o protocolo entra no log de todos os salões (WA-03). Onde mais o protocolo aparece será visto em `painel-cadastro-automatico`. |
| AG-03 | Média | 🟢 | **Não dá para revogar o acesso de uma só pessoa.** A única forma é trocar o segredo do salão, que derruba os links de todos. O repositório não tem ferramenta de troca, porque o script nunca substitui um segredo. Quem sai do salão mantém o link enquanto o ID continuar existindo. |
| AG-04 | Média | 🟢 código / 🟡 situação | **No modelo antigo, compromissos pessoais podem aparecer.** O calendário exporta todos os eventos da agenda, com título e descrição. Se o salão compartilhou a agenda pessoal de alguém, o dono vê os compromissos particulares dessa pessoa. 🔴 Quais agendas dos clientes antigos são pessoais e têm o segredo ativo. |
| AG-05 | Média | 🟢 | **Uma agenda com problema derruba o calendário do dono inteiro.** O tratamento de erro envolve o laço todo: se uma profissional tiver agenda sem acesso, a resposta é 503. Não há uso do cache vencido como reserva. |
| AG-06 | Baixa | 🟢 | O painel monta o link individual com `p.id` lido do `dados.json` sem normalizar (`agenda-links.js:36-42`). Numa ficha sem `id` e nunca salva pelo painel, o seed usa a posição, mas o painel calcula `prof:undefined`, e o link dá 404. |
| AG-07 | Baixa | 🟢 | O painel fixa o domínio `<slug>.agendamentos.app.br`; o motor usa o de `LANDING_URL`. Sem `LANDING_URL`, o motor gera links para `localhost:8090`. |
| AG-08 | Baixa | 🟢 código / 🟡 efeito | `escapar` não trata um retorno de carro sozinho (`\r` sem `\n`). Nome e serviço vêm do formulário público e entram no título do evento, o que pode quebrar uma linha do arquivo. |
| AG-09 | Baixa | 🟢 código / 🟡 app | Uma mudança pode levar até cerca de 10 minutos (cache do servidor mais o do cliente), além do intervalo do próprio aplicativo. O arquivo sugere 15 minutos, mas cada aplicativo decide. |

**Menores:** `X-WR-TIMEZONE` fica fixo em São Paulo, ignorando `TIMEZONE`; eventos marcados como "disponível" entram no calendário; o cache não considera o período na chave; o token vai na URL e, no botão do Google, é entregue ao Google Agenda.

### 4.9 Cobertura de testes

🟢 `agenda-ics.test.js` cobre tokens, escape e dobra de linhas, calendário do dono e da profissional, evento cancelado e de dia inteiro, 404, 503, a página `/assinar` e as boas-vindas por protocolo.

🟢 Não há teste das boas-vindas pelo número mais a palavra "ativar" ou "agenda", do cache, da paginação, nem de que o painel e o motor calculam o mesmo token. Não há teste de `gerar-segredos-agenda.js`.

### 4.10 Lacunas

- 🔴 Se algum salão removeu ou reordenou profissionais depois de entregar links individuais (AG-01).
- 🔴 Quantos donos e profissionais assinam de fato o calendário.

---

## Módulo 5 — `motor-interface`

> Analisado em 2026-11-29. Análise do código; a página não foi aberta num navegador.

A página que o cliente final usa para agendar, e a personalização visual e de vocabulário de cada salão.

| Arquivo | Linhas | Papel |
|---|---|---|
| `app/public/index.html` | 149 | estrutura dos 5 passos, com marcadores `{{…}}` |
| `app/public/app.js` | 542 | estado, calendário, validações, envio e funil |
| `app/public/styles.css` | 80 | animações, seleção e erro de campo |
| `app/temas.js` | 373 | 8 temas, 7 perfis e a cor personalizada |
| `app/server.js` `:63-75`, `:125-183` | — | injeta tema e textos; rota `/link` |

### 5.1 Fluxo da página

1. Profissional (escolhida sozinha quando há só uma).
2. Serviço: um, com avanço automático em 200 ms, ou até dois, se o salão permitir.
3. Dia, num calendário do mês, e horário.
4. Nome completo e WhatsApp.
5. Resumo, confirmação e tela de sucesso.

🟢 As abas permitem apenas voltar. "Avançar" só habilita com o passo completo. Trocar de profissional ou de serviço limpa o horário e os dias carregados.

### 5.2 Funções principais (`app.js`)

| Função | Local | Papel |
|---|---|---|
| `servicoEfetivo` | `:60` | junta até dois serviços: nomes com " + ", duração e valor somados |
| `mostrarPasso` / `avancar` | `:74` / `:387` | navegação |
| `carregarProfissionais` / `Servicos` / `Horarios` | `:115` / `:172` / `:218` | consultas à API |
| `carregarDiasDisponiveis` / `renderCalendario` | `:412` / `:431` | calendário com dias sem vaga apagados |
| `validarNome` / `validarTelefone` / `aplicarMascara` | `:289` / `:295` / `:307` | formulário |
| `montarResumo` / `confirmar` | `:316` / `:340` | revisão e `POST /agendamento` |
| `trackEvent` | `:46` | envia o funil, sem esperar resposta |

### 5.3 Estado e identificação da visita

🟢 O estado vive em memória; recarregar a página zera o preenchimento. O `sessaoId` do funil fica no `sessionStorage` (`slotme_sid`), com `crypto.randomUUID` ou, sem contexto seguro, um gerador com `Math.random`.

| Evento | Quando é enviado |
|---|---|
| `pagina_vista` | ao carregar |
| `profissional_selecionado` | a cada clique, inclusive o automático quando há uma só |
| `servico_selecionado` | a cada clique em serviço |
| `horario_selecionado` | a cada clique em horário |
| `dados_preenchidos` | ao sair do passo 4 |
| `agendamento_criado` | gravado pelo servidor |

### 5.4 Validações no navegador

- 🟢 Nome: duas palavras ou mais.
- 🟢 Telefone: 11 dígitos, DDD de uma lista fechada e 9 depois do DDD. Só celular brasileiro. O envio acrescenta `55`.
- 🟢 O servidor é mais frouxo: aceita 10 ou 11 dígitos e não confere o DDD.
- 🟢 Calendário: de hoje até hoje + 30 dias, fixos.

### 5.5 Temas, perfis e textos

1. 🟢 O servidor monta o HTML uma vez, ao subir: variáveis CSS do tema, fonte do Google, `window.__CFG` e a troca dos marcadores. Mudar tema, perfil ou nome exige recriar o container.
2. 🟢 Cada tema tem 8 cores, em canais `R G B`, 2 fontes e um conjunto de rótulos.
3. 🟢 Há 7 perfis. Os textos dos passos vêm do perfil de `PERFIL_PROFISSIONAL`.
4. 🟢 Sem perfil válido, o motor usa os rótulos **do tema**. O `CLAUDE.md` diz que o padrão é `profissional`, o que só vale porque o molde do `.env` já traz esse valor.

**Cor personalizada (`gerarTemaCustomizado`, `temas.js:344-371`)**, ativada por `TEMA=custom` com `negocio.tema_custom.cor_primaria`:

| Papel | Modo claro | Modo escuro |
|---|---|---|
| `wine` | a cor escolhida | a cor escolhida |
| `wineDark` | luminosidade × 0,70 | clareia 32% da distância até o branco |
| `blush` | clareia 65%, saturação × 0,7 | luminosidade × 0,46, saturação × 0,7 |
| `blushSoft` | clareia 85%, saturação × 0,5 | luminosidade × 0,26, saturação × 0,5 |
| `clay` | luminosidade 57, saturação × 0,45 | igual |
| `card` | branco | saturação 8, luminosidade 12 |
| `ivory` (fundo) | saturação 20, luminosidade 97 | saturação 10, luminosidade 6 |
| `gold` | cor de destaque ou `198 160 74` | igual |

🟢 As fontes são as do `tema_8`, e os rótulos de reserva, os do perfil `profissional`.

### 5.6 Rota `/link`

🟢 Entrega as marcas Open Graph do salão (título, descrição e `og_imagem`) e redireciona para o `wa.me` do salão ou, sem contato, para a própria página.

### 5.7 Dependências externas e cache

- 🟢 Tailwind pelo CDN `cdn.tailwindcss.com`, sem versão fixa, e fontes do Google.
- 🟢 `app.js`, `styles.css` e as fotos são servidos com `maxAge` de 7 dias, sem versão no nome do arquivo.

### 5.8 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| IN-01 | Média | 🟢 | **O rótulo do resumo segue o tema, não o perfil.** `server.js:132` monta `window.__CFG` com `tema.rotulos`, enquanto os demais textos usam `PERFIL` (`:75`). O resumo do passo 5 lê `__CFG.labelProfissional` (`app.js:329`). Um salão com `tema_2` e perfil `profissional` mostra "Barbeiro" no resumo; com `tema_1` e perfil `barbeiro`, mostra "Profissional". |
| IN-02 | Média | 🟢 | **Erro no calendário apaga o mês inteiro.** `fetch` não lança em resposta 429 ou 500; `r.disponiveis` fica indefinido e vira um conjunto vazio (`app.js:423-424`). Todos os dias ficam bloqueados, sem mensagem. O comentário do código diz que a falha não deveria bloquear. |
| IN-03 | Média | 🟢 | **Erro na lista de horários aparece como falta de vaga.** Numa resposta 500 ou 429, a página mostra "Nenhum horário livre nesta data. Tente outro dia." O cliente pode desistir achando que o salão está lotado. |
| IN-04 | Média | 🟢 código / 🟡 ocorrência | **Respostas fora de ordem podem trocar a lista.** Não há controle de qual consulta é a mais recente. Trocando rápido de dia, a resposta antiga pode chegar depois e mostrar horários de um dia com outro marcado no calendário. O resumo mostra a data certa do horário escolhido, mas é fácil não notar. O mesmo vale para serviços ao trocar de profissional, e o servidor não confere se o serviço é daquela pessoa (MA-02). |
| IN-05 | Média | 🟢 | **A tela de sucesso promete uma mensagem que pode não ter saído.** O texto "Enviamos a confirmação no seu WhatsApp" é fixo. O servidor envia sem esperar o resultado, o WhatsApp pode estar `desativado`, e o `CLAUDE.md` registra o erro 463 para quem nunca escreveu ao número. |
| IN-06 | Média | 🟢 código / 🟡 efeito | **Depois de uma publicação, o navegador pode usar `app.js` antigo por até 7 dias** junto com o HTML e o servidor novos. Foto trocada com o mesmo nome também demora. |
| IN-07 | Baixa | 🟢 código / 🟡 efeito | **A página depende de CDN de terceiro para funcionar.** A classe `hidden`, que esconde os passos, vem do Tailwind e não está no `styles.css`. Se o CDN falhar, os cinco passos aparecem juntos e sem estilo. Esse CDN é o de desenvolvimento do Tailwind, sem versão fixa. |
| IN-08 | Baixa | 🟢 código / 🔴 alcance | Nome e outros campos de serviço entram na página por `innerHTML` sem escape (`app.js:188-193`, `:324-335`). A origem é a ficha do salão. O quanto o cadastro público limita esses textos será visto em `painel-cadastro-automatico` (ver MA-12). |
| IN-09 | Baixa | 🟢 sem checagem / 🟡 efeito | A cor personalizada não confere contraste. Uma primária muito clara no modo claro, ou muito escura no escuro, deixa botões e textos ilegíveis. O texto secundário tem luminosidade fixa. |
| IN-10 | Baixa | 🟢 | O calendário usa o fuso do aparelho para "hoje" e para a data do resumo; os horários vêm formatados no fuso do salão. Fora do Brasil, data e hora podem não combinar. |
| IN-11 | Baixa | 🟢 | Numa recusa (por exemplo, 409), a pessoa fica no passo 5 com o mesmo horário e precisa voltar sozinha. Depois do sucesso, as abas ainda permitem voltar, mas o botão de confirmar continua desativado. |
| IN-12 | Baixa | 🟢 | Em salão com uma só profissional, `profissional_selecionado` é registrado sem clique, o que infla essa etapa do funil. |

**Menores:** os rótulos dos campos não usam `for`, e a seleção é indicada só pelo visual; o padrão é todo no feminino ("Escolha a profissional"); um `r.json()` de resposta que não é JSON mostra a mensagem técnica do navegador em `#erro-final`.

### 5.9 Cobertura de testes

🟢 Não há teste de `app.js`, `index.html` nem `temas.js`. O único contato é o `setup.js`, que define `PERFIL_PROFISSIONAL=profissional`.

### 5.10 Lacunas

- 🔴 Se a página já foi conferida em navegador com cor personalizada.
- 🔴 Combinações de tema e perfil em uso nos salões, que dizem onde o IN-01 aparece.

---

## Módulo 6 — `painel-clientes`

> Analisado em 2026-11-29. Análise do código; o painel não foi aberto e nenhum comando Docker ou Cloudflare foi executado.

Administra os clientes pela rede local: lista, cria, edita, aplica, pausa, exclui e publica o subdomínio.

| Arquivo | Linhas | Papel |
|---|---|---|
| `painel/server.js` | 430 | rotas, login, telas (o cadastro público está no módulo 7) |
| `painel/lib/acesso.js` | 59 | separa internet de rede local |
| `painel/lib/clientes.js` | 196 | lê, valida e grava a ficha e o `.env`; portas |
| `painel/lib/env.js` | 55 | altera o `.env` preservando comentários |
| `painel/lib/criar.js` | 82 | cria a pasta de um cliente |
| `painel/lib/aplicar.js` / `pausar.js` / `deletar.js` | 51 / 46 / 43 | comandos Docker |
| `painel/lib/cloudflare.js` | 167 | DNS, rotas do túnel e reinício |
| `painel/lib/tokens-webhook.js` + `gerar-tokens-webhook.js` | 34 + 29 | senha do webhook para quem não tem |
| `painel/public/app.js` + `index.html` | 491 + 191 | tela de administração |

### 6.1 Internet e rede local (`acesso.js`)

1. 🟢 É o primeiro tratamento depois do Helmet, antes de todas as rotas.
2. 🟢 Um pedido é local se não tiver `cf-ray` nem `cf-connecting-ip` **e** se o `Host` for `localhost`, `[::1]`, um `.local`, um IPv4 privado ou um nome de `PAINEL_HOSTS_ADMIN`.
3. 🟢 De fora passam só `POST /api/pedidos`, `GET /api/pedidos/:protocolo/status` e `POST /api/evento`, com os `OPTIONS`. O resto recebe 404.
4. 🟢 O código evita `req.hostname`, que aceitaria um cabeçalho enviado pelo visitante.

### 6.2 Login (`server.js:155-181`)

- 🟢 Uma senha única (`PAINEL_SENHA`), com até 5 tentativas erradas a cada 15 minutos.
- 🟢 O cookie assinado tem o valor fixo `ok`, `httpOnly`, `sameSite: strict`, `secure: false` e dura 8 horas no navegador.
- 🟢 Todas as rotas de administração exigem o cookie.

### 6.3 Ficha e `.env` (`clientes.js`, `env.js`)

| Etapa | Regra |
|---|---|
| Listar | 🟢 toda pasta de `clientes/`, menos `_template`; erro de leitura aparece no cartão |
| Ler | 🟢 devolve a ficha inteira e **só** as chaves de `ENV_EDITAVEIS` |
| Validar ficha | 🟢 nome do negócio, ao menos um profissional com nome e um serviço, almoço `HH:MM` com fim depois do início |
| Validar `.env` | 🟢 somente tema, perfil e porta (repetida ou reservada) |
| Normalizar | 🟢 `id` = posição + 1; duração e valor viram número, com 0 se inválidos |
| Gravar ficha | 🟢 substitui o `dados.json` pelo objeto recebido, sem mesclar |
| Gravar `.env` | 🟢 só as chaves editáveis e **não vazias** |
| Alterar `.env` | 🟢 troca o valor na linha, mantém comentários, acrescenta chave nova no fim e remove quebras de linha do valor |

🟢 Chaves editáveis: porta, tema, perfil, expediente, folgas, passo, janela, antecedência do lembrete, hora da véspera, instâncias, modo e prefixo do WhatsApp, `CORS_ORIGIN` e `LANDING_URL`.

🟢 Próxima porta: maior porta em uso + 1, começando em 8090, pulando as reservadas do servidor.

### 6.4 Ciclo de vida do cliente

| Ação | O que executa |
|---|---|
| Criar | 🟢 valida; lê o molde; grava `.env` (identidade, chave do WAHA, `AGENDA_ICS_SEGREDO`, `WEBHOOK_TOKEN`), compose e ficha; cria `banco_dados/` e `fotos/` |
| Aplicar | 🟢 `compose up -d`, `compose run --rm app node seed.js`, `compose restart` |
| Pausar / reativar | 🟢 `compose stop` / `compose start`, sem seed |
| Situação | 🟢 `docker inspect` do container `<slug>-app`: ativo, inativo ou nunca aplicado |
| Excluir | 🟢 `compose down --remove-orphans`, registra no log as agendas que sobram e apaga a pasta |
| Publicar | 🟢 cria o CNAME, insere a rota antes do `http_status:404` em `cloudflared_config.yml`, responde e reinicia o `cloudflared` |

🟢 Reinício do túnel: tenta `docker restart cloudflared`; se falhar, roda um container privilegiado que, no servidor, copia o arquivo do repositório para `/etc/cloudflared/config.yml` e reinicia o serviço.

🟢 Salvar a ficha (`PUT`) grava os arquivos e sincroniza o almoço na agenda. Não aplica.

🟢 `gerar-tokens-webhook.js` cria a senha só em quem não tem, não a imprime e sai com erro se alguém continuar sem.

### 6.5 Parâmetros do ambiente do painel

| Variável | Padrão no código | Efeito |
|---|---|---|
| `PAINEL_SENHA` | vazio | sem ela o login é recusado |
| `PAINEL_COOKIE_SECRET` | senha + sufixo fixo | assinatura do cookie |
| `PAINEL_HOSTS_ADMIN` | vazio | nomes extras tratados como rede local |
| `PROJETO_RAIZ` | `/DATA/Agendamento` | caminho do projeto no host |
| `DOCKER_CONFIG` | `/DATA/.docker` | usado nos comandos Docker |
| `WAHA_API_KEY`, `WAHA_URL`, `WAHA_SESSION` | vazio, `http://waha:3000`, `agendamento` | copiados para o cliente novo |
| `CLOUDFLARE_API_TOKEN`, `_ZONE_ID`, `_TUNNEL_ID` | vazio | criação de DNS |

🟢 Há valores fixos no código: o domínio `agendamentos.app.br`, o IP `192.168.1.100` na rota do túnel e a lista de portas reservadas.

### 6.6 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| PC-01 | **Alta** | 🟢 | **Salvar a ficha apaga dados (confirma e amplia o NO-03).** A tela remonta o objeto só com o que mostra (`public/app.js:328-361`) e a gravação substitui o arquivo. Somem `negocio.email_dono`, `rede_social`, `og_imagem` e qualquer chave extra, o `email` de cada profissional e as mensagens de boas-vindas personalizadas. São preservados agenda central, almoço e `subject_email`. |
| PC-02 | **Alta** | 🟢 código / 🔴 quem usa | **Salvar quebra mensagens de várias linhas.** A tela junta as variações com quebra de linha e, ao salvar, trata **cada linha como uma variação** (`:226-232`, `:354-358`). Uma confirmação personalizada com saudação, data e opções em linhas separadas vira pedaços soltos, e o cliente recebe um deles ao acaso. Basta abrir e salvar a ficha, mesmo sem mexer nas mensagens. |
| PC-03 | **Alta** | 🟢 | **Excluir um cliente deixa o endereço dele ativo, e ele pode passar a abrir outro salão.** Nada remove o DNS nem a rota do túnel. A próxima porta é a maior em uso + 1: excluído o último, o cliente seguinte recebe a mesma porta, e o endereço antigo, que está nas mensagens enviadas, passa a mostrar a página do salão novo. E, se um cadastro automático reutilizar o mesmo endereço, a fase de DNS vê a rota antiga e não a atualiza (`provisionar.js:143-144`): o salão novo fica apontando para a porta antiga, mas o pedido consta como pronto. |
| PC-04 | Média | 🟢 | **"Bloquear agendamentos no dia atual" não funciona no painel.** `BLOQUEAR_DIA_ATUAL` não está em `ENV_EDITAVEIS`: a caixa abre sempre desmarcada e, ao salvar, a escolha é ignorada sem aviso. |
| PC-05 | Média | 🟢 | **Não dá para esvaziar um campo do `.env`.** Valor vazio é ignorado. Apagar "Folgas" para abrir todos os dias mantém o valor antigo; o mesmo vale para rótulo do prefixo, instância de avisos, CORS e endereço. O modo `desativado` não existe na lista de modos. |
| PC-06 | Média | 🟢 | **Cliente criado em "+ Novo cliente" nasce mal configurado.** A tela propõe o modo `proprio` e o grava (`:206`, `:375`), embora o padrão atual seja `central`. Nesse modo o envio usa Evolution ou Z-API, e não o WAHA. Com endereço e CORS em branco, ficam os valores de exemplo do molde (`cliente.seudominio.com.br`), que vão parar nos links das mensagens. O cadastro automático grava os dois corretamente. |
| PC-07 | Média | 🟢 | **Quase não há validação das configurações.** Responde à pergunta de 3.10: hora da véspera, antecedência, expediente, passo e janela entram sem conferência, então dá para gravar pelo painel o passo 0 do MA-10. Um serviço com duração ou valor 0 passa. |
| PC-08 | Média | 🟢 | **A exclusão não faz cópia do banco** e segue mesmo se o `compose down` falhar, o que pode deixar containers rodando sem pasta. O registro do pedido fica, e o e-mail e o WhatsApp continuam bloqueados para um novo cadastro. |
| PC-09 | Média | 🟢 código | **Só a rota de métricas valida o formato do slug.** Nas demais rotas de administração, o texto da URL entra direto na montagem do caminho, inclusive na exclusão, que apaga a pasta resultante. Exige login e rede local. Aplicar a mesma validação a todas fecha o ponto. |
| PC-10 | Média | 🟢 | **"Aplicar" não mostra se deu certo.** A rota responde "subindo em segundo plano" antes de terminar, e a falha fica só no log do painel. Não há trava contra duas aplicações ao mesmo tempo, nem contra aplicar durante um cadastro automático. |
| PC-11 | Baixa | 🟢 | Amplia o A2: o cookie não tem validade no servidor nem pode ser revogado sem trocar o segredo. Sem senha e sem `PAINEL_COOKIE_SECRET`, o segredo vira um valor conhecido pelo código, e a exigência de login deixa de proteger. Com `trust proxy` e a porta acessada direto na rede, o limite de tentativas pode ser contornado. |
| PC-12 | Baixa | 🟢 | A criação pela tela tem dois passos. Se o segundo falhar (por exemplo, porta reservada, que a criação não confere), o cliente fica pela metade e tentar de novo responde que ele já existe. |
| PC-13 | Baixa | 🟢 | "Salvar" sem "Aplicar" deixa ficha, banco e containers diferentes. O almoço vai na hora para o Google, e os links da agenda são calculados com os IDs novos enquanto o motor usa os antigos (ver AG-01). |
| PC-14 | Baixa | 🟢 | A situação mostrada considera só o container `app`. Um `cron` parado não aparece. |

### 6.7 Cobertura de testes

🟢 `acesso.test.js` cobre a separação entre internet e rede local. `seguranca.test.js` cobre caracteres de controle no pedido e no `.env`. `tokens-webhook*.test.js` cobrem a criação das senhas.

🟢 Não há teste de ler, gravar, normalizar e validar a ficha, de criar, aplicar, pausar, excluir e publicar, nem da tela.

### 6.8 Lacunas

- 🔴 Quais salões já foram salvos pela tela e perderam campos ou mensagens (PC-01, PC-02).
- 🔴 Se há rotas ou registros DNS de clientes já excluídos no servidor (PC-03).
- 🔴 Se o `cloudflared` roda como container ou como serviço no Zima.

---

## Módulo 7 — `painel-cadastro-automatico`

> Analisado em 2026-11-29. Análise do código. Nenhum pedido foi enviado. A única execução foi um teste local do Docker Compose, com arquivos e valores fictícios (CA-01).

Recebe o cadastro do site e cria o salão sem intervenção. Também há o assistente de cadastro usado pela rede local.

| Arquivo | Linhas | Papel |
|---|---|---|
| `painel/server.js` `:69-150`, `:320-339`, `:417-429` | — | rotas de pedidos, fila e retomada |
| `painel/lib/pedido.js` | 288 | valida o pedido e converte em ficha e `.env` |
| `painel/lib/pedidos-store.js` | 84 | um JSON por pedido |
| `painel/lib/provisionar.js` | 210 | fases e fila |
| `painel/lib/agendas.js` | 116 | cria e compartilha agendas |
| `painel/lib/pausas.js` | 150 | almoço como evento recorrente |
| `painel/compartilhar-admin.js` | 78 | acesso da administração a agendas antigas |
| `painel/public/cadastro.js` (+ `.html`, `.css`) | 782 | assistente em 6 passos |

### 7.1 Recebimento (`POST /api/pedidos`)

1. 🟢 Limite de 3 por hora por IP, corpo de até 4 MB e CORS do site. O CORS só restringe navegadores.
2. 🟢 `validarPedido`; erro devolve 400.
3. 🟢 Protocolo já registrado: devolve protocolo, slug, endereço, situação e **a chave de status**.
4. 🟢 E-mail ou WhatsApp já usados num pedido que não terminou em erro: 409.
5. 🟢 Escolhe o slug, separa as fotos e grava o registro como `recebido` ou, atingido o teto de 24 horas, `aguardando`.
6. 🟢 Gera a chave de status, responde 202 e enfileira.

`GET /api/pedidos/:protocolo/status` (30 por minuto) devolve situação e endereço; com a chave certa e pedido `pronto`, também o link da agenda do dono.

### 7.2 Validação

| Item | Regra |
|---|---|
| Versão | 1 ou 2 |
| Protocolo | `SLT-` + 6 letras maiúsculas ou números, gerado pelo site |
| Consentimentos | termo do teste e LGPD |
| WhatsApp | `55` + DDD + 9 + 8 dígitos |
| E-mail | Gmail, iCloud, me.com ou mac.com |
| Serviços | 1 a 30, sem nome repetido, duração de 5 a 600, valor acima de 0 e abaixo de 100.000 |
| Profissionais | 1 a 10, cada um com serviços da lista |
| Semana | 7 dias, ao menos um aberto, fechamento depois da abertura |
| Almoço | dentro do horário, com fim depois do início |
| Visual | preset, `auto` ou cor personalizada (versão 2) |
| Textos | até 80 caracteres e sem caracteres de controle |

### 7.3 Conversão em configuração (`paraConfig`)

- 🟢 Expediente único: da menor abertura à maior saída entre os dias, em horas cheias (abertura arredondada para baixo, fechamento para cima).
- 🟢 `FOLGAS` = dias fechados. Passo de 30 minutos e janela de 30 dias.
- 🟢 WhatsApp `central`, prefixo ligado com o nome do negócio sem `#`, aspas e `\`, cortado em 25 caracteres.
- 🟢 O telefone de contato vira `telefone` e `whatsapp_contato`.
- 🟢 Tema `auto` usa o sugerido pelo site ou `tema_8`.
- 🟢 O que não cabe no modelo vira aviso no registro.

**Slug:** nome sem acentos, só letras e números, até 30; se curto, junta a cidade. É recusado se estiver na lista de reservados ou se já houver **pasta** de cliente; então recebe um número.

### 7.4 Fases (`provisionar.js`)

| Fase | Crítica | O que faz |
|---|---|---|
| `config` | sim | escolhe a porta, cria a pasta e grava o `.env`, com `CADASTRO_PROTOCOLO` |
| `google` | não | cria uma agenda por profissional e compartilha |
| `almoco` | não | cria os eventos de almoço |
| `fotos` | não | copia as fotos e preenche `foto_url` |
| `docker` | sim | `aplicar` |
| `dns` | sim | cria o CNAME e a rota |

1. 🟢 Fila em série, em memória: um pedido por vez.
2. 🟢 Cada fase concluída fica marcada; fase `ok` é pulada na próxima execução.
3. 🟢 Falha crítica interrompe. Falha não crítica é anotada e segue.
4. 🟢 `pronto` se todas as críticas deram certo, mesmo com falhas nas demais; senão `erro`.
5. 🟢 O reinício do túnel vem por último.
6. 🟢 Ao subir, o painel retoma pedidos `recebido` e `provisionando`.
7. 🟢 Reprocessar é uma rota de administração, usada pela tela de métricas, e **recusa pedido `pronto`**.

### 7.5 Fotos

🟢 Só JPEG em `data:`, com assinatura conferida, de 100 bytes a 600 KB. Foto inválida vira aviso. O registro não guarda a imagem.

### 7.6 Agendas e almoço

- 🟢 Exige `email_dono`. Só cria o que está sem `calendar_id` e para no primeiro erro. Até 3 tentativas em 403 e 429.
- 🟢 Dono e profissional recebem acesso de edição; `AGENDAS_ADMIN_EMAIL` também. Nunca de proprietário.
- 🟢 `compartilhar-admin.js` pula agendas principais e as que têm outro dono. Aceita `--simular`.
- 🟢 Almoço: evento semanal nos dias abertos, ocupado, sem lembrete. A sincronização apaga o que saiu da ficha, altera só o que mudou, recria se a série foi apagada **e** o horário ou as folgas mudaram (salvar sem mudar nada não percebe a falta; ver `almoco-por-profissional`) e move quando a agenda troca. Falhas viram avisos.

### 7.7 Assistente de cadastro (`cadastro.js`)

1. 🟢 Passos: negócio, visual, profissionais, WhatsApp, horários e revisão.
2. 🟢 Chama, em sequência: criar, salvar, agendas, aplicar, Cloudflare. Espera 15 segundos fixos e mostra o resultado.
3. 🟢 Não usa a fila do cadastro automático.

### 7.8 Registro do pedido

Ver `data-dictionary.md`. 🟢 Guarda contato, consentimentos, o pedido sem fotos, fases, avisos, erro, a chave de status, o fim do teste (30 dias) e o fim do log do Docker.

### 7.9 Pontos de atenção

> **Atualização de 2026-12-01:** CA-01 e CA-05 foram **corrigidas** na `origin/main` (PRs #3 e #4, publicadas em 2026-11-29). As linhas e os arquivos citados abaixo descrevem o código **antes** das correções (`pedido.js`, `aplicar.js`, `env.js`, `server.js` e `app/public/app.js` mudaram). O texto original fica como histórico. A branch `instala-reversa` ainda não tem as correções.

CA-01 teve o mecanismo reproduzido localmente. Os demais foram encontrados por leitura.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| CA-01 | ✅ **Corrigida** (era Crítica; PR #3, `486b402`, em 2026-11-29) | 🟢 mecanismo reproduzido / 🔴 no servidor | **O cadastro público pode expor segredos do painel.** O nome do negócio vai para `WHATSAPP_PREFIXO_LABEL` e o filtro não remove `$` (`pedido.js:279-280`). O painel roda o `docker compose` repassando todo o próprio ambiente (`aplicar.js:17-20`), que vem do `.env` do painel. O Compose expande referências a variáveis dentro de valores do `env_file`: confirmado nesta máquina, com Compose v5.1.4, arquivo e valor fictícios. Assim, um nome montado de propósito faria um segredo do painel virar o prefixo das mensagens daquele salão, enviadas a quem o próprio autor do cadastro informar ao agendar. Os 25 caracteres do corte comportam referências aos nomes das variáveis sensíveis. Não exige login e, dentro do teto diário, é automático. Um segundo teste fictício mostrou que o **próprio `.env` do cliente também serve de fonte**, mesmo quando a referência vem antes da variável, e esse arquivo guarda a chave do WAHA, usada por todos os salões. **Direção do conserto:** recusar `$` na entrada e neutralizá-lo em `updateEnv` (no teste, `$$` não foi expandido). Reduzir o ambiente repassado ao `docker compose` ajuda, mas **sozinho não resolve**. 🔴 Versão do Compose no Zima e se já houve uso. |
| CA-02 | **Alta** | 🟢 código e configuração do repositório / 🔴 servidor | **Um cadastro novo pode receber o endereço de um salão que já existe.** O slug só é comparado com pastas e com a lista de reservados, mas há endereços no túnel diferentes do nome da pasta, como `studiobeleza`, `studiobeauty` e `navalha`. Um negócio chamado "Studio Beleza" recebe `studiobeleza`. O erro de CNAME repetido é tratado como sucesso, e a rota não é atualizada porque o nome já está no arquivo (`provisionar.js:136-145`). O pedido consta como `pronto`, mas o endereço abre o **outro salão**, e os clientes do novo marcariam nele. Vale também para slug de cliente excluído (PC-03). |
| CA-03 | **Alta** | 🟢 | **Falha de agenda, almoço ou foto não pode ser reprocessada.** Como essas fases não são críticas, o pedido termina como `pronto`, e a rota de reprocessar recusa pedidos `pronto` (`server.js:334`). Isso contradiz os comentários de `provisionar.js:104-106` e `:172-176`. Sem as agendas, o salão consta como pronto, mas não consegue mostrar horários. |
| CA-04 | **Alta** | 🟢 | **Horários diferentes por dia abrem o salão quando ele está fechado.** Se sábado é das 9h às 13h e os outros dias até as 19h, o sábado fica aberto até as 19h. Meia hora é arredondada para fora: abrir 9h30 oferece 9h. O "horário diferente" de um profissional é ignorado. Fica só um aviso no registro do pedido. |
| CA-05 | ✅ **Corrigida** (era Alta; PR #4, `9bff85b`, em 2026-11-29) | 🟢 código / 🟡 abuso | **Texto do cadastro público entra na página sem escape.** A validação só recusa caracteres de controle, e o motor insere nome, subtítulo e cidade no HTML (MA-12) e os serviços por `innerHTML` (IN-08). Qualquer pessoa pode se cadastrar e publicar, num subdomínio de `agendamentos.app.br`, conteúdo e código escolhidos por ela. Responde às duas questões abertas. |
| CA-06 | Média | 🟢 | **A chave que protege o link da agenda é entregue a quem repetir o protocolo.** O comentário diz que só o navegador que cadastrou a recebe, mas um novo envio válido com o mesmo protocolo a devolve (`server.js:96-103`), sem conferir os demais dados. Quem conhece o protocolo chega à agenda do dono, como no AG-02. O protocolo vai na mensagem de WhatsApp e nos logs de todos os salões (WA-03). |
| CA-07 | Média | 🟢 | **Não se confirma a posse do e-mail nem do WhatsApp.** Dá para cadastrar dados de outra pessoa: o Google envia convite ao e-mail informado, o número vira o contato do salão e o número de avisos, que pode ser qualquer um, recebe cada agendamento (agrava o NO-02). |
| CA-08 | Média | 🟢 | **O assistente mostra sucesso sem saber.** `/aplicar` responde antes de terminar, e a rota do Cloudflare devolve `reload: true` fixo. Os selos "Docker" e "CF Reload" saem sempre verdes. A espera final é de 15 segundos fixos. |
| CA-09 | Média | 🟢 | **O assistente cria fichas incompletas.** Não grava `telefone` e deixa `whatsapp_contato` vazio, então o salão fica sem rodapé de contato, sem `/link` para o WhatsApp e sem reconhecer o dono pelo número. E, se nenhuma folga for marcada, o valor vazio é ignorado (PC-05) e o domingo continua fechado. O cadastro automático evita os dois casos. |
| CA-10 | Média | 🟢 | **`pronto` é declarado antes de o túnel reiniciar.** Se o reinício falhar, só o log registra, e o endereço não responde. A fase Docker confirma que os comandos rodaram, não que o salão está saudável. |
| CA-11 | Baixa | 🟢 | Repetições deixam sobras: agenda criada cujo compartilhamento falha não é guardada, e a nova tentativa cria outra; uma falha no meio da fase `config` leva a nova execução a criar um segundo cliente com outro slug. O assistente fora da fila pode disputar porta e arquivo do túnel. |
| CA-12 | Baixa | 🟢 | Se apagar um almoço removido da ficha falhar, o `evento_id` se perde, e o evento continua bloqueando o horário. Há apenas um aviso na hora. |
| CA-13 | Baixa | 🟢 | O fim do teste é gravado e mostrado nas métricas, mas nada o aplica. O teto diário não conta pedidos com erro, e os pedidos `aguardando` não têm limite. Os registros, com dados pessoais, não têm prazo de descarte. |
| CA-14 | Baixa | 🟢 | A resposta 409 revela se um e-mail ou WhatsApp já está cadastrado, dentro do limite de 3 envios por hora. |

### 7.10 Cobertura de testes

🟢 `pausas.test.js` cobre o evento, a sincronização e a chegada do almoço pelo pedido. `seguranca.test.js` cobre caracteres de controle no pedido e no `.env`, mas não o `$`. `acesso.test.js` cobre quais rotas passam pela internet.

🟢 Não há teste de `provisionar.js`, `pedidos-store.js`, `agendas.js`, da escolha do slug, das rotas de pedidos além do acesso, nem do assistente.

### 7.11 Lacunas

- 🔴 Versão do Docker Compose no Zima e se algum `.env` ou pedido já traz `$` no nome (CA-01).
- 🔴 Quais endereços existem no túnel do servidor, que tem mais salões que o repositório (CA-02).
- 🔴 Se há pedidos `pronto` com fases `falhou` (CA-03).
- 🔴 Como o site gera o protocolo; o código dele está em outro repositório.

---

## Módulo 8 — `painel-metricas`

> Analisado em 2026-11-29. Análise do código; as telas não foram abertas e nenhum banco real foi lido.

Coleta eventos dos sites, soma o funil de cada salão e mostra a visão geral e o detalhe de um salão.

| Arquivo | Linhas | Papel |
|---|---|---|
| `painel/lib/metricas.js` | 398 | banco próprio, leitura dos bancos dos salões e cálculos |
| `painel/lib/coletor.js` | 67 | `POST /api/evento` |
| `painel/server.js` `:341-388`, `:401-403` | — | rotas e telas |
| `painel/public/metricas-comum.js` | 198 | período, login, funil e utilitários |
| `painel/public/metricas.html` / `salao.html` | 541 / 369 | visão geral e detalhe |

### 8.1 Fontes

| Fonte | Conteúdo | Acesso |
|---|---|---|
| `painel/metricas.db`, tabela `lp_eventos` | eventos dos sites | leitura e escrita |
| `clientes/<slug>/banco_dados/agendamentos.db` | funil e agendamentos | somente leitura, conexão guardada em memória |
| `.env`, ficha e rota do túnel | expediente, folgas, contato e endereço | leitura |
| Registros de pedidos | situação do teste e contato | leitura pela tela |

### 8.2 Coletor

1. 🟢 Aceita JSON ou texto com JSON, até 2 KB, com `OPTIONS` e CORS aberto.
2. 🟢 Confere, nesta ordem: corpo, token (cabeçalho ou `_token`; sem `METRICS_TOKEN`, recusa tudo), tipo, `sessaoId` (até 64 caracteres) e slug.
3. 🟢 Slug: formato fechado e pasta de cliente existente ou `METRICS_SLUGS_EXTRAS`.
4. 🟢 UTM fora do formato vira vazio.
5. 🟢 Falha de gravação responde `ok`. Limite de 300 por minuto por IP.

🟢 Tipos: 5 de landing page, 9 do funil do cadastro (`cad_vista`, 7 etapas e `cad_enviado`) e `cad_erro_envio`.

### 8.3 Regras de cálculo

| Número | Regra |
|---|---|
| Funil e landing page | 🟢 sessões distintas por tipo |
| Período | 🟢 dias de São Paulo (UTC-3 fixo); sem datas, os últimos 30 |
| Agendamentos | 🟢 linhas **criadas** no período, separadas por status atual |
| Origem no site | 🟢 da sessão inteira, pelo maior `utm_source` dela |
| Serviços | 🟢 8 mais pedidos, pelo texto gravado |
| Mapa de calor | 🟢 dia aberto × faixa de 2 horas do atendimento, com pelo menos 30 dias |
| Ocupação | 🟢 minutos confirmados com atendimento no período ÷ minutos de expediente nos dias abertos, limitada a 100%; considera marcações feitas até 120 dias antes |
| Salão parado | 🟢 no ar e sem agendamento há 7 dias ou mais, com carência para salão criado há menos de 7 |
| Situação | 🟢 pausado, fora do ar, em teste, teste encerrado ou ativo |
| Maior perda | 🟢 maior queda entre passos, com base mínima de 5, ignorando passo pulado |

### 8.4 Telas

- 🟢 **Visão geral:** indicadores, alertas, agendamentos por dia ou semana, funil do cadastro, origens, tabela de salões e os 10 pedidos mais recentes.
- 🟢 **Salão:** indicadores, funil, mapa de calor, serviços e profissionais.
- 🟢 Alertas: salão parado, teste perto do fim ou encerrado, pedido com erro ou aguardando, perda de 30% ou mais no cadastro e erro de envio.
- 🟢 Os textos vindos de fora são escapados.
- 🟢 A tela de métricas é a única interface para reprocessar pedidos.

### 8.5 Parâmetros do ambiente

| Variável | Padrão no código | Efeito |
|---|---|---|
| `METRICS_TOKEN` | vazio | sem ele, o coletor recusa |
| `METRICS_SLUGS_EXTRAS` | `slotme_lp` | sites que não são clientes |
| `METRICAS_DB` | `painel/metricas.db` | local do banco |

### 8.6 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| ME-01 | Média | 🟢 | **Os avisos do pedido não aparecem em nenhuma tela.** A tela mostra o erro só como dica ao passar o mouse e nunca lê `avisos`. Horário achatado por dia (CA-04) e foto recusada passam despercebidos. Um pedido `pronto` com falha (CA-03) não gera alerta. |
| ME-02 | Média | 🟢 | **Não há aviso ativo de pedido com erro ou aguardando.** O painel registra no log e mostra na tela de métricas. Quem não a abre não fica sabendo, enquanto o interessado espera o salão. |
| ME-03 | Média | 🟢 | **Cancelamento e agendamento podem enganar.** Remarcar pelo "2" grava `cancelado`, e a nova marcação conta como outro agendamento: a taxa de cancelamento sobe e o total dobra. Evento apagado direto no Google continua `confirmado`. |
| ME-04 | Baixa | 🟢 código / 🟡 efeito | A conexão com o banco de um salão fica guardada para sempre. Se o cliente for excluído e recriado com o mesmo nome, a tela pode mostrar os dados antigos até o painel reiniciar, e o banco apagado permanece aberto. |
| ME-05 | Baixa | 🟢 código / 🟡 abuso | O token do coletor é usado por páginas públicas, então não é segredo. Dá para inserir eventos falsos dentro do limite por IP. Não há limite total nem descarte de eventos antigos. |
| ME-06 | Baixa | 🟢 | A ocupação não desconta almoço nem horários por profissional, como a própria tela avisa. Sem `FOLGAS` no `.env`, a métrica considera todos os dias abertos, e o motor fecha o domingo. |
| ME-07 | Baixa | 🟢 | A etapa "Escolher profissional" é inflada em salão com uma só pessoa (IN-12). A situação do teste vem do pedido com o mesmo slug, então um slug reaproveitado herda o teste errado. |

### 8.7 Cobertura de testes

🟢 `metricas.test.js` cobre período, contagem distinta, fuso, bloco do site, série diária e detalhe do salão. `coletor.test.js` cobre tipos, slugs, corpo, token e UTM.

🟢 Não há teste das telas nem da leitura de um banco de salão antigo.

### 8.8 Lacunas

- 🔴 Se os sites dos salões enviam eventos de landing page.
- 🔴 Se há cópia de segurança de `metricas.db`.

---

## Módulo 9 — `infra-deploy`

> Analisado em 2026-11-29. Análise dos arquivos do repositório. O servidor não foi acessado: o que existe no Zima pode ser diferente.

Imagens, containers, rede, túnel e scripts de operação.

| Arquivo | Linhas | Papel |
|---|---|---|
| `app/Dockerfile` / `painel/Dockerfile` | 16 / 26 | imagens |
| `app/.dockerignore` / `painel/.dockerignore` | 19 / 9 | o que fica fora das imagens |
| `clientes/*/docker-compose.yml` | 48 | `app` e `cron` de um salão |
| `dispatcher/`, `waha/`, `painel/` `docker-compose.yml` | 31 / 32 / 26 | serviços compartilhados |
| `cloudflared_config.yml` | 29 | rotas do túnel |
| `scripts/*.sh`, `scripts/testar-agendas.js` | — | operação |
| `.gitattributes`, `.gitignore` | 5 / 75 | fim de linha e o que não é versionado |

### 9.1 Topologia

| Container | Imagem | Porta publicada | Dados montados |
|---|---|---|---|
| `<slug>-app` | `motor-agendamento:v1` | `PORTA_EXTERNA` → 3000 | banco, ficha, fotos, credencial do Google |
| `<slug>-cron` | `motor-agendamento:v1` | — | banco, ficha, credencial |
| `webhook-dispatcher` | `motor-agendamento:v1` | — | `clientes/` somente leitura |
| `waha` | `devlikeapro/waha:latest` | 21465 → 3000 | sessões |
| `painel-slotme` | `painel-slotme:v1` | 8099 → 3000 | projeto inteiro, socket do Docker, `/DATA/.docker` |
| `cloudflared` | fora do repositório | — | configuração do túnel |

🟢 Motor, distribuidor e WAHA compartilham a rede externa `agenda-net`. O painel não entra nela.

🟢 No repositório, o túnel publica o painel (só o cadastro), os salões, o site e outros projetos no mesmo servidor, e termina em 404. Há também uma rota `/crm` para a porta 8100.

### 9.2 Persistência

| Dado | Onde | No Git |
|---|---|---|
| Banco de cada salão | `clientes/<slug>/banco_dados/` | não |
| Ficha, `.env` e fotos | `clientes/<slug>/` | não |
| Pedidos e métricas | `painel/pedidos/`, `painel/metricas.db` | não |
| Sessão do WhatsApp | `waha/sessions/` | não |
| Credencial do Google | `app/credentials.json` | não |

### 9.3 Publicação

| Mudança | Ação (regra do `CLAUDE.md`) |
|---|---|
| Código do motor | reconstruir a imagem e `up -d` em cada salão; o distribuidor usa a mesma imagem e também precisa ser recriado |
| Código do painel | reconstruir `painel-slotme:v1` e recriar |
| Ficha | `atualizar-cliente.sh` (up, seed e restart) |
| Só textos | `restart` |
| Só `.env` | `up -d --force-recreate` |

🟢 Não há pipeline automático. A publicação é manual.

### 9.4 Scripts

| Script | O que faz |
|---|---|
| `novo-cliente.sh` | confere tema e perfil, copia o molde e preenche identidade, porta e `WEBHOOK_TOKEN` |
| `atualizar-cliente.sh` | `up -d`, seed e `restart` |
| `trocar-chave-waha.sh` | simula por padrão; com `--aplicar`, troca a chave no WAHA, no painel e nos salões, com cópias dos arquivos, recria os containers e confere a sessão; não imprime a chave |
| `testar-agendas.js` | cria, compartilha ou apaga uma agenda de teste |

🟢 `.sh` está em LF no índice e na cópia local, conforme o `.gitattributes`. No Git, os arquivos não têm permissão de execução.

### 9.5 Pontos de atenção

Encontrados por leitura. Nenhum foi reproduzido em execução.

| # | Gravidade | Conf. | Observação |
|---|---|---|---|
| IF-01 | **Alta** | 🟢 repositório / 🔴 servidor | **Não há cópia de segurança automática.** Bancos, fichas, `.env`, fotos, pedidos e sessão do WhatsApp existem só no servidor. A documentação pede cópia periódica dos bancos e fotos à mão, e o repositório não tem script. Uma falha de disco perderia os agendamentos e a configuração dos salões. 🔴 Se há rotina no Zima. |
| IF-02 | **Alta** | 🟢 repositório / 🔴 servidor | **Nada vigia o sistema.** Não há `healthcheck` nem alerta. `restart: unless-stopped` só age se o processo terminar. Sessão do WhatsApp caída, `cron` travado ou distribuidor com erro param as mensagens de todos ou de um salão sem aviso (ver NO-01). |
| IF-03 | Média | 🟢 | **Uma credencial do Google para todos.** O mesmo `credentials.json` é montado em cada container de salão e usado pelo painel. Quem comprometer um container alcança as agendas de todos os salões. |
| IF-04 | Média | 🟢 desenho | **O painel tem poder total sobre o servidor e recebe pedidos da internet.** Ele monta o socket do Docker, roda como root e pode abrir um container privilegiado. As três rotas públicas estão no mesmo processo, então uma falha nelas tem alcance sobre o servidor inteiro. |
| IF-05 | Média | 🟢 código / 🔴 servidor | **O painel altera um arquivo versionado.** Ele escreve em `cloudflared_config.yml`, o que pode causar conflito no `git pull`. O repositório não tem todos os salões do servidor. E a alternativa de reinício copia esse arquivo por cima de `/etc/cloudflared/config.yml`. |
| IF-06 | Média | 🟢 | **Os scripts não funcionam de onde estão** (confirma o A5). `novo-cliente.sh` e `atualizar-cliente.sh` procuram `clientes/` ao lado de si, mas ficam em `scripts/`. A documentação usa `./novo-cliente.sh`. `trocar-chave-waha.sh` calcula o caminho certo. |
| IF-07 | Média | 🟢 | **`novo-cliente.sh` cria um cliente incompleto.** Ficam a chave de exemplo do WAHA, o modo `desativado`, endereços de exemplo e nenhum `AGENDA_ICS_SEGREDO`. Não confere o formato do slug nem se a porta está livre. O fluxo do `CLAUDE.md` ainda cita instância no gerenciador, da época da Evolution. |
| IF-08 | Média | 🟢 repositório / 🔴 servidor | **Os logs guardam dados pessoais e o repositório não define rotação.** Telefones e textos de mensagens vão para o log (WA-03), e os arquivos compose não definem limite nem prazo. 🔴 Configuração do Docker no Zima. |
| IF-09 | Baixa | 🟢 | `waha:latest` pode mudar numa nova baixa de imagem, e a imagem do motor reaproveita a etiqueta `v1`: voltar atrás depende de ter guardado uma cópia antes (§8.4 da documentação). |
| IF-10 | Baixa | 🟢 regra / 🔴 servidor | `painel/.dockerignore` agora exclui os backups do `.env` e os pedidos (resolve o A10 no repositório), mas não exclui `*.db`: `metricas.db` entra na imagem se estiver na pasta durante o build. |
| IF-11 | Baixa | 🟢 | As portas dos salões, do WAHA e do painel ficam abertas na rede local. No acesso direto, com `trust proxy`, os limites por IP podem ser contornados. As imagens rodam como root. |
| IF-12 | Baixa | 🟢 | Nem as imagens nem o molde definem `TZ`, a origem do MA-05 e do NO-10. |

### 9.6 Cobertura de testes

🟢 Não há teste dos scripts, dos arquivos compose nem das imagens.

### 9.7 Lacunas

- 🔴 Se há cópia de segurança no Zima e se a restauração já foi testada (IF-01).
- 🔴 Versão do Docker Compose do Zima (CA-01).
- 🔴 Estado real do túnel e das cópias dos scripts na raiz do servidor.

---

## Consolidado da escavação

> 9 de 9 módulos analisados em 2026-11-29. As gravidades são uma avaliação feita pela leitura do código.

### Crítica e altas em aberto

| Prioridade | Item | Resumo |
|---|---|---|
| Alta, exposta na internet | MA-02 | `POST /agendamento` confia no navegador |
| Alta, exposta na internet | NO-02 | texto de terceiros enviado pelo número do SlotMe |
| Alta, salão errado | CA-02 | cadastro novo pode receber o endereço de outro salão |
| Alta, salão errado | PC-03 | endereço de cliente excluído pode abrir outro salão |
| Alta, privacidade | AG-01 | link individual pode mostrar a agenda de outra pessoa |
| Alta, perda de dados | PC-01 / NO-03 | salvar a ficha apaga campos |
| Alta, perda de dados | PC-02 | salvar a ficha quebra mensagens de várias linhas |
| Alta, perda de dados | IF-01 | sem cópia de segurança automática no repositório |
| Alta, falha silenciosa | NO-01 | lembrete da véspera não é tentado de novo |
| Alta, falha silenciosa | IF-02 | nada vigia o sistema |
| Alta, resposta ignorada | WA-01 | nono dígito |
| Alta, cadastro | CA-03 | `pronto` com falha não pode ser reprocessado |
| Alta, cadastro | CA-04 | horários por dia abrem o salão quando está fechado |

### Resolvida desde a primeira análise

- MA-01 (resposta do WhatsApp no agendamento errado): corrigida pelos PRs #1 e #2.
- CA-01 (cadastro público podia expor segredos pelo `$` no nome do negócio): corrigida pelo PR #3 (`486b402`).
- CA-05 (texto do cadastro público entrava na página sem escape): corrigida pelo PR #4 (`9bff85b`).

### Questões entre módulos que foram respondidas

| Origem | Resposta |
|---|---|
| MA-07 (IDs por posição) | o painel renumera a cada gravação; efeito novo em AG-01 |
| MA-12 e IN-08 (escape) | o cadastro público não filtra marcação: CA-05 |
| NO-03 (alcance) | confirmado e ampliado em PC-01 |
| 3.10 (validação de horários) | não há: PC-07 |
| WA-11 (o que o link mostra) | agenda completa, com nome e telefone: AG-02 |
| A5 do inventário (scripts) | confirmado: IF-06 |

### Limites desta fase

- 🟢 A análise é estática. Os testes automatizados não foram executados nos módulos 4 a 9.
- 🟢 A única execução foi o `docker compose config` do CA-01, nesta máquina, com valores fictícios.
- 🔴 O servidor não foi acessado. Os itens marcados como "servidor" dependem de conferência no Zima.
