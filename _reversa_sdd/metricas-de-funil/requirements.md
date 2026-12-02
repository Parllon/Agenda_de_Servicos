# Métricas de funil

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: as telas não foram abertas e nenhum banco real foi lido.
> Neste documento, "salão" é o assinante do SlotMe. Códigos `ME`, `PC`: `../code-analysis.md`. Desejos `D`: `../domain.md`.

## Visão Geral

🟢 O painel recolhe eventos de visita, calcula o funil de cada salão e do site de cadastro do SlotMe, e mostra duas telas só para a administração: a **visão geral**, com alertas e a lista de salões, e o **detalhe de um salão**. Serve para saber onde as pessoas desistem e quais salões precisam de atenção.

## Responsabilidades

- 🟢 Receber eventos das páginas, por uma rota pública protegida por token.
- 🟢 Guardar os eventos das páginas externas (`lp_eventos`).
- 🟢 Ler, em modo somente leitura, os eventos e os agendamentos que cada salão guarda no próprio banco.
- 🟢 Contar **pessoas**, e não cliques.
- 🟢 Calcular funil, agendamentos, cancelamentos, origem, serviços, profissionais, ocupação e mapa de calor.
- 🟢 Decidir a situação de cada salão e gerar os alertas.
- 🟢 Servir as duas telas e a rota que libera pedidos.

**Fora desta unit:** a coleta do funil de agendamento dentro do salão (`agendamento-online`, rota `/evento`) e a criação dos pedidos (`cadastro-automatico`).

## Regras de Negócio

### Coleta

| ID | Regra | Conf. |
|---|---|---|
| R-01 | `POST /api/evento` é pública. Aceita JSON ou `text/plain` com JSON, e `OPTIONS` com CORS aberto | 🟢 |
| R-02 | O token vem no cabeçalho `X-Metrics-Token` ou no campo `_token`. Sem `METRICS_TOKEN` configurado, tudo é recusado (403) | 🟢 |
| R-03 | O token não é segredo: vai nas páginas públicas que enviam os eventos (ME-05) | 🟢 |
| R-04 | O tipo precisa estar numa lista fechada de 15 tipos: 5 da landing page, 9 do cadastro e `cad_erro_envio` | 🟢 |
| R-05 | `sessaoId` é texto de 1 a 64 caracteres entre letras, números, `_` e `-` | 🟢 |
| R-06 | O slug precisa ter formato `[a-z0-9_-]{1,40}`, não ser `_template` e ser uma pasta de salão ou constar em `METRICS_SLUGS_EXTRAS` (padrão `slotme_lp`) | 🟢 |
| R-07 | `utm_source`, `utm_medium` e `utm_campaign` valem se casarem com `[a-z0-9._-]{1,60}` (em minúsculas); caso contrário viram vazio e o evento continua valendo | 🟢 |
| R-08 | Falha ao gravar responde `ok`, para não atrapalhar quem envia | 🟢 |
| R-09 | Limite de 300 por minuto por IP | 🟢 |
| R-10 | Erro de corpo (grande demais, JSON quebrado) devolve 4xx sem corpo | 🟢 |
| R-11 | Respostas de erro não dizem o motivo: corpo, tipo, sessão e slug inválidos dão 400 sem texto | 🟢 |

### Contagem e período

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-12 | Todo número de funil é de **pessoas**: sessões distintas por tipo. Quem recarrega a página cinco vezes conta uma | RN-59 | 🟢 |
| R-13 | O período é em **dias de São Paulo** (UTC−3 fixo). Um evento às 22h de São Paulo, gravado como 01h UTC do dia seguinte, conta no dia certo | RN-60 | 🟢 |
| R-14 | Sem datas, vale o período dos últimos 30 dias até hoje. Data mal formada cai nesse padrão | RN-60 | 🟢 |
| R-15 | Os agendamentos contados são os **criados** no período, separados por status atual | — | 🟢 |
| R-16 | Cada agendamento é uma linha (`COUNT(*)`); os eventos de funil são pessoas | — | 🟢 |

### Funil do salão e do site

| ID | Regra | Conf. |
|---|---|---|
| R-17 | O funil do salão tem 6 passos: abriu a página, escolheu profissional, serviço, horário, preencheu os dados e confirmou | 🟢 |
| R-18 | O funil do site tem a visita, a abertura do cadastro, 7 etapas (você, negócio, serviços, equipe, horários, visual, revisão) e o envio | 🟢 |
| R-19 | A **origem** é da pessoa: se qualquer evento da sessão trouxe `utm_source`, a sessão inteira conta nessa origem. Em caso de duas origens, vale a maior em ordem alfabética. Sem origem, `(direto)` | 🟢 |
| R-20 | As origens saem ordenadas por visitas e, no empate, por nome | 🟢 |
| R-21 | A **maior perda** é a maior queda percentual entre dois passos seguidos, com base mínima de 5 pessoas. Passo com zero, depois do qual há gente, foi pulado (por exemplo, salão com um só profissional) e não conta | 🟢 |
| R-22 | A queda "visitou o site → abriu o cadastro" não entra no destaque, porque é o topo do funil | 🟢 |

### Detalhe do salão

| ID | Regra | Conf. |
|---|---|---|
| R-23 | **Serviços:** os 8 mais agendados entre os agendamentos criados no período, **qualquer status**, pelo texto gravado (sem nome vira `(sem nome)`) | 🟢 |
| R-24 | **Profissionais:** total, cancelados e minutos ocupados | 🟢 |
| R-25 | **Ocupação:** minutos confirmados com atendimento (`inicio`) dentro do período, divididos pelos minutos de expediente nos dias abertos, no máximo 100%. Considera agendamentos criados até 120 dias antes do período | 🟢 |
| R-26 | ⚠️ A ocupação não desconta almoço nem horários por profissional (ME-06). Sem `FOLGAS` no `.env`, todos os dias contam como abertos, e o motor fecha o domingo | 🟢 |
| R-27 | **Mapa de calor:** dia aberto por faixa de 2 horas do expediente, com agendamentos criados em pelo menos 30 dias, em ordem de segunda a domingo | 🟢 |
| R-28 | Sem o banco do salão, o detalhe devolve listas vazias; banco antigo sem as colunas é ignorado em silêncio | 🟢 |

### Situação e alertas

| ID | Regra | Conf. |
|---|---|---|
| R-29 | A situação do salão, nesta ordem: **Pausado** (container parado), **Não está no ar** (nunca aplicado), **Em teste** (pedido com `trial_ate` no futuro, mostrando os dias que faltam), **Teste encerrado**, **Ativo** (sem pedido) | 🟢 |
| R-30 | Salão criado pelo site fica em **Teste encerrado** para sempre depois de 30 dias: nada o torna "Ativo" (D-04) | 🟢 |
| R-31 | **Parado:** no ar (ativo, em teste ou encerrado), sem nenhum agendamento há 7 dias ou mais. Um salão sem agendamento e com pedido de menos de 7 dias ainda não conta | RN-61 | 🟢 |
| R-32 | Alertas **graves:** salão parado; teste encerrado com o salão ainda no ar; pedido com erro; erro de envio do cadastro | 🟢 |
| R-33 | Alertas **médios:** teste termina em até 5 dias ("hora de mandar o link de pagamento"); pedido aguardando; o cadastro perde 30% ou mais em uma etapa | 🟢 |
| R-34 | Cada alerta traz uma ação: abrir o WhatsApp do dono, ver o salão, tentar de novo ou liberar o pedido | 🟢 |
| R-35 | Na lista da visão geral, vêm primeiro os salões parados e os de teste encerrado; depois, os de teste a até 5 dias do fim; os que não estão no ar vão para o fim. Dentro de cada grupo, quem tem mais agendamentos aparece antes | 🟢 |

### Telas

| ID | Regra | Conf. |
|---|---|---|
| R-36 | As telas só abrem na rede local e exigem login para ler os dados | 🟢 |
| R-37 | O período se escolhe por 1, 7, 30 ou 90 dias, ou por datas, até 366 dias. O último botão fica guardado no navegador | 🟢 |
| R-38 | A comparação com o período anterior, de mesmo tamanho, pode ser ligada e desligada | 🟢 |
| R-39 | Períodos de mais de 21 dias somam o gráfico por semana | 🟢 |
| R-40 | Todo texto vindo de fora é escapado antes de entrar na tela | 🟢 |
| R-41 | A tela de métricas é a **única** interface para reprocessar ou liberar pedidos | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Coletar eventos | Must | R-01 a R-11 | 🟢 |
| RF-02 | Contar pessoas por período de São Paulo | Must | R-12 a R-14 | 🟢 |
| RF-03 | Agregar o funil e os agendamentos de cada salão | Must | R-15 a R-17 | 🟢 |
| RF-04 | Agregar o site, por origem | Should | R-18, R-19 | 🟢 |
| RF-05 | Detalhar um salão | Should | R-23 a R-28 | 🟢 |
| RF-06 | Calcular a situação | Must | R-29 a R-31 | 🟢 |
| RF-07 | Gerar alertas | Should | R-32 a R-34 | 🟢 |
| RF-08 | Mostrar as telas | Must | R-36 a R-41 | 🟢 |
| RF-09 | Liberar pedidos pela tela | Should | R-41 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | os bancos dos salões são abertos **somente para leitura** | `painel/lib/metricas.js`, `getClienteDb` | 🟢 |
| Segurança | slug validado em formato e existência, para não montar caminho com `../` | `slugValido` | 🟢 |
| Segurança | listas fechadas de tipos e de origens, sem padrão aberto | `TIPOS_EVENTO` | 🟢 |
| Segurança | token comparado com `!==`, sem comparação em tempo constante | `painel/lib/coletor.js` | 🟢 (o token é público) |
| Desempenho | conexões com os bancos dos salões guardadas em memória | `clienteDbCache` | 🟢 |
| Desempenho | uma consulta agrupada para a landing page de todos os salões | `getMetricas` | 🟢 |
| Disponibilidade | banco antigo sem a tabela `eventos` ou sem `criado_em` não derruba a tela | `tabelaEventosExiste`, `try` | 🟢 |
| Privacidade | só guarda identificador de sessão, tipo, slug e origem; nenhum dado pessoal | `lp_eventos` | 🟢 |
| Retenção | não há descarte de eventos antigos | — | 🟢 (ME-05) |

## Critérios de Aceitação

```gherkin
Cenário: evento válido
  Dado METRICS_TOKEN "abc" e o salão "bya" existente
  Quando uma página envia {"slug":"bya","sessaoId":"s1","tipo":"lp_vista","_token":"abc"}
  Então recebe 200 {"ok": true}
  E o evento é gravado

Cenário: sem token
  Quando o token falta ou é errado
  Então recebe 403 sem corpo

Cenário: tipo fora da lista
  Quando o tipo é "invento"
  Então recebe 400

Cenário: slug inventado
  Quando o slug é "inventado", "_template", "../clientes/bya" ou "BYA"
  Então recebe 400

Cenário: texto puro sem preflight
  Quando o corpo é text/plain contendo JSON
  Então o evento é aceito

Cenário: texto puro acima de 2 KB
  Então recebe 413

Cenário: origem inválida
  Quando utm_source é "a b!"
  Então o evento é gravado com a origem vazia

Cenário: três eventos da mesma sessão
  Quando uma sessão registra o mesmo tipo três vezes
  Então a contagem do tipo é 1

Cenário: corte de fuso
  Dado um evento às 22h de São Paulo do dia 10
  Quando se pede o dia 10
  Então ele conta no dia 10

Cenário: funil por origem
  Dado duas sessões do site, uma com origem "instagram" e outra direta
  Então o bloco por origem mostra cada funil separado

Cenário: salão sem banco
  Quando se pede o detalhe de um salão sem banco
  Então recebe as listas vazias, sem erro

Cenário: salão parado
  Dado um salão ativo, sem agendamento há 8 dias e sem pedido recente
  Então há um alerta grave "está parado"

Cenário: teste terminando
  Dado um salão em teste com 4 dias restantes
  Então há um alerta médio com a ação de cobrar pelo WhatsApp do dono
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-03, RF-06, RF-08 | Must | base de tudo o que a tela mostra |
| RF-04, RF-05, RF-07, RF-09 | Should | analisam e agem, com alternativa manual |

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| ME-01 | os avisos do pedido não aparecem em nenhuma tela | Média |
| ME-02 | não há aviso ativo de pedido com erro ou aguardando; só a tela | Média |
| ME-03 | remarcar grava `cancelado`, e a nova marcação conta como outro agendamento; evento apagado no Google continua `confirmado` | Média |
| ME-04 | conexão com o banco guardada para sempre; salão excluído e recriado com o mesmo nome mostra dados antigos | Baixa |
| ME-05 | o token do coletor é público; eventos falsos dentro do limite por IP; sem descarte | Baixa |
| ME-06 | ocupação sem desconto de almoço e de horários por profissional | Baixa |
| ME-07 | "escolher profissional" inflado em salão com uma só pessoa; um slug reaproveitado herda o teste errado | Baixa |
| ME-08 | em produção o corpo JSON do coletor aceita até **1 MB**, e não 2 KB: o analisador global lê antes do analisador do coletor (🟢 pela ordem das rotas; o limite de 2 KB vale só para texto puro) | Baixa |
| R-30 | salão pagante criado pelo site aparece como "Teste encerrado" para sempre | Média |

## Desejado, ainda não implementado

| ID | Efeito nesta unit |
|---|---|
| D-02 | separar remarcação de cancelamento mudaria a taxa de cancelamento e o total de agendamentos |
| D-03 | registrar quem confirmou presença pediria um número novo no funil |
| D-04 | com cobrança automática, "Em teste", "Teste encerrado" e "Ativo" precisam ser decididos pelo plano, e não só pela data; o alerta "hora de mandar o link de pagamento" hoje é um passo manual |

## Lacunas

- 🔴 Se os sites dos salões enviam eventos de landing page (só o `slotme_lp` é usado de fato?).
- 🟢 _[Resposta do dono, 2026-12-01]_ **Não há cópia de segurança** (vale para `metricas.db` também), e a restauração nunca foi testada.
- 🔴 Quais números a administração usa hoje para decidir (nenhum limite de alerta foi validado com dados reais).

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `painel/lib/metricas.js` | `inserirLpEvento`, `getMetricas`, `getSite`, `getSalao`, `slugValido`, `limparUtm`, `periodoUtc` | 🟢; com teste |
| `painel/lib/coletor.js` | `criarColetor`, `POST /api/evento` | 🟢; com teste |
| `painel/server.js` | `GET /api/metricas`, `GET /api/metricas/salao/:slug`, telas, `POST /api/pedidos/:protocolo/reprocessar` | 🟢; sem teste |
| `painel/public/metricas-comum.js` | período, `maiorPerda`, `situacao`, `delta`, `htmlFunil`, login | 🟢; sem teste |
| `painel/public/metricas.html`, `salao.html`, `metricas.css` | as duas telas | 🟢 `metricas.html` / 🟡 `salao.html` |
| `painel/__tests__/metricas.test.js`, `coletor.test.js` | testes | 🟢 |
