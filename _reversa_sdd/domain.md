# Domínio — SlotMe

> Gerado pelo Reversa Detetive.
> Escala: 🟢 CONFIRMADO no código, no Git ou na documentação · 🟡 INFERIDO · 🔴 LACUNA, precisa de validação humana.
> Análise estática: nada foi executado e o servidor não foi acessado.
> Relacionados: `state-machines.md`, `permissions.md`, `adrs/`, `questions.md`.

## Base desta análise

- O código lido é o da branch `instala-reversa`.
- 🟢 A `main` no GitHub (`9bff85b`) está à frente dela, com os PRs #3 (CA-01, `$` no `.env`) e #4 (CA-05, texto sem escape na página). Os PRs #1 a #4 constam como mesclados.
- 🟢 O `code-analysis.md` foi atualizado em 2026-12-01 e marca CA-01 e CA-05 como corrigidas. Aqui as duas são tratadas como **corrigidas na `main`**; a branch `instala-reversa` ainda não as tem.
- 🟡 Segundo o registro da sessão de publicação, as duas correções foram publicadas em 2026-11-29. Isso não foi conferido no servidor.

## 1. O negócio em uma frase

🟢 Agendamento online para salões e profissionais de atendimento com hora marcada: o cliente final marca pelo navegador, o horário vai para a agenda Google de quem atende, e o WhatsApp confirma, lembra e recebe cancelamentos.

🟢 O SlotMe é vendido para vários salões a partir de um único código; cada salão tem containers, banco e endereço próprios.

🟢 **Modelo comercial depois do teste.** Existe teste de 30 dias (`pedidos-store.js`), mas o código não tem plano, cobrança, "cliente pagante" nem bloqueio ao fim do prazo. Segundo o dono do produto (2026-11-29), por ora a conferência é **manual**, e a intenção é ligar uma API de pagamentos para automatizar. Os planos ainda não foram definidos.

🟢 **Salões reais** (dono do produto, 2026-11-29): Bya, Julia e Studio James Barber. Os demais são de teste. O repositório não cita o Studio James Barber; a pasta e o endereço dele não foram informados.

## 2. Glossário

### 2.1 Palavras com dois sentidos

| Palavra | Sentido 1 | Sentido 2 |
|---|---|---|
| **cliente** | o **salão** que usa o SlotMe (`clientes/<slug>/`, variável `CLIENTE`) | o **cliente final** que marca horário (`cliente_nome`, `cliente_telefone`) |
| **pausa** | o **almoço** do profissional (`profissionais[].pausa`) | **pausar o salão**: parar os containers no painel |
| **antecedência** | prazo mínimo para **marcar** (`ANTECEDENCIA_AGENDAMENTO_MIN`, 120) | quando sai o **lembrete** (`ANTECEDENCIA_MIN`, 60) |
| **cadastro** | o do **site SlotMe** (automático, público) | o **assistente** do painel (`cadastro.js`, só na rede local) |
| **confirmado** | status com que todo agendamento **nasce** | mensagem enviada quando o cliente final responde `1` |

Neste documento: **salão** é o assinante do SlotMe e **cliente final** é quem marca.

### 2.2 Pessoas

| Termo | Definição |
|---|---|
| Salão | 🟢 negócio assinante. Pode ser de uma pessoa só. Há 7 perfis de vocabulário (barbeiro, terapeuta, tatuador etc.) |
| Dono (ou dona) | 🟢 responsável pelo salão: informa o e-mail, recebe o convite das agendas e os avisos. Não tem login no sistema |
| Profissional | 🟢 quem atende. Tem agenda Google, serviços e, opcionalmente, foto, almoço e aviso no Telegram |
| Cliente final | 🟢 quem marca. Identificado só por nome e telefone; não tem conta |
| Administração do SlotMe | 🟢 quem opera o painel e o servidor |

### 2.3 Agenda

| Termo | Definição |
|---|---|
| Serviço | 🟢 nome, duração e valor. Pertence a **um** profissional; dois profissionais com o mesmo serviço têm duas entradas |
| Agendamento | 🟢 um horário de um cliente final com um profissional |
| Pendente | 🟢 agendamento `confirmado` cujo **fim** ainda não passou, mesmo que já tenha começado (`pendentes.js`) |
| Expediente | 🟢 hora de abrir e de fechar, em horas cheias, iguais em todos os dias e para todos |
| Folga | 🟢 dia da semana fechado (0 = domingo) |
| Passo da grade | 🟢 de quantos em quantos minutos um serviço pode **começar** |
| Janela | 🟢 quantos dias à frente dá para marcar |
| Agenda central | 🟢 cópia opcional de todos os agendamentos numa agenda do salão; só recebe, não define disponibilidade |
| Almoço | 🟢 série semanal "Almoço" na agenda Google do profissional |
| Agenda por assinatura | 🟢 calendário `.ics` somente leitura, por link secreto, para o dono e para cada profissional |

### 2.4 Mensagens

| Termo | Definição |
|---|---|
| Número central | 🟢 um único WhatsApp do SlotMe que fala por todos os salões |
| Prefixo | 🟢 `[Nome do salão]` no começo da mensagem no número central |
| Distribuidor | 🟢 serviço que recebe as respostas do número central e entrega aos salões |
| Confirmação, véspera, lembrete próximo | 🟢 mensagens enviadas ao marcar, no dia anterior e cerca de 1 hora antes |
| Aviso à gestão | 🟢 notificação de novo, remarcado ou cancelado ao salão (Telegram e WhatsApp) e ao profissional (Telegram) |
| Boas-vindas | 🟢 resposta ao "oi" do dono, com o link da página e o da agenda |

### 2.5 Operação

| Termo | Definição |
|---|---|
| Motor | 🟢 o código único em `/app`, imagem `motor-agendamento:v1` |
| Ficha | 🟢 `dados.json`: negócio, profissionais, serviços e mensagens |
| Aplicar | 🟢 subir os containers, carregar a ficha no banco (seed) e reiniciar |
| Slug | 🟢 identificador do salão: nome da pasta, dos containers e, no cadastro automático, do subdomínio |
| Pedido | 🟢 um cadastro recebido do site |
| Protocolo | 🟢 `SLT-XXXXXX`, gerado pelo site; identifica o pedido e o dono no WhatsApp |
| Chave de status | 🟢 segredo devolvido a quem enviou o pedido; libera o link da agenda |
| Fase | 🟢 etapa da criação automática: configuração, agendas, almoço, fotos, Docker e DNS |
| Teto diário | 🟢 limite de criações automáticas em 24 horas (padrão 5) |
| Salão parado | 🟢 no ar e sem agendamento há 7 dias ou mais |

## 3. Regras de negócio

Os códigos entre parênteses (MA-02, WA-01 etc.) apontam para os pontos de atenção do `code-analysis.md`.

### 3.1 Marcar um horário

| ID | Regra | Conf. |
|---|---|---|
| RN-01 | O cliente final marca sem conta e sem confirmar o telefone | 🟢 |
| RN-02 | Exige nome e ao menos um sobrenome | 🟢 |
| RN-03 | A página aceita só celular brasileiro; o servidor aceita também 10 dígitos | 🟢 |
| RN-04 | Cada serviço pertence a um profissional: primeiro se escolhe quem, depois o quê | 🟢 |
| RN-05 | O salão pode permitir **até dois** serviços do mesmo profissional; nomes, durações e valores são somados e viram um agendamento só | 🟢 |
| RN-06 | A disponibilidade vem **somente** da agenda Google do profissional escolhido. Evento criado à mão bloqueia o horário | 🟢 |
| RN-07 | O horário precisa caber inteiro no expediente. Encostar em outro compromisso é permitido; não há intervalo entre atendimentos | 🟢 |
| RN-08 | O início respeita o passo da grade (30 min), seja qual for a duração | 🟢 |
| RN-09 | Marcação com no mínimo 120 minutos de antecedência (padrão) | 🟢 |
| RN-10 | Marcação até 30 dias à frente (padrão) | 🟢 |
| RN-11 | Folga fecha o dia inteiro. Domingo é o padrão | 🟢 |
| RN-12 | O salão pode bloquear marcações para o próprio dia | 🟢 no motor; o painel não grava a opção (PC-04) |
| RN-13 | Antes de gravar, o intervalo é conferido de novo; se ocupado, a marcação é recusada. Não há reserva durante o preenchimento (MA-03) | 🟢 |
| RN-14 | Limite de 5 tentativas de marcação por IP a cada 15 minutos | 🟢 |
| RN-15 | O agendamento nasce `confirmado`; não há aprovação do salão | 🟢 |
| RN-16 | O valor não é guardado no banco; fica só na descrição do evento. Não há pagamento, sinal nem faturamento | 🟢 |
| RN-17 | As regras RN-07 a RN-12 valem para a **lista** de horários. Na gravação, o servidor confere só janela, antecedência e agenda livre, e aceita do navegador o fim, o serviço e o valor (MA-02) | 🟢 |

### 3.2 Confirmar, cancelar e remarcar

| ID | Regra | Conf. |
|---|---|---|
| RN-18 | O cliente final cancela ou remarca **apenas pelo WhatsApp** (`2` ou `3`); a página não tem essa função | 🟢 |
| RN-19 | **Não há prazo para cancelar.** Vale até o fim do atendimento, inclusive durante ele. Os 120 minutos da RN-09 valem só para **marcar**. O dono do produto esperava que também valessem para cancelar (D-06) | 🟢 |
| RN-20 | Não há multa, limite de cancelamentos nem registro de falta | 🟢 |
| RN-21 | "Remarcar" é cancelar e mandar o link para marcar de novo; não há vínculo entre o horário antigo e o novo (ME-03) | 🟢 |
| RN-22 | Com mais de um pendente, `2` e `3` **não cancelam nada**: o cliente final recebe a lista com o contato de cada salão | 🟢 |
| RN-23 | O horário só é dado como cancelado depois de sair da agenda Google. Se a agenda falhar, ele continua marcado e o cliente é orientado a falar com o salão. Evento que já não existe conta como removido | 🟢 |
| RN-24 | A resposta `1` não muda dado nem avisa o salão: o sistema não sabe quem confirmou presença (WA-09) | 🟢 |
| RN-25 | `2` e `3` cancelam sem pedir confirmação, a qualquer momento, mesmo sem lembrete anterior | 🟢 |
| RN-26 | **O banco não acompanha a agenda.** Se o salão apagar ou mover um evento direto no Google, o agendamento continua `confirmado` no horário antigo e os lembretes continuam saindo com esse horário. O cron nunca consultou o Google, nem nesta branch, nem na `main`, nem no histórico do arquivo. Em um evento movido, a resposta `2` ou `3` apaga pelo identificador, ou seja, apaga o horário **novo**. O comportamento desejado é outro (D-01) | 🟢 código (o cron lê só o banco e nada sincroniza) / 🔴 ocorrência |
| RN-27 | Não há função para o salão cancelar pelo sistema. A consequência é a RN-26: cancelar pelo Google libera o horário, mas não para os lembretes | 🟢 |
| RN-28 | Não há estado de "atendido" nem de "faltou": horário passado continua `confirmado` | 🟢 |

### 3.3 Mensagens

| ID | Regra | Conf. |
|---|---|---|
| RN-29 | Todos os salões no modo central falam por um número só; o prefixo identifica o salão | 🟢 |
| RN-30 | A confirmação sai ao marcar; a tela não espera o envio | 🟢 |
| RN-31 | Véspera às 21h (padrão) para quem tem horário no dia seguinte; lembrete próximo entre 45 e 75 minutos antes (padrão) | 🟢 |
| RN-32 | Cada lembrete sai uma vez; só é marcado como enviado se o envio der certo. Não há nova tentativa programada (NO-01) | 🟢 |
| RN-33 | Para não parecer robô: pausa antes de cada envio, 30 a 120 s entre mensagens em lote e 10 variações por tipo | 🟢 |
| RN-34 | O salão pode trocar os textos, por tipo | 🟢 |
| RN-35 | Resposta de quem não tem horário em um salão: no modo central, o salão fica em silêncio | 🟢 |
| RN-36 | Segundo a documentação, o número central não consegue **iniciar** conversa com quem nunca escreveu para ele (erro 463) | 🔴 ver a contradição C-01 |
| RN-37 | As boas-vindas existem como **resposta** ao "oi" do dono, para não esbarrar no bloqueio da RN-36 | 🟢 |

### 3.4 Agendas

| ID | Regra | Conf. |
|---|---|---|
| RN-38 | Uma única conta de serviço do Google acessa as agendas de todos os salões | 🟢 |
| RN-39 | Dois modelos convivem: o salão compartilha a própria agenda (antigos) ou o sistema cria uma por profissional e convida o dono (cadastro novo) | 🟢 |
| RN-40 | O dono e o profissional recebem permissão de **edição**, nunca de propriedade; a administração também | 🟢 |
| RN-41 | Excluir um salão **não apaga** as agendas | 🟢 |
| RN-42 | Agenda central só quando diferente da agenda do profissional; falha na cópia não desfaz o agendamento | 🟢 |
| RN-43 | Agenda por assinatura é somente leitura e lê o Google, para mostrar também bloqueios manuais. Quem tem o link vê nomes e telefones | 🟢 |
| RN-44 | O almoço bloqueia só a agenda do profissional dono dele | 🟢 |

### 3.5 Entrada de um salão

| ID | Regra | Conf. |
|---|---|---|
| RN-45 | O site cria o salão **sem aprovação humana**, até o teto de 5 em 24 horas; acima disso o pedido espera liberação | 🟢 |
| RN-46 | Exige aceite do termo do teste e da LGPD | 🟢 |
| RN-47 | E-mail só Gmail ou iCloud: Gmail recebe o convite da agenda Google; iCloud usa a agenda por assinatura | 🟢 |
| RN-48 | Um salão por e-mail e por WhatsApp. Só um pedido com `erro` libera os dois para novo cadastro; excluir o salão não libera (PC-08) | 🟢 |
| RN-49 | De 1 a 10 profissionais e de 1 a 30 serviços; duração de 5 a 600 minutos; preço maior que zero | 🟢 |
| RN-50 | Horários diferentes por dia viram um só, o mais amplo; meia hora é arredondada para fora (CA-04) | 🟢 |
| RN-51 | Salão do cadastro automático nasce no número central, com prefixo | 🟢 |
| RN-52 | O endereço sai do nome do negócio, sem repetir pasta existente nem nome reservado (ver CA-02) | 🟢 |
| RN-53 | Falha em agendas, almoço ou foto não impede o salão de ficar `pronto`; falha em configuração, Docker ou DNS impede | 🟢 |
| RN-54 | O teste dura 30 dias. O fim só aparece nas métricas; **nada é desligado** | 🟢 |
| RN-55 | Texto vindo do cadastro público é tratado como não confiável: sem caracteres de controle; na `main`, sem `$` no nome do negócio e com escape ao entrar na página | 🟢 |

### 3.6 Identidade visual

| ID | Regra | Conf. |
|---|---|---|
| RN-56 | Aparência (tema) e vocabulário (perfil) são escolhas independentes | 🟢 |
| RN-57 | 8 temas prontos ou cor própria, da qual a paleta é calculada | 🟢 |
| RN-58 | Sem perfil válido, valem os rótulos do tema (ver C-03) | 🟢 |

### 3.7 Acompanhamento

| ID | Regra | Conf. |
|---|---|---|
| RN-59 | O funil conta **pessoas** (sessões distintas), não cliques | 🟢 |
| RN-60 | Os dias das métricas são os de São Paulo | 🟢 |
| RN-61 | Salão parado: no ar e 7 dias sem agendamento; pedido com menos de 7 dias não conta | 🟢 |

## 4. O que a história do Git ensina

| Sinal | Aprendizado | Conf. |
|---|---|---|
| Seis commits de ajuste do envio, do webhook e da Evolution entre 2026-06-03 e 06-06, e depois a troca de provedor | o WhatsApp é a parte mais instável do produto | 🟡 |
| `2a66a9f` e `e407ba7` | dados de cliente e a chave do WAHA já estiveram no repositório. A própria `e407ba7` avisa que a chave antiga segue no histórico e deve ser trocada. Segundo o dono do produto (2026-11-29), a chave já foi trocada; isso não foi conferido no servidor | 🟢 o aviso / 🟢 troca informada pelo dono do produto |
| `8cf3e43` → `9b5737f` → `8318ba1` | o painel roda só em HTTP na rede local; padrões de segurança pensados para HTTPS o quebraram duas vezes (a primeira correção errou a causa) | 🟢 |
| `e0474af` | erro de nome de campo na cor própria só apareceu no teste manual com um salão descartável | 🟢 |
| `f9d219f` → `ec246ce` | os textos mudaram e os testes ficaram desatualizados por mais de 5 meses: não há execução automática de testes | 🟢 datas / 🟡 conclusão |
| `e407ba7` até `4ef9cba` (11-27 a 11-29) | ciclo concentrado de segurança, depois da abertura do cadastro automático em 11-05 | 🟢 |

🟢 Não há reverts no histórico. 🟢 Não há `TODO` nem `FIXME` pendentes no código. 🟢 Não há arquivos de log no repositório.

## 5. Contradições

| ID | Contradição | Conf. |
|---|---|---|
| C-01 | O commit `b189d85` diz que o WAHA foi adotado por entregar de forma consistente, onde a Evolution sofria o erro 463. A documentação (§1.3 e §8.2) diz que o 463 atinge **todos** os motores não oficiais, WAHA incluído, e não tem solução em código. A diferença muda o quanto a confirmação e os lembretes chegam | 🔴 |
| C-02 | A lista de salões diverge: a documentação (2026-06-27) traz 4, com `julia_macedo` na porta 8092; o `CLAUDE.md` põe a mesma na 8094; o registro de publicação de 2026-11-29 fala em 7 salões. A documentação ainda chama Julia de segunda profissional da Bya | 🔴 |
| C-03 | O `CLAUDE.md` diz que o perfil padrão é `profissional`; o código usa os rótulos do tema. Só coincide porque o molde do `.env` já traz `profissional` (IN-01) | 🟢 |
| C-04 | A documentação diz que a dona do Cenário 3 compartilha a agenda com a profissional só para visualizar; no cadastro automático, a profissional recebe edição | 🟢 |
| C-05 | A documentação lista 6 tipos de mensagem; o código tem 8. O painel conhece 6 (PC-01) | 🟢 |
| C-06 | O comentário do webhook e vários textos ainda citam a Evolution; o envio central usa o WAHA | 🟢 |

## 6. Lacunas

As perguntas e respostas estão em `questions.md` (respondidas em 2026-11-29).

| ID | Lacuna | Situação |
|---|---|---|
| L-01 | O que acontece ao fim do teste e se há planos | 🟡 parcial: manual por ora; planos e preços indefinidos (D-04) |
| L-02 | Quais salões no ar são de verdade, em teste ou pagantes | 🟡 parcial: reais são Bya, Julia e Studio James Barber; falta saber quem paga |
| L-03 | O que deve acontecer quando o salão apaga ou move um evento no Google | 🟢 respondida (D-01) |
| L-04 | Se o cancelamento deve ter prazo | 🟢 respondida: deve ter, de **2 horas**, igual para todos os salões (D-06). Falta só decidir se vale também para o `2` |
| L-05 | Se remarcar deve contar como cancelamento | 🟢 respondida (D-02) |
| L-06 | Se a resposta `1` deve ser registrada | 🟢 respondida (D-03) |
| L-07 | Se um dono pode ter mais de um salão | 🔴 aberta, a analisar |
| L-08 | Se as mensagens chegam a quem nunca escreveu ao número (C-01) | 🟡 segundo o dono do produto, o número já é "quente" e funciona, e há outros números de reserva. A resposta não relata um teste com quem nunca escreveu ao número, então C-01 não está resolvida por evidência. 🔴 Não há no repositório roteiro de troca para um número de reserva além da reconexão por QR e da atualização da documentação |
| L-09 | Se o dono deve poder alterar o próprio salão | 🟢 respondida (D-05) |

## 7. Comportamentos desejados (ainda não implementados)

Vêm das respostas do dono do produto. **Não descrevem o sistema atual.**

| ID | Desejo | Situação hoje | Firmeza |
|---|---|---|---|
| D-01 | Antes de enviar um lembrete, consultar a agenda. O dono do produto considera o impacto atual baixo ("só um lembrete") | RN-26: não consulta | 🟢 intenção declarada; 🔴 falta decidir o que fazer com evento apagado, movido ou com o Google fora do ar |
| D-02 | Separar remarcação de cancelamento | RN-21 | 🟡 "seria bom", sem prazo |
| D-03 | O salão saber quem confirmou presença | RN-24 | 🟡 "seria bom", sem prazo |
| D-04 | Cobrança automática por uma API de pagamentos | conferência manual | 🟡 intenção futura |
| D-05 | O dono alterar o próprio salão, refinando a página de cadastro | RN-18 e `permissions.md`: só a administração | 🟢 futuro; **fora do escopo agora** |
| D-06 | Ter prazo mínimo para cancelar pelo WhatsApp | RN-19: não há prazo. O dono do produto achava que já existia, junto com a antecedência para marcar | 🟢 decidido em 2026-12-01: **2 horas antes**, igual para todos os salões, e depois disso responder "fale com o salão". 🔴 Falta decidir se vale também para o `2` (remarcar). Não implementado |
