# Agendamento online — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Formatos das requisições: `contracts.md`.

## Interface

| Método | Caminho | Entrada | Saída | Status |
|--------|---------|---------|-------|--------|
| GET | `/profissionais` | — | lista de `{id, nome, foto_url}` | 200, 429 |
| GET | `/servicos` | `profissionalId?` | lista de `{id, nome, duracao_min, valor}` | 200, 400, 429 |
| GET | `/horarios-disponiveis` | `profissionalId`, `data`, `duracaoMin?` | `{data, horarios, motivo?}` | 200, 400, 404, 429, 500 |
| GET | `/dias-disponiveis` | `profissionalId`, `inicio`, `fim`, `duracaoMin?` | `{disponiveis}` | 200, 400, 404, 429, 500 |
| POST | `/agendamento` | corpo JSON | `{ok, eventId}` | 201, 400, 404, 409, 413, 429, 500 |
| POST | `/evento` | `{sessaoId, tipo}` | `{ok}` | 200, 400, 429 |

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `gerarSlotsDoDia` | `(dataISO, duracao, ocupados, agora, cfg)` | `[{inicio, fim, label}]` | 🟢 pura; `cfg = {inicioHora, fimHora, slotStep, antecedenciaMin, offset, tz}` |
| `getCalendarClient` | `(subject = null)` | cliente Calendar v3 | 🟢 um por `subject`; as rotas não passam `subject` |
| `inicioHojeSP` | `()` | `Date` | 🟢 00:00 de hoje no fuso do salão |

## Fluxo Principal

### 1. Calcular os horários de um dia 🟢

```text
minInicio = agora + antecedenciaMin
cursor    = dataISO às inicioHora:00 (com offset)
limite    = dataISO às fimHora:00    (com offset)
blocos    = ocupados convertidos em datas, uma vez só

enquanto cursor < limite:
    fim = cursor + duracao
    se fim <= limite
       e não existe bloco com (cursor < bloco.end e fim > bloco.start)
       e cursor >= minInicio:
           incluir { inicio: cursor em ISO UTC, fim: fim em ISO UTC,
                     label: "HH:MM" no fuso do salão }
    cursor += slotStep
```

### 2. `GET /horarios-disponiveis` 🟢

Ordem das verificações; a primeira que falhar encerra.

1. `profissionalId` e `data` presentes, senão 400.
2. `profissionalId` inteiro ≥ 1, senão 400.
3. Profissional existe, senão 404.
4. `data` entre hoje e hoje + `JANELA_DIAS`; fora disso, **200** com lista vazia e `motivo`.
5. Não é folga; senão, lista vazia com `motivo`.
6. Não é hoje com bloqueio ligado; senão, lista vazia com `motivo`.
7. `freeBusy` de `data` 00:00:00 a 23:59:59, montados **sem deslocamento** (MA-05).
8. Gera os horários com `duracaoMin` (padrão 40).

### 3. `GET /dias-disponiveis` 🟢

1. `profissionalId`, `inicio` e `fim` presentes, senão 400. Aqui o ID **não** é validado como inteiro.
2. Profissional existe, senão 404.
3. Recorta o intervalo para a janela. Se ficar invertido, devolve `{disponiveis: []}`.
4. Um `freeBusy` de `inicio` até `fim` + 1 dia, com deslocamento.
5. Para cada dia, de 24 em 24 horas: pula folga e, se bloqueado, hoje; inclui o dia se o cálculo devolver ao menos um horário.

### 4. `POST /agendamento` 🟢

**Validações, nesta ordem:**

| # | Verificação | Falha |
|---|---|---|
| 0 | limite por IP (antes da rota) | 429 `Muitas tentativas. Aguarde alguns minutos e tente novamente.` |
| 1 | `profissionalId`, `clienteNome`, `clienteTelefone`, `inicio`, `fim` preenchidos | 400 `Campos obrigatórios ausentes` |
| 2 | nome com 2 palavras ou mais | 400 `Informe nome e ao menos um sobrenome` |
| 3 | telefone casa com `^55\d{10,11}$` | 400 `Telefone inválido` |
| 4 | `inicio` ≥ hoje 00:00 e < hoje + (`JANELA_DIAS` + 1) dias | 400 `Data fora do período disponível.` |
| 5 | `inicio` ≥ agora + antecedência | 400 `Esse horário não respeita a antecedência mínima. Escolha outro.` |
| 6 | profissional existe | 404 `Profissional não encontrado` |
| 7 | `freeBusy` de `inicio` a `fim` sem blocos | 409 `Esse horário acabou de ser ocupado. Escolha outro.` |

**Efeitos, nesta ordem:**

1. Monta o evento:
   - título: `<servicoNome> - <clienteNome>`;
   - descrição: quatro linhas, `Cliente:`, `Telefone:`, `Serviço:`, `Valor: R$ <valor com 2 casas, 0 se ausente>`;
   - início e fim como recebidos, com `timeZone` do salão.
2. Insere na agenda do profissional.
3. Se houver agenda central diferente, insere a cópia, **aguardando** para obter o ID; erro só vai para o log.
4. Grava em `agendamentos`: IDs dos dois eventos, profissional, serviço, nome, telefone, início e fim. `status` e marcas de lembrete usam o padrão do banco.
5. Formata data e hora no fuso do salão e pega o primeiro nome.
6. Dispara a confirmação por WhatsApp **sem esperar**.
7. Dispara o aviso `novo` à gestão **sem esperar**.
8. Se houver `sessaoId`, grava o evento `agendamento_criado`; erro só vai para o log.
9. Responde 201 `{ok: true, eventId}`.

### 5. Página 🟢

```mermaid
flowchart LR
    P1["1 Profissional"] --> P2["2 Serviço"]
    P2 --> P3["3 Dia e horário"]
    P3 --> P4["4 Nome e WhatsApp"]
    P4 --> P5["5 Resumo"]
    P5 -->|"201"| S["Sucesso"]
    P5 -->|"erro"| P5
```

| Passo | "Avançar" habilita quando | Ao escolher |
|---|---|---|
| 1 | há profissional | limpa horário e dias; carrega os serviços dele |
| 2 | há ao menos um serviço | limpa horário e dias; com um só permitido, avança em 200 ms |
| 3 | há horário | clicar no dia busca os horários |
| 4 | nome e telefone válidos | erro aparece ao sair do campo |
| 5 | o botão "Avançar" some; usa "Confirmar Agendamento" | — |

- As abas só voltam. A barra de abas não aparece no passo 1.
- Ao entrar no passo 3, carrega os dias do mês exibido e, se já houver dia escolhido, os horários.
- Calendário: de hoje a hoje + **30 dias fixos**, no fuso **do aparelho** (MA-09, IN-10).
- Telefone: máscara `(XX) XXXXX-XXXX`; guardado sem o `55`, que é acrescentado no envio.
- Dois serviços: clicar marca ou desmarca; um terceiro clique é ignorado.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Falha ao carregar profissionais | `Não foi possível carregar as profissionais.` | 🟢 |
| Profissional sem serviços | `Nenhum serviço cadastrado.` | 🟢 |
| Lista de horários vazia | mostra `motivo` ou `Nenhum horário livre nesta data. Tente outro dia.` | 🟢 |
| 429 ou 500 na lista de horários | aparece como falta de vaga (IN-03) | 🟢 |
| 429 ou 500 no calendário | todos os dias ficam bloqueados (IN-02) | 🟢 |
| Falha de rede no calendário | todos os dias ficam clicáveis | 🟢 |
| Recusa na confirmação | mostra o `erro` no passo 5 e reativa o botão | 🟢 |
| `data` ou `inicio` ilegível na listagem | 500 | 🟡 pela leitura |
| `duracaoMin` não numérico | lista vazia | 🟡 pela leitura |
| `clienteNome` que não é texto | 500 | 🟡 pela leitura |
| Evento criado e gravação no banco falha | 500; o evento permanece na agenda (MA-08) | 🟢 |

## Carga da ficha (`seed.js`) 🟢

1. Exige `CAMINHO_DADOS_JSON`, arquivo existente, JSON válido e ao menos um profissional; senão encerra com código 1.
2. Apaga `profissionais` e `servicos`.
3. Para cada profissional, `id = p.id` ou, se vazio, posição + 1. Campos opcionais vazios viram nulo.
4. Insere os serviços com o `profissional_id`.
5. Imprime o total. Não toca em `agendamentos` nem em `eventos`.

Sem transação (MA-06).

## Configuração 🟢

| Variável | Padrão | Efeito |
|---|---|---|
| `TIMEZONE` / `TIMEZONE_OFFSET` | `America/Sao_Paulo` / `-03:00` | fuso |
| `EXPEDIENTE_INICIO` / `EXPEDIENTE_FIM` | 9 / 19 | horas inteiras |
| `SLOT_STEP_MIN` | 30 | passo; **0 trava o laço** (MA-10) |
| `ANTECEDENCIA_AGENDAMENTO_MIN` | 120 | 0 desliga |
| `BLOQUEAR_DIA_ATUAL` | desligado | só `true` liga |
| `FOLGAS` | `0` | dias fechados, separados por vírgula; vazio abre todos |
| `JANELA_DIAS` | 30 | dias à frente |
| `CALENDAR_CENTRAL` | vazio | `negocio.calendar_central` tem prioridade |
| `GOOGLE_CREDENTIALS_PATH` | — | obrigatório para o servidor subir |
| `CAMINHO_DADOS_JSON`, `DB_PATH` | — / `agendamentos.db` | ficha e banco |
| `CORS_ORIGIN` | vazio | vazio libera qualquer origem |

Da ficha: `negocio.calendar_central`, `negocio.permitir_dois_servicos` (só o booleano `true`) e `profissionais[]`.

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Google Calendar (conta de serviço) | `freeBusy` e `events.insert` | 🟢 |
| SQLite (`better-sqlite3`) | profissionais, serviços, agendamentos, eventos | 🟢 |
| `lembretes-e-respostas-whatsapp` | envio da confirmação | 🟢 |
| `avisos-a-gestao` | aviso de novo agendamento | 🟢 |
| `personalizacao-por-cliente` | HTML, tema, textos e `window.__CFG` | 🟢 |

## Decisões de Design Identificadas

| Decisão | Evidência | ADR | Conf. |
|---------|---------------------|---|-----------|
| O Google decide a disponibilidade | rotas de consulta | 0002 | 🟢 |
| Serviço por profissional e grade fixa | `db.js`, `utils.js` | 0003 | 🟢 |
| Cópia central opcional e tolerante a falha | `POST /agendamento` | 0008 | 🟢 |
| Cálculo de horários em função pura, sem ambiente | `utils.js` | — | 🟢 |
| Confirmação sem espera | `POST /agendamento` | 0006 | 🟢 |
| O servidor registra o fim do funil | comentário em `POST /agendamento` | — | 🟢; a rota `/evento` também aceita o tipo (MA-11) |

## Estado Interno

| Onde | O quê | Conf. |
|---|---|---|
| Processo | configuração e `negocio` lidos ao subir; contadores de limite; clientes do Google | 🟢 |
| Banco | ver `../erd-complete.md` §1 | 🟢 |
| Navegador, em memória | passo, profissional, serviços, data, horário, nome, telefone, dias disponíveis | 🟢 |
| `sessionStorage` | `slotme_sid` | 🟢 |

🟢 Profissionais e serviços são lidos do banco a cada requisição; expediente e identidade exigem reiniciar o processo.

## Observabilidade

- 🟢 Erros no console, com prefixo: `[horarios-disponiveis]`, `[dias-disponiveis]`, `[agendamento]`, `[agendamento] envio whatsapp:`, `[evento agendamento_criado]`, `[evento]`.
- 🟢 A marcação bem-sucedida não gera linha de log própria.
- 🟢 Funil: `pagina_vista`, `profissional_selecionado`, `servico_selecionado`, `horario_selecionado`, `dados_preenchidos` (página) e `agendamento_criado` (servidor).
- 🟢 Não há métricas de tempo, `healthcheck` nem rastreamento.

## Riscos e Lacunas

- 🔴 Comportamento real do `freeBusy` para agenda sem acesso (MA-04).
- 🔴 Fuso dos containers no servidor, que define o efeito de MA-05.
- 🟡 Os fluxos de entrada inválida da tabela de alternativas não foram executados.
