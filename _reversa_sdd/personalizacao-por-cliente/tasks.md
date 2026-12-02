# Personalização por cliente — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] `agendamento-online` (a página e o servidor que a monta)
- [ ] Molde de salão com `.env` e `dados.json`
- [ ] Acesso às fontes do Google e ao CDN do Tailwind para o teste visual

## Tarefas

- [ ] T-01, Tabela de 8 temas, com 8 cores em canais `R G B`, duas fontes, URL da fonte e rótulos
  - Origem no legado: `app/temas.js`, `TEMAS`
  - Critério de pronto: cada tema gera as 10 variáveis de `cssVars`
  - Confiança: 🟢. Decidir antes: fonte única de temas e perfis para motor, painel e script (DT-03)

- [ ] T-02, Tabela de 7 perfis com 5 textos cada
  - Origem no legado: `app/temas.js`, `PERFIS`
  - Critério de pronto: fallback para os rótulos do tema se o perfil for inválido
  - Confiança: 🟢. Decidir antes: usar o perfil também no rótulo do resumo (IN-01) e se o padrão fica no feminino

- [ ] T-03, `cssVars`: montar o bloco de variáveis
  - Origem no legado: `app/temas.js`, `cssVars`
  - Critério de pronto: texto `--c-…:R G B;…;--f-…`
  - Confiança: 🟢

- [ ] T-04, `gerarTemaCustomizado` com a tabela de cálculo de `design.md`
  - Origem no legado: `app/temas.js`, funções de conversão e `gerarTemaCustomizado`
  - Critério de pronto: a primária sai idêntica à escolhida; os dois modos geram paletas diferentes
  - Confiança: 🟢. Decidir antes: validar o formato e conferir contraste (IN-09); fonte própria

- [ ] T-05, Resolver tema, perfil e identidade ao subir, com a precedência ficha, `.env`, padrão
  - Origem no legado: `app/server.js`, começo do arquivo
  - Critério de pronto: os cenários de tema, tema inexistente e perfil de `requirements.md`
  - Confiança: 🟢. Decidir antes: remover a identidade de um salão específico como padrão (DT-14)

- [ ] T-06, Montar a página uma vez, com os marcadores e o escape
  - Origem no legado: `app/server.js`, `paginaInicial`, `escHtml`; `app/public/index.html`
  - Critério de pronto: nome malicioso aparece como texto, com um só `</title>`
  - Confiança: 🟢 na `origin/main`

- [ ] T-07, Rota `/link`, com prévia, escape e redirecionamento
  - Origem no legado: `app/server.js`, `GET /link`
  - Critério de pronto: `og:*` presentes; atributos não escapam do contexto
  - Confiança: 🟢

- [ ] T-08, Foto do profissional com inicial de reserva e `/fotos` somente leitura
  - Origem no legado: `app/public/app.js`, `carregarProfissionais`; `clientes/_template/docker-compose.yml`
  - Critério de pronto: foto ausente ou quebrada mostra a inicial
  - Confiança: 🟢

- [ ] T-09, Troca de mensagens por tipo, com texto ou lista
  - Origem no legado: `app/mensagens.js`, `carregarCustom`, `VARIACOES`
  - Critério de pronto: lista vazia mantém o padrão; chave desconhecida é ignorada
  - Confiança: 🟢. Decidir antes: avisar marcador inválido na hora de salvar (NO-04)

- [ ] T-10, Opção de dois serviços (`permitir_dois_servicos`) e a dica do passo 2
  - Origem no legado: `app/server.js`; `app/public/app.js`
  - Critério de pronto: só o booleano `true` liga
  - Confiança: 🟢

- [ ] T-11, Molde do salão: `.env` e `dados.json` com todos os campos
  - Origem no legado: `clientes/_template/`
  - Critério de pronto: um salão criado do molde sobe sem erro
  - Confiança: 🟢. Decidir antes: incluir `AGENDA_ICS_SEGREDO`, `CADASTRO_PROTOCOLO` e `BLOQUEAR_DIA_ATUAL`, que o código lê e o molde não traz

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, escape de nome, subtítulo, cidade e imagem em `/` e `/link` (`xss-pagina.test.js`, `origin/main`)
- [ ] TT-02, escape de serviços e resumo no navegador (`xss-navegador.test.js`, `origin/main`)
- [ ] TT-03, estrutura das mensagens padrão (`mensagens.test.js`)

Não existem no legado 🟢:

- [ ] TT-04, `temas.js`: tema inexistente, perfil inválido, cada tema, `cssVars`
- [ ] TT-05, cor própria nos dois modos, com cor inválida e com destaque
- [ ] TT-06, `mensagens` da ficha: texto, lista, lista vazia e tipo desconhecido
- [ ] TT-07, `/link` com e sem contato e com imagem relativa
- [ ] TT-08, visual real com cada tema, em celular
- [ ] TT-09, contraste das cores próprias

## Tarefas de Migração de Dados

- [ ] TM-01, Manter os campos de `negocio` e `mensagens` sem renomear: painel, cadastro e motor leem os mesmos nomes
- [ ] TM-02, Manter a leitura de `rede_social`, que o cadastro grava e nada usa, até decidir se é descartada

## Ordem Sugerida

1. T-01 a T-04: dados e funções puras.
2. T-05 e T-06: a página.
3. T-07 a T-10: complementos.
4. T-11: molde, depois que todas as chaves forem conhecidas.

## Lacunas Pendentes (🔴)

- Combinações de tema e perfil em uso nos salões reais.
- Salões que personalizam mensagens e se o painel as alterou.
- Se a fonte própria e a validação de contraste entram no escopo.
