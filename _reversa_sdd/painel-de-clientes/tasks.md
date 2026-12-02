# Painel de clientes — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] Node.js 22 e as dependências do painel (`express`, `helmet`, `cookie-parser`, `express-rate-limit`, `cors`, `better-sqlite3`, `googleapis`)
- [ ] Imagem do painel com o Docker CLI e o plugin Compose
- [ ] Projeto montado **no mesmo caminho** do servidor (`PROJETO_RAIZ`), socket do Docker e `DOCKER_CONFIG`
- [ ] Molde de salão (`clientes/_template`) e `cloudflared_config.yml`
- [ ] `.env` do painel: senha, segredo do cookie, chave do WAHA, credenciais do Cloudflare

## Tarefas

- [ ] T-01, Filtro de acesso, fechado por padrão, antes de todas as rotas
  - Origem no legado: `painel/lib/acesso.js`
  - Critério de pronto: os cenários de acesso de `requirements.md`, inclusive `X-Forwarded-Host` e `cf-ray` forjados
  - Confiança: 🟢. Decidir antes: se a parte pública deve sair deste processo (IF-04, D-04, D-05)

- [ ] T-02, Login, cookie e limite de tentativas
  - Origem no legado: `painel/server.js`
  - Critério de pronto: 6ª tentativa errada em 15 minutos é bloqueada; acertos não contam
  - Confiança: 🟢. Decidir antes: cookie com valor aleatório e revogável, segredo sem valor padrão (PC-11)

- [ ] T-03, Leitura e escrita do `.env` preservando comentários, com a remoção de `\r`, `\n` e `$`
  - Origem no legado: `painel/lib/env.js`
  - Critério de pronto: comentários inline preservados; chave nova no fim
  - Confiança: 🟢

- [ ] T-04, Listar, ler, validar, normalizar e gravar a ficha e o `.env`
  - Origem no legado: `painel/lib/clientes.js`
  - Critério de pronto: R-07 a R-14
  - Confiança: 🟢. **Decidir antes:** gravar mesclando, e não substituindo (PC-01); ID estável do profissional (R-17); aceitar valor vazio (PC-05); validar expediente, passo, janela e véspera (PC-07)

- [ ] T-05, Escolha da porta, com a lista de reservadas
  - Origem no legado: `painel/lib/clientes.js`, `proximaPorta`, `PORTAS_RESERVADAS`
  - Critério de pronto: pula reservadas e em uso
  - Confiança: 🟢. Decidir antes: onde guardar a lista, hoje fixa no código; portas de salões excluídos (PC-03)

- [ ] T-06, Criar a pasta de um salão, com validação prévia e segredos próprios
  - Origem no legado: `painel/lib/criar.js`
  - Critério de pronto: nada é criado em caso de erro; `.env` com `WEBHOOK_TOKEN` e `AGENDA_ICS_SEGREDO`
  - Confiança: 🟢. Decidir antes: o padrão `central` e os valores de endereço e CORS em "Novo cliente" (PC-06); criação em um passo só (PC-12)

- [ ] T-07, Ambiente fechado para o Docker
  - Origem no legado: `painel/lib/ambiente-docker.js`
  - Critério de pronto: a senha do painel nunca chega ao Compose
  - Confiança: 🟢 na `origin/main`

- [ ] T-08, Aplicar, pausar, reativar, excluir e situação, pelo Docker
  - Origem no legado: `painel/lib/aplicar.js`, `pausar.js`, `deletar.js`
  - Critério de pronto: pausar preserva dados; excluir apaga a pasta
  - Confiança: 🟢. **Decidir antes:** responder só depois de terminar (PC-10); cópia do banco antes de excluir e não prosseguir se o `down` falhar (PC-08); remover DNS e rota ao excluir (PC-03); consolidar a função `rodar` (DT-08)

- [ ] T-09, Publicar o endereço: DNS, rota do túnel e reinício
  - Origem no legado: `painel/lib/cloudflare.js`
  - Critério de pronto: a entrada fica acima do catch-all e o reinício acontece depois da resposta
  - Confiança: 🟢. Decidir antes: não duplicar entradas, conferir que o salão existe e o resultado real do reinício; não alterar arquivo versionado (IF-05)

- [ ] T-10, Rotas de administração e telas estáticas
  - Origem no legado: `painel/server.js`
  - Critério de pronto: o contrato de `contracts.md`
  - Confiança: 🟢. Decidir antes: validar o slug em todas as rotas (PC-09)

- [ ] T-11, Tela da lista, do formulário e do modal de log
  - Origem no legado: `painel/public/index.html`, `app.js`, `styles.css`
  - Critério de pronto: criar, editar, aplicar, pausar e excluir pela tela
  - Confiança: 🟢 `app.js`. **Decidir antes:** não perder `email_dono`, `rede_social`, `og_imagem`, `email` dos profissionais, mensagens de várias linhas e boas-vindas (PC-01, PC-02); mandar o `id`; incluir `BLOQUEAR_DIA_ATUAL` nas chaves editáveis (PC-04); o modo `desativado` (PC-05)

- [ ] T-12, Links da agenda na tela de edição
  - Origem no legado: `painel/public/app.js`, `mostrarLinksAgenda`
  - Critério de pronto: um link do dono e um por profissional
  - Confiança: 🟢. Ver `agenda-por-assinatura`

- [ ] T-13, Script de senhas do webhook, com `--simular`, sem trocar existentes e sem imprimir
  - Origem no legado: `painel/lib/tokens-webhook.js`, `painel/gerar-tokens-webhook.js`
  - Critério de pronto: termina com erro se alguém continua sem senha
  - Confiança: 🟢

- [ ] T-14, Situação de cada contêiner (`app` **e** `cron`)
  - Origem no legado: `painel/lib/pausar.js`, `estaAtivo` (só o `app`)
  - Critério de pronto: um `cron` parado aparece
  - Confiança: 🟡 melhoria (PC-14)

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, internet x rede local, inclusive tentativas de se passar por rede local (`acesso.test.js`)
- [ ] TT-02, caracteres de controle no `.env` (`seguranca.test.js`), `$` no `.env` e ambiente do Docker (`origin/main`)
- [ ] TT-03, senha do webhook em salão novo e no script (`tokens-webhook*.test.js`)

Não existem no legado 🟢:

- [ ] TT-04, `clientes.js`: validar, normalizar, gravar, listar e portas
- [ ] TT-05, gravar sem perder campos (depende da decisão da T-04)
- [ ] TT-06, `criar.js`: validação prévia e arquivos gerados
- [ ] TT-07, `aplicar`, `pausar` e `deletar` com um Docker simulado
- [ ] TT-08, `cloudflare.js`: entrada acima do catch-all, `urlPorPorta`, falhas
- [ ] TT-09, login: limite e cookie
- [ ] TT-10, a tela, com um navegador de teste (salvar sem apagar)

## Tarefas de Migração de Dados

- [ ] TM-01, Manter o formato de `dados.json` e do `.env`, lidos pelo motor, pelo distribuidor e pelo cadastro
- [ ] TM-02, Antes de trocar a gravação, **restaurar** dos salões já salvos pela tela os campos perdidos (`email_dono`, `og_imagem`, mensagens), que o histórico do Git não guarda
- [ ] TM-03, Renumeração de IDs: avaliar o efeito nos links `.ics` já entregues (AG-01)

## Ordem Sugerida

1. T-03, T-04, T-05: arquivos e regras, sem Docker.
2. T-06 e T-07: criar e ambiente.
3. T-08, T-09: Docker e endereço.
4. T-01, T-02, T-10: acesso e rotas.
5. T-11 a T-14: tela e operação. As decisões de PC-01 e PC-02 **antes** da T-11.

## Lacunas Pendentes (🔴)

- Quais salões reais foram salvos pela tela e já perderam dados.
- DNS e rotas de salões excluídos que ainda existem no servidor.
- Como o `cloudflared` roda no servidor.
