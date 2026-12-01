# Almoço por profissional — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] Conta de serviço do Google com acesso de edição às agendas dos profissionais
- [ ] `agendamento-online` (o `freeBusy` por profissional, que dá o efeito de "sumir o horário")
- [ ] `FOLGAS` no `.env` do salão e a ficha com `profissionais[].pausa`
- [ ] Um salão de teste e uma agenda criada pelo sistema (`@group.calendar.google.com`)

## Tarefas

- [ ] T-01, Dias da recorrência a partir de `FOLGAS`, com o padrão `"0"`
  - Origem no legado: `painel/lib/pausas.js`, `lerFolgas`, `diasRrule`
  - Critério de pronto: `"0"` dá `MO,TU,WE,TH,FR,SA`; todos os dias fechados dá vazio
  - Confiança: 🟢

- [ ] T-02, Corpo do evento
  - Origem no legado: `painel/lib/pausas.js`, `corpoEvento`, `hojeSP`
  - Critério de pronto: recorrente, opaco, sem lembrete, no fuso de São Paulo, com a propriedade privada
  - Confiança: 🟢. Decidir antes: o início da série quando hoje é um dia fechado, e se a data de início deve ser a da série original ao alterar

- [ ] T-03, Cliente do Google com nova tentativa em 403 e 429
  - Origem no legado: `painel/lib/agendas.js`, `getCalendarClient`, `comRetry`
  - Critério de pronto: a terceira falha lança o erro
  - Confiança: 🟢

- [ ] T-04, Sincronização: apagar o que saiu, criar o novo, alterar o mesmo evento, recriar se sumiu e mover ao trocar de agenda
  - Origem no legado: `painel/lib/pausas.js`, `sincronizarCliente`
  - Critério de pronto: os cenários de `requirements.md`, em especial "nada mudou" sem chamar o Google
  - Confiança: 🟢. **Decidir antes:** perceber a série apagada mesmo sem mudança (R-20); não perder o `evento_id` se apagar falhar (CA-12)

- [ ] T-05, Chamar a sincronização ao salvar a ficha, guardando os `evento_id` e devolvendo o resumo
  - Origem no legado: `painel/server.js`, `PUT /api/clientes/:slug`
  - Critério de pronto: falha do Google vira aviso e a ficha fica salva
  - Confiança: 🟢. Decidir antes: sincronizar só em "Aplicar" para não adiantar o Google (PC-13)

- [ ] T-06, Fase `almoco` do cadastro automático
  - Origem no legado: `painel/lib/provisionar.js`, `faseAlmoco`
  - Critério de pronto: reprocessar não duplica quem já tem `evento_id`
  - Confiança: 🟢. Decidir antes: tornar reprocessável depois de `pronto` (CA-03) e mostrar os avisos (ME-01)

- [ ] T-07, Almoço no pedido do site: geral ou por profissional, validado dentro do horário
  - Origem no legado: `painel/lib/pedido.js`, `validarPedido`, `paraConfig`
  - Critério de pronto: no modo individual, a pausa geral é ignorada
  - Confiança: 🟢

- [ ] T-08, Validação do almoço na ficha do painel
  - Origem no legado: `painel/lib/clientes.js`, `validar`
  - Critério de pronto: `HH:MM` e fim depois do início
  - Confiança: 🟢. Decidir antes: exigir que fique dentro do expediente, como no cadastro do site

- [ ] T-09, Campos de almoço na tela, com `evento_id` preservado e aviso de agenda pessoal
  - Origem no legado: `painel/public/app.js`, `lerAlmocoDOM`, `avisoAgendaPessoal`, `addProfDOM`
  - Critério de pronto: salvar sem mexer mantém o mesmo evento
  - Confiança: 🟢

- [ ] T-10, Almoço no assistente de cadastro
  - Origem no legado: não existe (o assistente não envia `pausa`)
  - Critério de pronto: o assistente cria o almoço, ou a diferença é documentada
  - Confiança: 🟡 lacuna de paridade

## Tarefas de Teste

Já existem no legado 🟢 (`pausas.test.js`):

- [ ] TT-01, dias da recorrência e corpo do evento
- [ ] TT-02, criar só para quem tem almoço
- [ ] TT-03, nada mudou: não chama o Google; ficha sem almoço não abre o cliente
- [ ] TT-04, mudou o horário e mudaram as folgas
- [ ] TT-05, série apagada com horário alterado
- [ ] TT-06, almoço tirado e profissional removido
- [ ] TT-07, troca de agenda
- [ ] TT-08, sem agenda, e erro isolado por profissional
- [ ] TT-09, almoço geral e individual do pedido, e as três recusas de validação

Não existem no legado 🟢:

- [ ] TT-10, série apagada **sem** mudança (R-20)
- [ ] TT-11, falha ao apagar o evento removido (CA-12)
- [ ] TT-12, nenhum dia aberto
- [ ] TT-13, a fase `almoco` do cadastro e o `PUT` do painel
- [ ] TT-14, o comportamento real do Google para início fora do `BYDAY`

## Tarefas de Migração de Dados

- [ ] TM-01, Manter `pausa.evento_id` na ficha: é o único vínculo com a agenda; perdê-lo faz o sistema criar uma segunda série
- [ ] TM-02, Descobrir séries "Almoço" órfãs nas agendas: eventos com a propriedade `slotme = pausa` cujo `evento_id` não consta de nenhuma ficha. Surgem, por exemplo, quando apagar uma série falha (CA-12) ou quando o `evento_id` se perde

## Ordem Sugerida

1. T-01 e T-02: funções puras.
2. T-03 e T-04: sincronização, com a agenda simulada.
3. T-07 e T-08: entrada pelo pedido e pelo painel.
4. T-05, T-06 e T-09: ligação nas telas e fases.
5. T-10, só se for decidido.

## Lacunas Pendentes (🔴)

- Comportamento do Google quando o início da série cai num dia fora de `BYDAY`.
- O que o Google faz com a série ao apagar todas as ocorrências à mão.
- Decisão sobre perceber série apagada sem mudança.
