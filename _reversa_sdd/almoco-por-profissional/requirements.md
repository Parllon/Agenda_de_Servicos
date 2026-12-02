# Almoço por profissional

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: nenhuma agenda Google real foi alterada.
> Códigos `RN` e `D`: `../domain.md`. Códigos `CA`, `PC`, `ME`: `../code-analysis.md`. Estados: `../state-machines.md` §7.

## Visão Geral

🟢 O horário de almoço de cada profissional vira um evento semanal "Almoço" na **agenda Google dele**. Como o motor consulta só a agenda de quem foi escolhido, o horário some da lista apenas para essa pessoa, e o motor não precisa saber que existe almoço.

## Responsabilidades

- 🟢 Guardar o almoço na ficha: `profissionais[i].pausa = {inicio, fim, evento_id}`.
- 🟢 Criar, alterar, recriar e apagar a série "Almoço" na agenda Google.
- 🟢 Receber o almoço do cadastro do site, geral ou por profissional.
- 🟢 Avisar quando o almoço não pôde ir para a agenda.

**Fora desta unit:** o cálculo de horários livres (`agendamento-online`), a tela que edita o almoço (`painel-de-clientes`) e a fase `almoco` do cadastro (`cadastro-automatico`).

## Regras de Negócio

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Sem `pausa` na ficha, o profissional não tem almoço | RN-44 | 🟢 |
| R-02 | O almoço bloqueia **só a agenda do profissional dono dele**; o motor não conhece almoço | RN-44 | 🟢 |
| R-03 | O evento é semanal, só nos dias abertos, ou seja, o complemento de `FOLGAS` | — | 🟢 |
| R-04 | Sem `FOLGAS` definido, vale o padrão do motor: fecha o domingo | — | 🟢 |
| R-05 | O evento é opaco (conta como ocupado), sem lembrete, de cor grafite, e marcado com `extendedProperties.private.slotme = "pausa"` | — | 🟢 |
| R-06 | O título é `Almoço`. A descrição avisa que é um bloqueio automático, que um dia isolado se libera apagando a ocorrência e que, para mudar o horário, é preciso falar com o SlotMe | D-05 | 🟢 |
| R-07 | O primeiro dia da série é **hoje**, no fuso de São Paulo, com o horário do almoço | — | 🟢 |
| R-08 | O dono pode liberar um dia apagando só a ocorrência daquele dia | — | 🟢 |
| R-09 | Um serviço que atravessaria o almoço também some, porque a regra de colisão é a mesma de qualquer evento | RN-07 | 🟢 |
| R-10 | Almoço na ficha exige `HH:MM` e fim depois do início | — | 🟢 |
| R-11 | No cadastro do site, o almoço precisa ficar dentro do horário de funcionamento. **No painel isso não é exigido** | — | 🟢 |
| R-12 | O cadastro do site aceita um almoço igual para todos ou um por profissional; no modo individual, o geral é ignorado | — | 🟢 |
| R-13 | Se nenhum dia está aberto, o almoço **não** vai para a agenda e fica um aviso | — | 🟢 |
| R-14 | Profissional sem `calendar_id` ainda: aviso, e o `evento_id` é descartado. O almoço vai para a agenda quando ela existir e a ficha for salva de novo | — | 🟢 |
| R-15 | Almoço numa agenda **pessoal** (que não termina em `@group.calendar.google.com`) mostra um aviso na tela, porque o evento aparece na agenda particular da pessoa | — | 🟢 |

### Sincronização

Compara a ficha de antes com a de depois, profissional por profissional.

| ID | Situação | Efeito | Conf. |
|---|---|---|---|
| R-16 | Almoço novo (sem `evento_id`) | cria o evento e guarda o `evento_id` | 🟢 |
| R-17 | Mudou o horário, ou mudaram as folgas | altera o **mesmo** evento | 🟢 |
| R-18 | Nada mudou | não chama o Google | 🟢 |
| R-19 | Salvou **mudando algo** e a série foi apagada à mão (o Google responde "não existe") | cria de novo | 🟢 |
| R-20 | Salvou **sem mudar nada** e a série foi apagada à mão | **não percebe**; nada é recriado | 🟢 (ver Lacunas) |
| R-21 | Almoço tirado da ficha, ou profissional removido | apaga o evento. "Já não existia" conta como sucesso | 🟢 |
| R-22 | Trocou de agenda | apaga da antiga e cria na nova | 🟢 |
| R-23 | Ficha sem nenhum almoço e sem `evento_id` antigo | nem abre o cliente do Google | 🟢 |
| R-24 | Erro do Google num profissional | vira aviso e **não** impede os demais | 🟢 |
| R-25 | Ao apagar ou criar, o Google não envia notificação | — | 🟢 |
| R-26 | Falhas repetem até 3 vezes em 403 e 429, com espera de 2 s e 4 s | — | 🟢 |

### Quando roda

| ID | Regra | Conf. |
|---|---|---|
| R-27 | Cadastro automático: fase `almoco`, depois de `google`. Qualquer aviso conta como falha, e a fase fica `falhou` | 🟢 |
| R-28 | Painel: ao salvar a ficha. O almoço vai para o Google **na hora**, mesmo sem "Aplicar" (PC-13) | 🟢 |
| R-29 | A falha no Google ao salvar vira aviso na tela; a ficha já está salva | 🟢 |
| R-30 | O assistente de cadastro **não** envia almoço | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Montar o corpo do evento | Must | R-03, R-05, R-06, R-07 | 🟢 |
| RF-02 | Criar, alterar, recriar e apagar a série | Must | R-16 a R-22 | 🟢 |
| RF-03 | Não tocar no Google sem necessidade | Should | R-18, R-23 | 🟢 |
| RF-04 | Isolar falhas por profissional | Must | R-24 | 🟢 |
| RF-05 | Converter o almoço do site em ficha | Must | R-12 | 🟢 |
| RF-06 | Validar o almoço | Must | R-10, R-11 | 🟢 |
| RF-07 | Avisar o que não foi sincronizado | Should | R-13, R-14, R-24 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Disponibilidade | nova tentativa em 403 e 429 | `painel/lib/agendas.js`, `comRetry` | 🟢 |
| Disponibilidade | falha de um profissional não impede os outros | `sincronizarCliente` | 🟢 |
| Desempenho | só abre o cliente do Google se há algo a fazer | `temAlgo` | 🟢 |
| Usabilidade | sem lembrete e sem notificação, para não apitar no celular de ninguém | corpo do evento, `sendUpdates: 'none'` | 🟢 |
| Idempotência | reprocessar um pedido não duplica: quem já tem `evento_id` fica como está | `provisionar.js`, `faseAlmoco` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: almoço só de quem tem
  Dado Ana com almoço das 12:00 às 13:00 e Bia sem almoço
  Quando a ficha é sincronizada
  Então um evento é criado na agenda da Ana e nenhum na da Bia
  E o evento_id fica gravado na ficha da Ana

Cenário: dias da série
  Dado FOLGAS "0,6"
  Então a recorrência é semanal de segunda a sexta

Cenário: nada mudou
  Dado o mesmo almoço e as mesmas folgas
  Quando a ficha é salva de novo
  Então o Google não é chamado

Cenário: horário alterado
  Dado Ana com almoço das 12:00 às 13:00
  Quando o horário passa para 12:30 às 13:30
  Então o mesmo evento é alterado

Cenário: folgas alteradas
  Dado FOLGAS "0" mudando para "0,6"
  Então a recorrência do evento passa a excluir o sábado

Cenário: série apagada e horário alterado
  Dado que o dono apagou a série no Google
  Quando a ficha é salva com o fim mudado para 14:00
  Então o evento é criado de novo, com novo evento_id

Cenário: almoço removido
  Dado Ana com almoço
  Quando a ficha é salva sem o almoço dela
  Então o evento é apagado

Cenário: profissional removido
  Quando a Ana é removida da ficha
  Então o evento dela é apagado e o da Bia continua

Cenário: troca de agenda
  Quando o calendar_id da Ana muda
  Então o evento sai da agenda antiga e nasce na nova

Cenário: sem agenda ainda
  Dado Ana sem calendar_id
  Então há um aviso "Ana: sem agenda Google ainda" e o Google não é chamado

Cenário: erro isolado
  Dado que o Google falha ao criar o evento da Ana
  Então há um aviso para a Ana
  E o evento da Bia é criado

Cenário: almoço individual no cadastro do site
  Dado pausa_por_profissional verdadeiro, Ana com almoço e Bia sem
  Então só a Ana ganha pausa na ficha, e o almoço geral é ignorado

Cenário: almoço fora do expediente no cadastro do site
  Dado expediente das 9h às 18h e almoço das 18:30 às 19:30
  Então o pedido é recusado
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-04 a RF-06 | Must | sem eles o salão oferece horário no almoço |
| RF-03, RF-07 | Should | eficiência e diagnóstico |

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| CA-12 | se apagar o almoço removido falhar, o `evento_id` se perde e o evento continua bloqueando o horário | Baixa |
| CA-03 | falha na fase `almoco` não pode ser reprocessada se o pedido já está `pronto` | Alta |
| ME-01 | os avisos do pedido, inclusive os do almoço, não aparecem em tela | Média |
| ME-06 | a ocupação das métricas não desconta almoço | Baixa |
| PC-13 | o almoço vai ao Google ao salvar, antes de "Aplicar" | Baixa |
| R-20 | série apagada à mão não é percebida se nada mudar (nova observação deste documento) | Baixa |

## Desejado, ainda não implementado

| ID | Efeito |
|---|---|
| D-05 | a descrição do evento diz que, para mudar o horário, é preciso "falar com o SlotMe". Se o dono passar a editar o salão, essa frase deixa de valer |

## Lacunas

- 🔴 Como o Google trata a **primeira ocorrência** quando "hoje" é um dia fechado (a série começa num dia fora do `BYDAY`).
- 🔴 Se mudar o início de uma série existente com `patch` apaga ocorrências passadas da agenda do dono.
- ✅ _[Revisão]_ A divergência com `code-analysis.md` §7.6 já está corrigida lá ("recria se a série foi apagada **e** o horário ou as folgas mudaram", R-19 e R-20). Nada pendente.
- 🟡 Pedidos em que a fase `almoco` falhou e ficaram `pronto`: não há como reprocessar.

## Rastreabilidade de Código

| Arquivo | Função | Cobertura |
|---------|--------|-----------|
| `painel/lib/pausas.js` | `sincronizarCliente`, `corpoEvento`, `diasRrule`, `lerFolgas`, `hojeSP` | 🟢; com teste |
| `painel/lib/agendas.js` | `getCalendarClient`, `comRetry`, `TIMEZONE` | 🟢 |
| `painel/lib/pedido.js` | validação do almoço e `pausaDe` em `paraConfig` | 🟢; com teste |
| `painel/lib/provisionar.js` | `faseAlmoco` | 🟢; sem teste |
| `painel/server.js` | `PUT /api/clientes/:slug` | 🟢; sem teste |
| `painel/lib/clientes.js` | validação de `pausa` em `validar` | 🟢 |
| `painel/public/app.js` | `lerAlmocoDOM`, `avisoAgendaPessoal` | 🟢 |
| `painel/__tests__/pausas.test.js` | 12 testes de sincronização e 5 do cadastro do site | 🟢 |
