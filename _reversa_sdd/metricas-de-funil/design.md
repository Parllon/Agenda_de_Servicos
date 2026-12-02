# Métricas de funil — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Formatos das chamadas: `contracts.md`.

## Interface

### Rotas

| Método | Caminho | Acesso | Resposta |
|---|---|---|---|
| POST, OPTIONS | `/api/evento` | internet e rede local, com token | 200, 400, 403, 413 |
| GET | `/api/metricas` | rede local, com login | `{clientes, site}` |
| GET | `/api/metricas/salao/:slug` | rede local, com login | `{ficha, metricas}` |
| GET | `/metricas`, `/metricas/salao/:slug` | rede local | tela |

### Funções

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `criarColetor` | `({token, limite})` | roteador do Express | 🟢 |
| `inserirLpEvento` | `(slug, sessaoId, tipo, utm)` | nada | 🟢 |
| `getMetricas` | `(slugs, inicio, fim)` | objeto por slug | 🟢 |
| `getSite` | `(inicio, fim)` | objeto por site extra | 🟢 |
| `getSalao` | `(slug, inicio, fim, cfg, agora?)` | métricas do salão e detalhe | 🟢 |
| `periodoUtc` | `(inicio, fim, agora?)` | `{dtInicio, dtFim}` em UTC | 🟢 |
| `slugValido`, `limparUtm`, `slugsExtras` | — | — | 🟢 |

## Armazenamento

| Onde | O quê | Acesso |
|---|---|---|
| `painel/metricas.db` (`METRICAS_DB`) | tabela `lp_eventos` | leitura e escrita, modo WAL |
| `clientes/<slug>/banco_dados/agendamentos.db` | tabelas `eventos`, `agendamentos`, `profissionais` | **somente leitura**, uma conexão guardada por salão |
| `.env`, ficha, `cloudflared_config.yml`, registros de pedido | expediente, folgas, contato, endereço e teste | leitura |

`lp_eventos`: `id`, `slug`, `sessao_id`, `tipo`, `criado_em` (UTC), `utm_source`, `utm_medium`, `utm_campaign` (padrão vazio). Índice `idx_lp_slug_tipo (slug, tipo, criado_em)`. As colunas de origem são acrescentadas por migração, e linhas antigas ficam com origem vazia. 🟢

## Fluxo Principal

### 1. Coleta 🟢

```mermaid
flowchart TD
    A["POST /api/evento"] --> B["limite por IP: 300/min"]
    B --> C["corpo: JSON, ou texto lido como JSON"]
    C -->|"ilegível ou não é objeto"| E400["400"]
    C --> D{"token confere?"}
    D -->|"não"| E403["403"]
    D --> F{"tipo, sessaoId e slug válidos?"}
    F -->|"não"| E400
    F -->|"sim"| G["grava em lp_eventos, com a origem limpa"]
    G -->|"falhou"| LOG["registra no log"]
    G --> OK["200 ok"]
    LOG --> OK
```

A ordem das verificações é: corpo, token, tipo, `sessaoId`, slug.

### 2. Período 🟢

`periodoUtc(inicio, fim)` transforma dois dias de São Paulo em dois instantes UTC: o início do primeiro dia às 03:00 UTC e o fim do último às 02:59:59 UTC do dia seguinte. Datas fora de `AAAA-MM-DD` caem no padrão: o último dia é hoje em São Paulo e o primeiro, 30 dias antes.

### 3. `getMetricas` 🟢

1. Uma consulta à landing page de todos os slugs pedidos: pessoas distintas por `(slug, tipo)` no período.
2. Para cada slug:
   - `lp`: os 5 tipos, com zero para os ausentes;
   - se há banco do salão e a tabela `eventos` existe, pessoas distintas por tipo, só para os 6 tipos do funil;
   - agendamentos criados no período, agrupados por status; só `confirmado` e `cancelado` são contados;
   - série por dia: `date(criado_em, '-3 hours')`;
   - `ultimoAgendamento`: o maior `criado_em` do banco inteiro, em ISO UTC.
3. O nome do salão vem da ficha, ou do slug.

### 4. `getSite` 🟢

Para cada slug extra: pessoas por tipo; funil como lista em ordem de etapa; e o mesmo funil por origem, em que a origem de cada sessão é o maior `utm_source` entre seus eventos.

### 5. `getSalao` 🟢

1. Parte de `getMetricas` para o período.
2. Lê profissionais, agendamentos do período (qualquer status), agendamentos para o calor e confirmados criados até 120 dias antes do início.
3. **Serviços:** contagem por nome, 8 maiores.
4. **Profissionais:** por `profissional_id`, com total, cancelados e minutos; um ID sem cadastro vira `Profissional <id>`.
5. **Ocupação:** minutos confirmados com `inicio` no período ÷ (dias abertos × horas de expediente × 60), com teto de 1.
6. **Calor:** janela mínima de 30 dias terminando no último dia; linhas são os dias abertos de segunda a domingo; colunas, faixas de 2 horas do expediente; a hora vem do horário de São Paulo.
7. Sem banco, ou com banco antigo, devolve o que já tem.

Parâmetros do `.env` usados: `EXPEDIENTE_INICIO` (padrão 9), `EXPEDIENTE_FIM` (padrão 19, e precisa ser maior que o início) e `FOLGAS`.

### 6. Telas 🟢

**Visão geral (`metricas.html`)**

1. Pede ao mesmo tempo as métricas do período, as do período anterior, a lista de salões e a de pedidos. Se só uma falha, mostra o resto com o aviso "alguns dados não carregaram".
2. `montarSaloes`: cruza métricas, situação e pedido de cada salão; calcula o funil de 6 passos, a maior perda, a série e se está parado; ordena por prioridade (parado, teste encerrado e teste a até 5 dias vêm primeiro) e, depois, por agendamentos.
3. Mostra indicadores (agendamentos pelo link, taxa de cancelamento, salões por situação, cadastros pelo site), alertas, gráfico por dia ou semana, funil do site com origens, tabela de salões e os 10 pedidos mais recentes.

**Detalhe (`salao.html`)**: indicadores, funil, mapa de calor, serviços e profissionais.

**Funções comuns (`metricas-comum.js`)**: `situacao`, `maiorPerda`, `delta`, `htmlFunil`, datas em São Paulo, login e período guardado no navegador.

`maiorPerda(passos, minimo = 5)` descarta passos com zero que têm gente depois, e escolhe a maior queda entre passos seguidos cuja base tenha ao menos `minimo` pessoas.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Salão sem banco | zeros nas contagens | 🟢 |
| Banco sem a tabela `eventos` | funil zerado | 🟢 |
| Banco sem `criado_em` | agendamentos ignorados | 🟢 |
| Salão excluído e recriado | a conexão guardada pode mostrar dados antigos (ME-04) | 🟢 |
| Slug do detalhe inválido ou inexistente | 404 | 🟢 |
| Erro nos cálculos | 500 `Falha ao carregar métricas` ou `Falha ao carregar o salão` | 🟢 |
| Pedidos ou lista de salões indisponíveis | a tela segue com o que há | 🟢 |
| Sem login | 401, e a tela mostra a senha | 🟢 |

## Configuração 🟢

| Variável | Padrão | Efeito |
|---|---|---|
| `METRICS_TOKEN` | vazio | sem ele, o coletor recusa tudo |
| `METRICS_SLUGS_EXTRAS` | `slotme_lp` | sites que não são pasta de salão |
| `METRICAS_DB` | `painel/metricas.db` | local do banco (`:memory:` nos testes) |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| `better-sqlite3` 9.x | os bancos | 🟢 |
| `agendamento-online` | grava `eventos` e `agendamentos` | 🟢 |
| `cadastro-automatico` | pedidos e `trial_ate` | 🟢 |
| `painel-de-clientes` | lista de salões, situação, endereço pela porta | 🟢 |
| Sites e landing pages | enviam os eventos | 🟢 |

## Decisões de Design Identificadas

| Decisão | Evidência | Conf. |
|---------|-----------|-------|
| Contar pessoas, não cliques | cabeçalho de `metricas.js` | 🟢 |
| Dias de São Paulo, fuso fixo | `periodoUtc` | 🟢 |
| O banco de cada salão é a fonte do funil dele; o painel só lê | `getClienteDb` | 🟢 |
| Lista fechada de tipos e de slugs | `TIPOS_EVENTO`, `slugValido` | 🟢 |
| Texto puro como forma de enviar entre domínios sem preflight | comentário de `coletor.js` | 🟢 |
| Falha de gravação não vira erro para quem envia | `coletor.js` | 🟢 |
| Roteador do coletor separado do servidor, para testar sozinho | comentário de `coletor.js` | 🟢 |

## Estado Interno

🟢 Em memória: as conexões aos bancos dos salões. Em disco: `metricas.db`. O estado do navegador guarda o período e a comparação em `localStorage`.

## Observabilidade

- 🟢 `[metricas/evento]`, `[metricas/api]`, `[metricas/salao]`, `[metricas] erro ao abrir DB de <slug>`.
- 🟢 A tela mostra a hora da última atualização e o período, em horário de Brasília.

## Riscos e Lacunas

- 🟡 O limite de 2 KB do coletor só vale para texto; JSON passa pelo analisador global de 1 MB (ME-08).
- 🟡 A tabela `lp_eventos` cresce sem descarte (ME-05).
- 🟡 `trial_ate` vem do pedido com o mesmo slug: slug reaproveitado herda o teste errado (ME-07).
- 🔴 Se vale ter um aviso fora da tela, como mensagem, para pedido com erro ou salão parado (ME-02).
