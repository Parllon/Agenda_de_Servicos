# Agendamento online

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: nada foi executado.
> Códigos `RN` e `D`: `../domain.md`. Códigos `MA` e `IN`: `../code-analysis.md`.

## Visão Geral

🟢 A pessoa abre a página do salão, escolhe profissional, serviço, dia e horário, informa nome e WhatsApp e confirma. O horário vai para a agenda Google de quem atende e para o banco do salão, sem conta e sem aprovação.

## Responsabilidades

- 🟢 Listar profissionais e os serviços de cada um.
- 🟢 Calcular os dias e horários livres.
- 🟢 Criar o agendamento no Google Calendar e no banco.
- 🟢 Conduzir o cliente final pelos 5 passos da página.
- 🟢 Registrar o funil da página.
- 🟢 Carregar a ficha do salão no banco (seed).

**Fora desta unit:** envio e respostas no WhatsApp (`lembretes-e-respostas-whatsapp`), avisos ao salão (`avisos-a-gestao`), tema e vocabulário (`personalizacao-por-cliente`), cálculo das métricas (`metricas-de-funil`) e almoço (`almoco-por-profissional`).

## Regras de Negócio

### Disponibilidade

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Os blocos ocupados vêm só do `freeBusy` da agenda do profissional escolhido. O banco e a agenda central não são consultados | RN-06 | 🟢 |
| R-02 | Há conflito quando `inicio < fim_ocupado` **e** `fim > inicio_ocupado`. Horários que só se encostam são permitidos | RN-07 | 🟢 |
| R-03 | O horário precisa terminar até o fim do expediente | RN-07 | 🟢 |
| R-04 | Os inícios avançam de `SLOT_STEP_MIN` em `SLOT_STEP_MIN` a partir da abertura, seja qual for a duração | RN-08 | 🟢 |
| R-05 | Só entra na lista início igual ou posterior a agora + `ANTECEDENCIA_AGENDAMENTO_MIN` | RN-09 | 🟢 |
| R-06 | A lista cobre de hoje até hoje + `JANELA_DIAS`, inclusive | RN-10 | 🟢 |
| R-07 | Dia em `FOLGAS` não tem horários | RN-11 | 🟢 |
| R-08 | Com `BLOQUEAR_DIA_ATUAL=true`, hoje não tem horários | RN-12 | 🟢 |
| R-09 | "Hoje", a janela e a folga são calculados no fuso do salão, com deslocamento fixo (`TIMEZONE_OFFSET`) | — | 🟢 |

### Marcação

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-10 | Obrigatórios: profissional, nome, telefone, início e fim | — | 🟢 |
| R-11 | O nome precisa ter duas palavras ou mais | RN-02 | 🟢 |
| R-12 | No servidor, o telefone é `55` seguido de 10 ou 11 dígitos. Na página, só celular com DDD de uma lista fechada e 9 depois do DDD | RN-03 | 🟢 |
| R-13 | O servidor reconfere janela, antecedência e agenda livre | RN-13, RN-17 | 🟢 |
| R-14 | ⚠️ **Falha conhecida (MA-02):** o servidor **não** confere serviço, preço, correspondência entre duração e fim, expediente, folga, dia atual nem grade | RN-17 | 🟢 |
| R-15 | O agendamento nasce `confirmado` | RN-15 | 🟢 |
| R-16 | O preço não é gravado no banco; aparece só na descrição do evento | RN-16 | 🟢 |
| R-17 | Com `permitir_dois_servicos`, até dois serviços do mesmo profissional viram um só: nomes unidos por `" + "`, durações e preços somados | RN-05 | 🟢 |
| R-18 | A cópia na agenda central só acontece se ela existir e for diferente da agenda do profissional. Falha na cópia não desfaz o agendamento | RN-42 | 🟢 |
| R-19 | Mensagens e avisos não atrasam nem derrubam a resposta | RN-30 | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Listar profissionais com `id`, `nome` e `foto_url`, sem expor `calendar_id` | Must | a resposta não tem outros campos | 🟢 |
| RF-02 | Listar os serviços de um profissional, em ordem de `id` | Must | só os dele; profissional inexistente devolve lista vazia | 🟢 |
| RF-03 | Listar os horários livres de um dia | Must | respeita R-01 a R-09 | 🟢 |
| RF-04 | Listar os dias com ao menos um horário num intervalo | Should | uma única consulta ao Google para o período | 🟢 |
| RF-05 | Criar o agendamento | Must | 201, evento criado e linha `confirmado` | 🟢 |
| RF-06 | Recusar horário que acabou de ser ocupado | Must | 409, sem evento nem linha | 🟢 |
| RF-07 | Espelhar o evento na agenda central | Could | falha da cópia mantém o 201 | 🟢 |
| RF-08 | Página em 5 passos, com volta pelas abas e avanço só com o passo completo | Must | não é possível pular um passo | 🟢 |
| RF-09 | Escolher sozinho o profissional quando há só um | Could | fica marcado; a página não avança sozinha | 🟢 |
| RF-10 | Avançar sozinho após escolher o serviço, se só um for permitido | Could | avança após cerca de 200 ms | 🟢 |
| RF-11 | Apagar no calendário os dias sem vaga | Should | dia sem vaga não é clicável (ver IN-02) | 🟢 |
| RF-12 | Mostrar resumo antes de confirmar e tela de sucesso depois | Must | o resumo traz profissional, serviço, data, horário, nome e preço | 🟢 |
| RF-13 | Registrar o funil sem atrapalhar o uso | Could | falha no registro não aparece para o cliente final | 🟢 |
| RF-14 | Carregar a ficha no banco | Must | profissionais e serviços substituídos; agendamentos preservados | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | 5 tentativas de marcação por IP a cada 15 min; 100 requisições gerais e 60 eventos por IP por minuto | `app/server.js`, `limiteAgendamento`, `limiteGeral`, `limiteEvento` | 🟢 |
| Segurança | corpo limitado a 10 KB | `app/server.js`, `express.json` | 🟢 |
| Segurança | cabeçalhos Helmet, sem política de conteúdo (CSP); CORS por lista, **aberto se a lista estiver vazia** | `app/server.js`, `helmet`, `ORIGENS` | 🟢 |
| Segurança | texto do salão e dos serviços é escapado antes de virar HTML | `app/server.js`, `escHtml`; `app/public/app.js`, `esc` (`origin/main`) | 🟢 |
| Rede | confia no primeiro proxy para identificar o IP | `app.set('trust proxy', 1)` | 🟢 |
| Performance | cliente do Google reaproveitado entre requisições | `app/google.js`, `_clienteCache` | 🟢 |
| Performance | o calendário do mês usa uma só consulta `freeBusy` | `/dias-disponiveis` | 🟢 |
| Disponibilidade | sem o Google, as consultas e a marcação respondem 500; não há nova tentativa | blocos `catch` das três rotas | 🟢 |

> Não há no código tempo limite próprio para as chamadas ao Google. 🟢

## Critérios de Aceitação

```gherkin
Cenário: listar horários de um dia livre
  Dado um profissional sem compromissos, expediente das 9h às 18h e passo de 30 min
  E um dia dentro da janela, que não é folga, e além da antecedência
  Quando consulto os horários para 60 minutos
  Então recebo 17 horários, de 09:00 a 17:00

Cenário: compromisso na agenda bloqueia
  Dado um evento das 10:00 às 11:00 na agenda do profissional
  Quando consulto os horários para 60 minutos
  Então 09:30, 10:00 e 10:30 não aparecem
  E 09:00 e 11:00 aparecem

Cenário: dia de folga
  Dado FOLGAS=0
  Quando consulto um domingo
  Então recebo lista vazia com o motivo "Sem atendimento neste dia."

Cenário: marcação bem-sucedida
  Dado um horário livre dentro da janela e da antecedência
  E nome "Maria Silva" e telefone "5521999998888"
  Quando confirmo
  Então recebo 201 com o identificador do evento
  E o evento existe na agenda do profissional
  E há uma linha "confirmado" no banco

Cenário: horário ocupado entre a escolha e a confirmação
  Dado que a agenda ficou ocupada naquele intervalo
  Quando confirmo
  Então recebo 409 com "Esse horário acabou de ser ocupado. Escolha outro."
  E nada é criado

Cenário: nome sem sobrenome
  Quando confirmo com o nome "Maria"
  Então recebo 400 com "Informe nome e ao menos um sobrenome"

Cenário: antecedência insuficiente
  Dado antecedência de 120 minutos
  Quando confirmo um horário que começa em 30 minutos
  Então recebo 400

Cenário: falha na cópia central
  Dado uma agenda central que recusa a gravação
  Quando confirmo um horário livre
  Então recebo 201
  E a falha fica apenas no log
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-03, RF-05, RF-06, RF-08, RF-12, RF-14 | Must | caminho crítico: sem eles não há marcação |
| RF-04, RF-11 | Should | a lista de horários cobre a falta deles |
| RF-07, RF-09, RF-10, RF-13 | Could | opcionais ou de conforto |

> 🟡 Prioridade inferida pela posição no fluxo e pela presença de testes.

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| MA-02 | a marcação confia no navegador | Alta |
| MA-03 | duas marcações simultâneas podem ocupar o mesmo horário | Média |
| MA-04 | erro de acesso à agenda tende a parecer "livre" | Média |
| MA-05 | consulta do dia montada sem o deslocamento de fuso | Média |
| MA-06 | seed sem transação | Média |
| MA-07 | ID do profissional pela posição na ficha | Média |
| MA-08 a MA-11 | evento órfão; janela fixa na página; passo 0 trava; evento de funil sem validação | Baixa |
| IN-02, IN-03 | erro na consulta aparece como falta de vaga | Média |
| IN-04 | resposta atrasada pode trocar a lista de horários | Média |
| IN-05 | a tela promete uma mensagem que pode não ter saído | Média |
| IN-07, IN-10, IN-11, IN-12 | CDN, fuso do aparelho, recuperação após recusa, funil inflado | Baixa |

## Desejado, ainda não implementado

🟢 Nenhum item de `D-01` a `D-06` altera a marcação. O prazo de 120 minutos vale **só para marcar**; o prazo para cancelar (D-06) pertence a `lembretes-e-respostas-whatsapp`.

## Lacunas

- 🔴 O que o Google devolve no `freeBusy` de uma agenda sem acesso, no servidor real (MA-04).
- 🔴 Se a página do cliente final precisa de aviso de privacidade; hoje não tem (`../permissions.md` §6).

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `app/server.js` | `GET /profissionais`, `/servicos`, `/horarios-disponiveis`, `/dias-disponiveis`, `POST /agendamento`, `POST /evento` | 🟢 |
| `app/utils.js` | `gerarSlotsDoDia`, `hh` | 🟢 |
| `app/google.js` | `getCalendarClient` | 🟢 |
| `app/db.js` | esquema e migrações | 🟢 |
| `app/seed.js` | carga da ficha | 🟢 |
| `app/public/index.html`, `app.js`, `styles.css` | fluxo dos 5 passos | 🟢 `app.js` / 🟡 `index.html` e `styles.css`, pela escavação |
| `app/__tests__/api.test.js`, `slots.test.js` | testes da unit | 🟢 nomes dos testes |
