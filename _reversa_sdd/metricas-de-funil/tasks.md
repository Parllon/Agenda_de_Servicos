# Métricas de funil — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] `agendamento-online` (grava `eventos` e `agendamentos` no banco de cada salão, com `criado_em` em UTC)
- [ ] `painel-de-clientes` (`clientes.js`, situação, endereço pela porta) e `cadastro-automatico` (pedidos e `trial_ate`)
- [ ] `better-sqlite3` 9.x e Node 22
- [ ] `METRICS_TOKEN` no `.env` do painel e os sites configurados para enviar eventos

## Tarefas

- [ ] T-01, Banco `lp_eventos`, com índice e migração das colunas de origem
  - Origem no legado: `painel/lib/metricas.js`, início do arquivo
  - Critério de pronto: banco antigo e vazio terminam com o mesmo esquema
  - Confiança: 🟢. Decidir antes: descarte de eventos antigos (ME-05)

- [ ] T-02, Período em dias de São Paulo
  - Origem no legado: `painel/lib/metricas.js`, `periodoUtc`, `limitesSP`, `diaSP`
  - Critério de pronto: o dia 10 vai de 10 às 03:00 UTC até 11 às 02:59:59 UTC; data inválida cai nos últimos 30 dias
  - Confiança: 🟢

- [ ] T-03, Coletor: roteador, tipos, slugs, sessão, origem e token
  - Origem no legado: `painel/lib/coletor.js`; `painel/lib/metricas.js`, `slugValido`, `limparUtm`, `inserirLpEvento`
  - Critério de pronto: os cenários de coleta de `requirements.md`
  - Confiança: 🟢. Decidir antes: limite de 2 KB também para JSON (ME-08) e comparação do token em tempo constante

- [ ] T-04, Agregação dos salões (`getMetricas`)
  - Origem no legado: `painel/lib/metricas.js`
  - Critério de pronto: pessoas distintas; agendamentos por status; série por dia; último agendamento fora do período
  - Confiança: 🟢. **Decidir antes:** separar remarcação de cancelamento (D-02, ME-03); conexões que reabrem quando o salão é recriado (ME-04)

- [ ] T-05, Agregação do site, com origem por sessão (`getSite`)
  - Origem no legado: `painel/lib/metricas.js`
  - Critério de pronto: funil na ordem das etapas, por pessoa, e por origem
  - Confiança: 🟢

- [ ] T-06, Detalhe do salão: serviços, profissionais, ocupação e mapa de calor
  - Origem no legado: `painel/lib/metricas.js`, `getSalao`
  - Critério de pronto: R-23 a R-28
  - Confiança: 🟢. Decidir antes: descontar almoço e horários por profissional (ME-06); usar `FOLGAS` do motor quando o `.env` não tem

- [ ] T-07, Rotas de leitura, com login e validação do slug
  - Origem no legado: `painel/server.js`, `GET /api/metricas`, `GET /api/metricas/salao/:slug`
  - Critério de pronto: 404 em slug inexistente; 401 sem login
  - Confiança: 🟢

- [ ] T-08, Funções comuns da tela: período, comparação, `maiorPerda`, `situacao`, `delta`, `htmlFunil`, login
  - Origem no legado: `painel/public/metricas-comum.js`
  - Critério de pronto: passo pulado não conta como perda
  - Confiança: 🟢. Decidir antes: onde fica a situação de um salão que passou a pagar (D-04)

- [ ] T-09, Tela da visão geral: indicadores, alertas, gráfico, funil do site, tabela e pedidos
  - Origem no legado: `painel/public/metricas.html`
  - Critério de pronto: R-29 a R-35 e R-37 a R-41
  - Confiança: 🟢. Decidir antes: mostrar os avisos do pedido (ME-01) e avisar fora da tela (ME-02)

- [ ] T-10, Tela do detalhe do salão
  - Origem no legado: `painel/public/salao.html`, `metricas.css`
  - Critério de pronto: indicadores, funil, calor, serviços e profissionais
  - Confiança: 🟡 `salao.html` foi lido só pela escavação

- [ ] T-11, Variáveis de ambiente e lista de slugs extras
  - Origem no legado: `painel/lib/coletor.js`, `metricas.js`
  - Critério de pronto: `METRICS_SLUGS_EXTRAS` troca a lista; vazio recusa tudo
  - Confiança: 🟢

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, tipos aceitos e recusados; slugs; texto puro, corpo e token; `sessaoId`; `OPTIONS`; origem válida e inválida (`coletor.test.js`)
- [ ] TT-02, período, contagem distinta, corte de fuso, bloco do site por origem, série diária, `ultimoAgendamento`, detalhe do salão e salão sem banco (`metricas.test.js`)

Não existem no legado 🟢:

- [ ] TT-03, `maiorPerda`, `situacao`, alertas e ordenação (hoje só rodam no navegador)
- [ ] TT-04, as rotas de leitura, com login
- [ ] TT-05, salão com banco antigo, sem `eventos` ou sem `criado_em`
- [ ] TT-06, o limite de corpo JSON do coletor, com o analisador global presente
- [ ] TT-07, as telas, num navegador de teste

## Tarefas de Migração de Dados

- [ ] TM-01, Preservar `metricas.db` e fazer cópia de segurança dele (🟢 confirmado pelo dono em 2026-12-01: hoje não há)
- [ ] TM-02, Manter `criado_em` em UTC, `status` com dois valores e os 6 tipos do funil: o painel lê o arquivo do salão diretamente (CT-01)
- [ ] TM-03, Preservar `trial_ate` dos pedidos existentes

## Ordem Sugerida

1. T-01 e T-02: base e período.
2. T-03: coleta; já dá para receber eventos.
3. T-04 a T-06: cálculos, com os testes.
4. T-07 a T-11: rotas e telas. As decisões D-02 e D-04 **antes** da T-04 e da T-08.

## Lacunas Pendentes (🔴)

- ~~Se há cópia de segurança de `metricas.db`.~~ Respondida em 2026-12-01: não há.
- Se os sites dos salões enviam eventos de landing page.
- Quais indicadores e limites de alerta a administração realmente usa.
