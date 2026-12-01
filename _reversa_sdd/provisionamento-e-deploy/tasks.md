# Provisionamento e deploy — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.
> As tarefas marcadas 🟡 são melhorias que o legado **não** tem.

## Pré-requisitos

- [ ] Um servidor Linux com Docker Engine e Compose, acessível por SSH
- [ ] Um domínio no Cloudflare, um túnel criado e o arquivo de credenciais dele
- [ ] Um projeto Google Cloud com uma conta de serviço e o arquivo `credentials.json`
- [ ] Um número de WhatsApp para a sessão central
- [ ] O repositório clonado no servidor, com o caminho definido em `PROJETO_RAIZ`
- [ ] Os códigos das units de aplicação (motor, painel) prontos para construir

## Tarefas

- [ ] T-01, Imagem do motor
  - Origem no legado: `app/Dockerfile`, `app/.dockerignore`
  - Critério de pronto: a imagem sobe com `node server.js`; não contém segredos, bancos nem testes
  - Confiança: 🟢. Decidir antes: versionar a etiqueta (`v1` fixa, IF-09), usar `npm ci` e rodar sem root (IF-11)

- [ ] T-02, Imagem do painel, com Docker CLI e Compose
  - Origem no legado: `painel/Dockerfile`, `painel/.dockerignore`
  - Critério de pronto: `docker compose version` funciona dentro do container
  - Confiança: 🟢. Decidir antes: excluir `*.db` (IF-10) e fixar a versão do Compose

- [ ] T-03, Rede `agenda-net`, criada uma vez
  - Origem no legado: comentário do compose do molde
  - Critério de pronto: `docker network inspect agenda-net` responde
  - Confiança: 🟢

- [ ] T-04, Molde do salão: `.env`, `dados.json` e `docker-compose.yml`
  - Origem no legado: `clientes/_template/`
  - Critério de pronto: um salão novo sobe sem editar o compose
  - Confiança: 🟢. Decidir antes: incluir no `.env` as chaves que o código lê e o molde não traz, e `healthcheck` (IF-02)

- [ ] T-05, WAHA com chave obrigatória e sessão persistida
  - Origem no legado: `waha/docker-compose.yml`
  - Critério de pronto: sem `waha/.env`, o compose recusa; com ele, a sessão sobrevive a recriar o container
  - Confiança: 🟢. Decidir antes: fixar a versão da imagem

- [ ] T-06, Distribuidor, sem porta publicada
  - Origem no legado: `dispatcher/docker-compose.yml`
  - Critério de pronto: só containers da `agenda-net` o alcançam
  - Confiança: 🟢

- [ ] T-07, Painel, com o projeto montado no mesmo caminho do servidor
  - Origem no legado: `painel/docker-compose.yml`
  - Critério de pronto: "Aplicar" um salão funciona; os volumes apontam para o caminho certo
  - Confiança: 🟢. Decidir antes: se a parte pública deve sair do processo que tem o socket (IF-04)

- [ ] T-08, Túnel e rotas
  - Origem no legado: `cloudflared_config.yml`
  - Critério de pronto: cada endereço de salão responde; o resto dá 404
  - Confiança: 🟢. Decidir antes: onde fica a fonte da verdade, já que o painel altera o arquivo versionado e o servidor tem outra cópia (IF-05)

- [ ] T-09, Regras do Git: o que não se versiona e fim de linha
  - Origem no legado: `.gitignore`, `.gitattributes`
  - Critério de pronto: `git status` nunca mostra `.env`, bancos, `credentials.json`, fotos nem fichas reais
  - Confiança: 🟢

- [ ] T-10, Script de criação de salão
  - Origem no legado: `scripts/novo-cliente.sh`
  - Critério de pronto: cria um salão **completo**, a partir da pasta onde está
  - Confiança: 🟢. **Decidir antes:** achar a raiz do projeto (IF-06); validar o slug e a porta; criar o segredo da agenda e a chave do WAHA (IF-07); ou aposentar o script e usar só o painel

- [ ] T-11, Script de atualização de salão
  - Origem no legado: `scripts/atualizar-cliente.sh`
  - Critério de pronto: `up`, carga da ficha e `restart`, imprime o endereço
  - Confiança: 🟢. Mesma decisão da T-10 sobre a raiz

- [ ] T-12, Script de troca da chave do WAHA, com simulação, cópias, recriação e conferência da sessão
  - Origem no legado: `scripts/trocar-chave-waha.sh`
  - Critério de pronto: sem `--aplicar` nada muda; nenhuma chave aparece na tela; reexecutar não quebra
  - Confiança: 🟢

- [ ] T-13, Script de teste de agendas
  - Origem no legado: `scripts/testar-agendas.js`
  - Critério de pronto: cria, compartilha e apaga uma agenda de teste
  - Confiança: 🟢

- [ ] T-14, Roteiros de publicação: código do motor, painel, ficha, textos e `.env`
  - Origem no legado: `CLAUDE.md`, `docs/DOCUMENTACAO-SLOTME.md` §6 e §8.4
  - Critério de pronto: cada tipo de mudança tem comandos prontos com o prefixo `sudo env DOCKER_CONFIG=…`
  - Confiança: 🟢

- [ ] T-15, Cópia de segurança dos dados do servidor, com teste de restauração
  - Origem no legado: não existe
  - Critério de pronto: `banco_dados/`, `.env`, fichas, fotos, `pedidos/`, `metricas.db`, `waha/sessions/` e `credentials.json` são copiados periodicamente para fora do servidor, e uma restauração foi testada
  - Confiança: 🟡 melhoria (IF-01)

- [ ] T-16, Vigilância: `healthcheck` nos containers e aviso fora da tela
  - Origem no legado: não existe
  - Critério de pronto: sessão do WhatsApp caída, `cron` parado ou distribuidor com erro geram um aviso
  - Confiança: 🟡 melhoria (IF-02, NO-01)

- [ ] T-17, Roteiro para trocar o número central pelo de reserva
  - Origem no legado: documentação §8.7 (só reconexão por QR)
  - Critério de pronto: passos escritos e testados com o `navalha_de_ouro`
  - Confiança: 🟡 o dono tem números de reserva, mas eles **não estão conectados**: o roteiro é "reconectar uma sessão do WAHA", e não "mudar uma variável" _[resposta de 2026-12-01]_

- [ ] T-18, Rotação e prazo dos logs
  - Origem no legado: não existe
  - Critério de pronto: os compose definem limite de tamanho e número de arquivos
  - Confiança: 🟡 melhoria (IF-08)

## Tarefas de Teste

Não há teste de infraestrutura no legado 🟢. Sugeridos:

- [ ] TT-01, construir as duas imagens e inspecionar que não contêm segredos nem bancos
- [ ] TT-02, subir um salão de teste e conferir containers, rede, volumes e porta
- [ ] TT-03, `docker compose config` do molde sem avisos
- [ ] TT-04, o WAHA recusa subir sem chave
- [ ] TT-05, `trocar-chave-waha.sh` em simulação, num servidor de teste
- [ ] TT-06, `novo-cliente.sh` a partir de `scripts/` (hoje falha)
- [ ] TT-07, restauração de uma cópia de segurança num servidor limpo (depende da T-15)
- [ ] TT-08, `git status` limpo depois de criar um salão pelo painel

## Tarefas de Migração de Dados

- [ ] TM-01, Mover os dados para um servidor novo: copiar `clientes/*/banco_dados`, `.env`, `dados.json`, `fotos`, `painel/pedidos`, `painel/metricas.db`, `waha/sessions`, `app/credentials.json` e os `.env` do painel e do WAHA
- [ ] TM-02, Preservar os endereços e portas: eles estão em mensagens já enviadas aos clientes finais (PC-03)
- [ ] TM-03, Recriar, na ordem, rede, WAHA, distribuidor, salões e painel; reconectar a sessão do WhatsApp por QR se ela não voltar sozinha

## Ordem Sugerida

1. T-03, T-09: rede e regras do Git.
2. T-01, T-04: motor e molde.
3. T-05, T-06: WhatsApp e distribuidor.
4. T-02, T-07: painel.
5. T-08: túnel.
6. T-10 a T-14: scripts e roteiros.
7. T-15 a T-18, só se forem decididas.

## Lacunas Pendentes (🔴)

- ~~Se há cópia de segurança no servidor.~~ Respondida em 2026-12-01: **não há**, e a restauração nunca foi testada. Vira tarefa certa (T-15), e não mais dúvida.
- Versão do Docker Compose do servidor.
- Como o `cloudflared` roda de verdade.
- Capacidade do servidor.
