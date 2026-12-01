# Agenda por assinatura — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] `agendamento-online` (banco com `profissionais`, cliente do Google)
- [ ] `lembretes-e-respostas-whatsapp` (reconhecimento do dono e envio)
- [ ] Agendas Google acessíveis pela conta de serviço
- [ ] `AGENDA_ICS_SEGREDO` e `LANDING_URL` no `.env` do salão de teste

## Tarefas

- [ ] T-01, Token: cálculo, geração de segredo e verificação em tempo constante
  - Origem no legado: `app/agenda-ics.js`, `tokenDe`, `resolverToken`; `painel/lib/agenda-links.js`, `novoSegredo`
  - Critério de pronto: dono e profissionais têm tokens diferentes; token fora do formato devolve `null`
  - Confiança: 🟢. Decidir antes: ID estável do profissional (AG-01), expiração e revogação por pessoa (AG-02, AG-03)

- [ ] T-02, Gerar o iCalendar com escape, dobra de linha e dia inteiro
  - Origem no legado: `app/agenda-ics.js`, `montarIcs`, `escapar`, `dobrar`
  - Critério de pronto: nenhuma linha passa de 75 bytes; acento e emoji não são cortados
  - Confiança: 🟢. Decidir antes: tratar `\r` solto (AG-08) e o fuso de `X-WR-TIMEZONE` (menor)

- [ ] T-03, Ler o Google com cache e paginação
  - Origem no legado: `app/agenda-ics.js`, `eventosDaAgenda`, `deGoogle`
  - Critério de pronto: evento cancelado não aparece; as páginas seguintes são lidas
  - Confiança: 🟢. Decidir antes: incluir o período na chave do cache e usar o cache vencido como reserva (AG-05)

- [ ] T-04, Rota `/agenda/:token(.ics)`
  - Origem no legado: `app/server.js`
  - Critério de pronto: os cenários de `requirements.md` para dono, profissional, token errado e Google fora do ar
  - Confiança: 🟢. Decidir antes: se uma agenda com erro pode derrubar o calendário inteiro (AG-05); o que fazer com compromissos pessoais (AG-04)

- [ ] T-05, Rota `/assinar/:token` e página de assinatura
  - Origem no legado: `app/server.js`
  - Critério de pronto: dois botões; `no-store` e `noindex`; nomes escapados
  - Confiança: 🟢

- [ ] T-06, Link de assinatura para as boas-vindas
  - Origem no legado: `app/server.js`, `linkAgenda`, `hostPublico`, `mensagemBoasVindas`
  - Critério de pronto: link do dono, com fallback "peça ao suporte" sem segredo
  - Confiança: 🟢. Decidir antes: a diferença de domínio entre motor e painel (AG-07)

- [ ] T-07, Links no painel
  - Origem no legado: `painel/lib/agenda-links.js`, `linksDoCliente`; `painel/server.js`
  - Critério de pronto: um link do dono e um por profissional, calculados igual ao motor
  - Confiança: 🟢. Decidir antes: normalizar o ID como o seed (AG-06)

- [ ] T-08, Link do dono no status do pedido
  - Origem no legado: `painel/server.js`, `GET /api/pedidos/:protocolo/status`
  - Critério de pronto: só com pedido `pronto` e chave certa
  - Confiança: 🟢. Decidir antes: a chave devolvida a quem repetir o protocolo (CA-06)

- [ ] T-09, Script de segredos para salões antigos
  - Origem no legado: `painel/gerar-segredos-agenda.js`
  - Critério de pronto: `--simular` lista sem gravar; segredo existente nunca muda
  - Confiança: 🟢. Decidir antes: ferramenta para **trocar** o segredo, que não existe (AG-03)

- [ ] T-10, Textos de boas-vindas (iPhone e Google)
  - Origem no legado: `app/mensagens.js`, `boas_vindas_google`, `boas_vindas_iphone`
  - Critério de pronto: dono iCloud recebe a mensagem de iPhone
  - Confiança: 🟢. Decidir antes: o "Avisos ativados" sem ativar nada (NO-09)

## Tarefas de Teste

Já existem no legado 🟢 (`agenda-ics.test.js`):

- [ ] TT-01, tokens do dono e das profissionais
- [ ] TT-02, escape e dobra de linha com acento
- [ ] TT-03, calendário do dono (prefixo, UTC) e da profissional
- [ ] TT-04, token errado e Google fora do ar
- [ ] TT-05, página `/assinar`
- [ ] TT-06, boas-vindas por protocolo, e silêncio quando o protocolo é de outro salão

Não existem no legado 🟢:

- [ ] TT-07, boas-vindas por número mais "ativar" ou "agenda"
- [ ] TT-08, cache e paginação
- [ ] TT-09, o painel e o motor calculando o mesmo token
- [ ] TT-10, `gerar-segredos-agenda.js`
- [ ] TT-11, segredo ausente: as rotas e as boas-vindas
- [ ] TT-12, evento de dia inteiro e sem título

## Tarefas de Migração de Dados

- [ ] TM-01, Gerar `AGENDA_ICS_SEGREDO` e `CADASTRO_PROTOCOLO` para os salões que não os têm, **sem trocar** os existentes
- [ ] TM-02, Recriar os containers depois de alterar o `.env` (reiniciar não recarrega)

## Ordem Sugerida

1. T-01 e T-02: puras e testáveis.
2. T-03 e T-04: o calendário.
3. T-05 e T-06: página e boas-vindas.
4. T-07 a T-09: painel e operação.

## Lacunas Pendentes (🔴)

- Quantos donos e profissionais assinam de fato.
- Quais salões antigos têm agenda pessoal ligada ao sistema.
- Se vale ter prazo ou revogação por link.
