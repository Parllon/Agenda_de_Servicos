# Agenda por assinatura

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: nenhum link real foi aberto.
> Códigos `RN` e `D`: `../domain.md`. Códigos `AG`, `NO`, `CA`: `../code-analysis.md`.

## Visão Geral

🟢 Quem não usa o Google Agenda, em especial quem tem iPhone e e-mail iCloud, vê os agendamentos num calendário **somente leitura**, assinado por um link secreto. O dono recebe esse link por WhatsApp, em resposta ao "oi" que manda ao número do SlotMe. Cada profissional pode ter o seu link, que só mostra a própria agenda.

## Responsabilidades

- 🟢 Gerar os links secretos, a partir de um segredo por salão.
- 🟢 Servir a página `/assinar/<token>` e o arquivo `/agenda/<token>.ics`.
- 🟢 Ler os eventos no Google, com cache, e convertê-los em iCalendar.
- 🟢 Entregar o link do dono nas boas-vindas.
- 🟢 Mostrar os links ao administrador no painel e ao dono na tela final do cadastro do site.
- 🟢 Criar o segredo de salões que não o têm.

**Fora desta unit:** o reconhecimento da mensagem do dono e o envio (`lembretes-e-respostas-whatsapp`), a criação das agendas e o convite do Google (`cadastro-automatico`) e a tela do painel (`painel-de-clientes`).

## Regras de Negócio

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Sem `AGENDA_ICS_SEGREDO`, a função fica desligada: as rotas respondem 404 | — | 🟢 |
| R-02 | O token é `HMAC-SHA256(segredo, alvo)` cortado em 32 caracteres hexadecimais. O alvo é `todos` ou `prof:<id>` | — | 🟢 |
| R-03 | O servidor não guarda tokens: recalcula o do dono e o de cada profissional do banco e compara em tempo constante | — | 🟢 |
| R-04 | Token fora do formato ou que não confere dá 404, sem pistas | — | 🟢 |
| R-05 | O link do dono mostra todas as profissionais; o de uma profissional, só a dela. Um não chega ao outro mudando a URL | RN-43 | 🟢 |
| R-06 | Somente leitura: nada que o assinante fizer volta para o Google | RN-43 | 🟢 |
| R-07 | A fonte é o Google Agenda, não o banco: bloqueios feitos à mão aparecem e eventos cancelados somem | RN-43 | 🟢 |
| R-08 | O período vai de 30 dias atrás até o maior valor entre `JANELA_DIAS` e 90 dias à frente | — | 🟢 |
| R-09 | Eventos recorrentes são expandidos; os cancelados e os sem início são ignorados | — | 🟢 |
| R-10 | No link do dono, quando há mais de uma profissional, o título leva `[Nome] ` na frente | — | 🟢 |
| R-11 | Cada evento leva título, descrição **completa**, início e fim. Sem título, vira "Ocupado". Horários vão em UTC; eventos de dia inteiro, como data | — | 🟢 |
| R-12 | A descrição dos eventos criados pelo sistema traz nome, telefone, serviço e valor do cliente final | RN-16 | 🟢 |
| R-13 | Entram também eventos criados à mão e o "Almoço". A agenda central não entra | RN-44 | 🟢 |
| R-14 | Qualquer falha na leitura do Google devolve 503, e não 500 | — | 🟢 |
| R-15 | A leitura é guardada em memória por 5 minutos, por agenda | — | 🟢 |
| R-16 | A resposta pede atualização a cada 15 minutos; cada aplicativo decide | — | 🟢 |
| R-17 | A página `/assinar` não deve ser guardada nem indexada | — | 🟢 |
| R-18 | O dono recebe só o link **dele**; o link das profissionais é mostrado pelo painel para o administrador enviar à mão | — | 🟢 |
| R-19 | A mensagem de boas-vindas depende do e-mail do dono: `@icloud.com`, `@me.com` ou `@mac.com` recebe o texto do iPhone; os demais, o do Google | RN-47 | 🟢 |
| R-20 | Sem segredo, as boas-vindas saem com "(peça o link da agenda ao suporte)" no lugar do link | — | 🟢 |
| R-21 | O segredo existente **nunca é trocado** pelo script. Trocar o segredo invalida todos os links do salão | — | 🟢 |
| R-22 | Quem tem o link vê a agenda: não há login nem prazo de validade | RN-43 | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Calcular e verificar tokens | Must | dono e profissionais têm tokens diferentes, e cada um se resolve para o seu alvo | 🟢 |
| RF-02 | Servir o calendário `.ics` | Must | R-05 a R-14 | 🟢 |
| RF-03 | Servir a página de assinatura | Must | tem o botão `webcal://` e o do Google | 🟢 |
| RF-04 | Montar o iCalendar com escape e quebra de linha | Must | linhas de até 75 bytes, sem cortar acento | 🟢 |
| RF-05 | Entregar o link do dono nas boas-vindas | Should | R-19 e R-20 | 🟢 |
| RF-06 | Mostrar os links ao administrador | Should | um do dono e um por profissional | 🟢 |
| RF-07 | Mostrar o link do dono na tela final do cadastro do site | Should | só com a chave de status e o pedido `pronto` | 🟢 |
| RF-08 | Criar segredos de salões antigos | Could | só em quem não tem; nunca troca | 🟢 |
| RF-09 | Abrir o aplicativo de calendário sozinho no iPhone, iPad e Mac | Could | uma vez por sessão do navegador | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | token de 128 bits, derivado de um segredo por salão, comparado em tempo constante | `app/agenda-ics.js`, `tokenDe`, `iguais` | 🟢 |
| Segurança | limite de 30 requisições por minuto por IP, além do limite geral | `app/server.js`, `limiteAgenda` | 🟢 |
| Segurança | nomes escapados no HTML da página `/assinar` | `escHtml` em `server.js` | 🟢 |
| Privacidade | `no-store` e `noindex` na página; `private, max-age=300` no arquivo | `server.js` | 🟢 |
| Performance | cache de 5 minutos por agenda, com todas as páginas do Google lidas | `eventosDaAgenda` | 🟢 |
| Disponibilidade | sem uso do cache vencido como reserva: uma agenda com erro derruba o calendário inteiro (AG-05) | `server.js`, rota `.ics` | 🟢 |
| Compatibilidade | UID estável por evento e domínio | `montarIcs` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: o dono assina o calendário
  Dado um salão com segredo configurado e duas profissionais
  Quando o dono abre o link do dono em /agenda/<token>.ics
  Então recebe um calendário com os eventos das duas
  E cada título começa com "[Nome da profissional]"
  E os horários estão em UTC

Cenário: a profissional vê só a dela
  Quando abre o seu próprio link
  Então recebe só os eventos da sua agenda, sem prefixo de nome

Cenário: token errado
  Quando alguém abre /agenda/<token inventado>.ics
  Então recebe 404 "não encontrado"

Cenário: Google fora do ar
  Dado que a leitura da agenda falha
  Quando alguém abre um link válido
  Então recebe 503 "agenda indisponível no momento"

Cenário: página de assinatura
  Quando alguém abre /assinar/<token válido>
  Então a página tem o botão do Calendário do iPhone (webcal) e o do Google Agenda

Cenário: boas-vindas ao dono
  Dado um salão com CADASTRO_PROTOCOLO "SLT-ABC123"
  Quando alguém manda uma mensagem contendo "SLT-ABC123" ao número central
  Então esse salão responde com o link da página e o da agenda
  E nenhum outro salão responde

Cenário: salão antigo sem segredo
  Dado um salão sem AGENDA_ICS_SEGREDO
  Quando o dono manda "oi" e é reconhecido
  Então as boas-vindas pedem o link ao suporte

Cenário: evento de dia inteiro
  Dado um evento com data, sem horário
  Quando o calendário é gerado
  Então ele sai com DTSTART;VALUE=DATE

Cenário: script de segredos
  Dado um salão que já tem segredo
  Quando o script é executado
  Então o segredo permanece igual
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-04 | Must | sem eles o link não funciona |
| RF-05 a RF-07 | Should | é como o link chega a quem precisa |
| RF-08, RF-09 | Could | apoio operacional e conforto |

## Falhas conhecidas que afetam a unit

| ID | Resumo | Gravidade |
|---|---|---|
| AG-01 | o painel renumera os IDs; o link individual pode passar a mostrar a agenda de outra pessoa | Alta |
| AG-02 | quem conhece o protocolo do cadastro obtém o link do dono, sem validade | Média |
| AG-03 | não há revogação individual; trocar o segredo derruba todos | Média |
| AG-04 | no modelo antigo, compromissos pessoais podem aparecer | Média |
| AG-05 | uma agenda com problema derruba o calendário do dono inteiro | Média |
| CA-06 | repetir o protocolo devolve a chave que libera o link | Média |
| AG-06 a AG-09 | ID indefinido no painel, domínio fixo, `\r` solto no título, atraso de até cerca de 10 min | Baixa |
| NO-09 | as boas-vindas dizem "Avisos ativados" sem ativar nada | Média |
| WA-11 | o protocolo vale de qualquer número | Baixa |

## Desejado, ainda não implementado

🟢 Nenhum desejo (`D-01` a `D-06`) altera esta unit. 🟡 O desejo D-05 (o dono alterar o próprio salão) pediria identidade para o dono; hoje o link secreto é o único "acesso" dele.

## Lacunas

- 🔴 Se algum salão removeu ou reordenou profissionais depois de entregar links individuais (AG-01).
- 🔴 Quantos donos e profissionais assinam de fato o calendário.
- 🔴 Quais agendas dos salões antigos são pessoais e já têm o segredo ativo (AG-04).

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `app/agenda-ics.js` | `tokenDe`, `resolverToken`, `montarIcs`, `deGoogle`, `eventosDaAgenda`, `escapar`, `dobrar` | 🟢 |
| `app/server.js` | `GET /assinar/:token`, `GET /agenda/:token(.ics)`, `linkAgenda`, `hostPublico`, `mensagemBoasVindas` | 🟢 |
| `app/mensagens.js` | `boas_vindas_google`, `boas_vindas_iphone` | 🟢 |
| `painel/lib/agenda-links.js` | `tokenDe`, `novoSegredo`, `linksDoCliente` | 🟢; sem teste |
| `painel/gerar-segredos-agenda.js` | criação de segredos e protocolos | 🟢; sem teste |
| `painel/server.js` | `GET /api/clientes/:slug/agenda-links`; campo `agenda` do status do pedido | 🟢 |
| `app/__tests__/agenda-ics.test.js` | tokens, formato, rotas, boas-vindas | 🟢 |
