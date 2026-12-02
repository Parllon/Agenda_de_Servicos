# Provisionamento e deploy

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código e nos arquivos · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o **repositório** na `origin/main` (`9bff85b`). O servidor ZimaOS não foi acessado: o que existe lá pode ser diferente.
> Códigos `IF`: `../code-analysis.md` (módulo 9). Decisões: `../adrs/`.

## Visão Geral

🟢 Esta unit é a infraestrutura que faz o SlotMe existir: as imagens Docker, os arquivos de containers de cada serviço, a rede, o túnel Cloudflare, os scripts de operação e as regras do Git sobre o que pode ou não ser versionado. Não há pipeline automático: **toda publicação é manual**, num servidor só.

## Responsabilidades

- 🟢 Construir as duas imagens: o motor (`motor-agendamento:v1`) e o painel (`painel-slotme:v1`).
- 🟢 Descrever os containers de cada salão e dos serviços compartilhados.
- 🟢 Ligar tudo numa rede interna e expor só o necessário pelo túnel.
- 🟢 Guardar os dados fora dos containers.
- 🟢 Dar à operação os scripts de criação, atualização e troca de chave.
- 🟢 Impedir que segredos e dados de clientes entrem no Git e nas imagens.
- 🟢 Definir o que fazer depois de cada tipo de mudança.

**Fora desta unit:** o ciclo de vida de um salão pelo painel (`painel-de-clientes`) e a criação automática (`cadastro-automatico`), que usam a mesma infraestrutura.

## Regras de Negócio

### Imagens

| ID | Regra | Conf. |
|---|---|---|
| R-01 | Há **uma só** imagem do motor, `motor-agendamento:v1`, construída da pasta `app/`. Ela serve o `app` e o `cron` de **todos** os salões e o distribuidor, mudando só o comando | 🟢 |
| R-02 | O motor usa `node:22-slim` (Debian), e não Alpine, para o `better-sqlite3` ter binário pronto. Instala com `npm install --omit=dev`, copia o código e roda `node server.js` | 🟢 |
| R-03 | O painel usa `node:22-slim` com o Docker CLI, o plugin Compose e as ferramentas de compilação (`python3`, `make`, `g++`), porque precisa rodar `docker compose` no servidor | 🟢 |
| R-04 | A etiqueta é sempre `v1`: uma nova construção **sobrescreve** a anterior. Voltar atrás exige uma cópia guardada antes | 🟢 (IF-09) |
| R-05 | O motor exclui da imagem: `credentials.json`, `.env`, bancos, `node_modules` e testes | 🟢 |
| R-06 | O painel exclui: `node_modules`, `.env` e seus backups, `exemplo.env`, `pedidos` e testes. **Não** exclui `*.db` (IF-10) | 🟢 |
| R-07 | As imagens rodam como `root` | 🟢 (IF-11) |

### Containers e rede

| ID | Regra | Conf. |
|---|---|---|
| R-08 | Cada salão tem dois containers, `<CLIENTE>-app` e `<CLIENTE>-cron`, definidos por um `docker-compose.yml` **idêntico ao molde**. O que diferencia os salões está no `.env` | 🟢 |
| R-09 | O compose do salão **não constrói**: referencia a imagem pronta | 🟢 |
| R-10 | Só o `app` publica porta: `PORTA_EXTERNA` no servidor para a 3000 do container. Cada salão tem uma porta própria | 🟢 |
| R-11 | O `cron` depende do `app` e compartilha o banco e a ficha, mas **não** recebe as fotos | 🟢 |
| R-12 | Volumes do salão: `./banco_dados` em `/data` (leitura e escrita), `./dados.json` somente leitura, `./fotos` somente leitura (só no `app`) e `app/credentials.json` somente leitura | 🟢 |
| R-13 | Todos os containers reiniciam sozinhos (`unless-stopped`), exceto se forem parados à mão | 🟢 |
| R-14 | Motor, distribuidor e WAHA compartilham a rede Docker **externa** `agenda-net`, criada uma vez por servidor. O painel **não** entra nela | 🟢 |
| R-15 | O distribuidor usa a imagem do motor, monta `clientes/` somente leitura, **não publica porta** e escuta na 3000 interna | 🟢 |
| R-16 | O WAHA usa `devlikeapro/waha:latest` com o motor WEBJS, publica a 21465 só para a rede local e guarda a sessão em `waha/sessions/`. Se `WAHA_API_KEY` não estiver definida em `waha/.env`, **o compose se recusa a subir** | 🟢 |
| R-17 | O painel publica a 8099, monta o projeto **no mesmo caminho absoluto do servidor**, o socket do Docker e `/DATA/.docker` | 🟢 |
| R-18 | O túnel `agendamento` leva o tráfego público para as portas do servidor, por nome de endereço. A última regra responde 404 | 🟢 |

### Dados

| ID | Regra | Conf. |
|---|---|---|
| R-19 | O banco de cada salão, a ficha, o `.env`, as fotos, os pedidos, `metricas.db`, a sessão do WhatsApp e a credencial do Google existem **só no servidor** | 🟢 |
| R-20 | Não há cópia de segurança automática, nem script para isso | 🟢 (IF-01) |
| R-21 | O que não pode ser versionado: `.env` e variantes (exceto o molde), `credentials.json`, bancos, `banco_dados/`, `clientes/*/dados.json` (exceto o molde), fotos, sessões do WAHA e imagens de contexto | 🟢 |
| R-22 | Fim de linha **LF** em `*.sh`, `Dockerfile`, `*.yml` e `*.yaml`, para o Linux não quebrar | 🟢 |

### Publicação (o que fazer depois de cada mudança)

| ID | Mudou | Ação | Conf. |
|---|---|---|---|
| R-23 | Código do motor | reconstruir a imagem do motor e recriar `app` e `cron` de **cada** salão, inclusive os pausados, e o distribuidor | 🟢 |
| R-24 | Código do painel | reconstruir a imagem do painel e recriar o painel | 🟢 |
| R-25 | Ficha de um salão (profissionais, serviços, Telegram) | "Aplicar" no painel, ou `atualizar-cliente.sh`: sobe, carrega a ficha e reinicia | 🟢 |
| R-26 | Só os textos das mensagens | `restart` | 🟢 |
| R-27 | Só o `.env` | `up -d --force-recreate`. `restart` **não** recarrega variáveis | 🟢 |
| R-28 | Todo comando Docker leva o prefixo `sudo env DOCKER_CONFIG=/DATA/.docker docker …`, porque a pasta do `root` é somente leitura | 🟢 |
| R-29 | `docker build` precisa do `.` no fim | 🟢 |
| R-30 | Mudança no motor que exige ordem (como o webhook protegido): senhas no `.env` primeiro, imagem nova, distribuidor antes dos salões, salões um por vez com a Bya por último | 🟢 |
| R-31 | Voltar atrás: a imagem antiga volta primeiro; nada muda até recriar | 🟢 |
| R-32 | Mudança em produção avisa e testa antes num salão de teste (`navalha_de_ouro`) | 🟢 |

### Scripts

| ID | Regra | Conf. |
|---|---|---|
| R-33 | `novo-cliente.sh <slug> <porta> <tema> [perfil]` confere tema e perfil, recusa pasta existente, copia o molde, cria `banco_dados/` e `fotos/`, preenche identidade, porta e `WEBHOOK_TOKEN` (64 caracteres aleatórios) | 🟢 |
| R-34 | `atualizar-cliente.sh <slug>` executa `up -d`, `run --rm app node seed.js` e `restart`, e imprime o endereço de teste na rede local | 🟢 |
| R-35 | `trocar-chave-waha.sh` **só simula** por padrão. Com `--aplicar`, troca a chave do WAHA, do painel e dos salões, com cópias dos arquivos, recria os containers (inclusive os pausados, sem ligar) e confere a sessão | 🟢 |
| R-36 | O script de troca nunca imprime a chave, para se algum container de fora do projeto usa a chave (a menos que `--ignorar-outros`) e pode ser executado de novo se parar no meio | 🟢 |
| R-37 | Depois de testar, o script manda apagar as cópias do `.env`, que contêm segredos | 🟢 |
| R-38 | `testar-agendas.js <e-mail>` cria uma agenda de teste e a compartilha; `--delete <id>` a apaga. Roda dentro do container do painel, com `NODE_PATH=/app/node_modules` | 🟢 |
| R-39 | ⚠️ `novo-cliente.sh` e `atualizar-cliente.sh` procuram `clientes/` ao lado de si, mas ficam em `scripts/`: **não funcionam de onde estão** (IF-06) | 🟢 |
| R-40 | ⚠️ `novo-cliente.sh` cria um salão incompleto: chave de exemplo do WAHA, modo `desativado`, endereços de exemplo, sem `AGENDA_ICS_SEGREDO`, sem conferir o formato do slug nem se a porta está livre (IF-07) | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Construir as imagens | Must | R-01 a R-07 | 🟢 |
| RF-02 | Subir um salão com `app` e `cron` isolados | Must | R-08 a R-13 | 🟢 |
| RF-03 | Ligar motor, distribuidor e WAHA na mesma rede | Must | R-14 a R-16 | 🟢 |
| RF-04 | Rodar o painel com acesso ao Docker | Must | R-17 | 🟢 |
| RF-05 | Publicar os endereços pelo túnel | Must | R-18 | 🟢 |
| RF-06 | Manter os dados fora dos containers | Must | R-19 | 🟢 |
| RF-07 | Aplicar mudanças com o comando certo | Must | R-23 a R-31 | 🟢 |
| RF-08 | Criar e atualizar salões por script | Should | R-33, R-34 | 🟢; hoje com defeito (R-39, R-40) |
| RF-09 | Trocar a chave do WAHA sem perder a sessão | Should | R-35 a R-37 | 🟢 |
| RF-10 | Não versionar segredos nem dados de clientes | Must | R-21, R-22 | 🟢 |
| RF-11 | Testar a criação de agendas | Could | R-38 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | segredos fora da imagem e do Git | `app/.dockerignore`, `painel/.dockerignore`, `.gitignore` | 🟢 |
| Segurança | credencial do Google e ficha montadas somente leitura | compose do salão | 🟢 |
| Segurança | o compose do WAHA falha sem a chave | `${WAHA_API_KEY:?…}` | 🟢 |
| Segurança | o distribuidor não publica porta | `dispatcher/docker-compose.yml` | 🟢 |
| Segurança | o painel monta o socket do Docker, roda como root e pode abrir um container privilegiado | `painel/docker-compose.yml`, `cloudflare.js` | 🟢 (IF-04) |
| Disponibilidade | reinício automático dos containers | `restart: unless-stopped` | 🟢 |
| Disponibilidade | **sem** `healthcheck` e sem alerta (IF-02) | compose | 🟢 |
| Recuperação | **sem** cópia de segurança automática (IF-01) | repositório | 🟢 |
| Reprodutibilidade | `waha:latest` e CDN sem versão fixa; `npm install` em vez de `npm ci`; imagens sempre `v1` | Dockerfiles, compose | 🟢 |
| Operação | scripts não imprimem segredos; simulam antes de aplicar | `trocar-chave-waha.sh`, `gerar-*.js` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: construir a imagem do motor
  Dado a pasta app/
  Quando se executa docker build -t motor-agendamento:v1 .
  Então a imagem não contém credentials.json, .env, bancos nem testes

Cenário: subir um salão
  Dado clientes/<slug> com .env e dados.json
  Quando se executa docker compose up -d
  Então existem os containers <slug>-app e <slug>-cron na rede agenda-net
  E só o app publica a PORTA_EXTERNA

Cenário: aplicar a ficha
  Quando se executa atualizar-cliente.sh <slug>
  Então o banco é carregado a partir do dados.json e os containers reiniciam

Cenário: mudar só o .env
  Quando o .env de um salão é alterado
  Então é preciso recriar com --force-recreate
  E um restart simples não aplica a mudança

Cenário: mudar o código do motor
  Quando o código muda
  Então a imagem é reconstruída
  E cada salão (inclusive pausado) e o distribuidor são recriados

Cenário: WAHA sem chave
  Dado que waha/.env não define WAHA_API_KEY
  Quando se tenta subir o WAHA
  Então o compose recusa

Cenário: trocar a chave do WAHA (simulação)
  Quando se executa trocar-chave-waha.sh sem opções
  Então lista os arquivos que seriam alterados e não muda nada

Cenário: trocar a chave do WAHA (aplicando)
  Quando se executa com --aplicar
  Então as cópias dos .env são feitas, os containers são recriados
  E o script confere que a sessão do WhatsApp volta a WORKING
  E nenhuma chave é impressa

Cenário: chave usada por outro projeto
  Dado um container de fora do projeto com a mesma chave
  Quando se executa com --aplicar
  Então o script para sem alterar nada, salvo com --ignorar-outros

Cenário: criar um salão pelo script
  Dado o script em scripts/
  Quando se executa novo-cliente.sh
  Então o script não acha clientes/_template (falha conhecida IF-06)

Cenário: fim de linha
  Dado um .sh salvo com CRLF
  Então o Git o converte para LF pelas regras de .gitattributes
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-07, RF-10 | Must | sem eles nada roda, ou segredos vazam |
| RF-08, RF-09 | Should | operação diária, com alternativa pelo painel |
| RF-11 | Could | teste de apoio |

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| IF-01 | sem cópia de segurança automática | Alta |
| IF-02 | nada vigia o sistema | Alta |
| IF-03 | uma credencial do Google para todos | Média |
| IF-04 | o painel tem poder total sobre o servidor e recebe pedidos da internet | Média |
| IF-05 | o painel altera um arquivo versionado (`cloudflared_config.yml`) | Média |
| IF-06 | os scripts não funcionam de onde estão | Média |
| IF-07 | `novo-cliente.sh` cria salão incompleto | Média |
| IF-08 | logs com dados pessoais e sem rotação | Média |
| IF-09 a IF-12 | etiqueta `v1` reaproveitada e `waha:latest`; `.dockerignore` sem `*.db` no painel; portas abertas na rede local e root; sem `TZ` | Baixa |
| — | o molde do compose ainda cita a Evolution nos comentários 🟢 | Baixa |

## Desejado, ainda não implementado

🟢 Nenhum desejo (`D-01` a `D-06`) altera esta unit diretamente. Dois deles pesam nela:

| ID | Efeito |
|---|---|
| D-04 | cobrança automática exigiria um serviço novo que recebe avisos de pagamento pela internet; hoje o único serviço que recebe da internet roda junto do painel que controla o Docker |
| D-05 | o dono alterar o salão: idem, com escrita pela internet |

## Lacunas

- 🟢 _[Resposta do dono, 2026-12-01]_ **Não há cópia de segurança e nenhuma restauração foi testada.** Confirma R-20 e IF-01. É a primeira tarefa a fazer (T-15).
- 🔴 Versão do Docker Compose do servidor.
- 🔴 Estado real do túnel e se o `cloudflared` é container ou serviço do sistema.
- 🔴 Se existem cópias dos scripts na raiz do servidor (a documentação usa `./novo-cliente.sh`).
- 🟡 _[Resposta do dono, 2026-12-01]_ Os números de reserva **não estão conectados**: a troca exige reconectar uma sessão do WAHA na hora (QR). O roteiro escrito (T-17) continua por fazer.
- 🔴 Como o servidor reage a uma queda de energia: só se sabe que os containers reiniciam sozinhos.

## Rastreabilidade de Código

| Arquivo | O quê | Cobertura |
|---------|-------|-----------|
| `app/Dockerfile`, `app/.dockerignore` | imagem do motor | 🟢 |
| `painel/Dockerfile`, `painel/.dockerignore` | imagem do painel | 🟢 |
| `clientes/_template/docker-compose.yml`, `.env`, `dados.json` | molde do salão | 🟢 |
| `dispatcher/docker-compose.yml` | distribuidor | 🟢 |
| `waha/docker-compose.yml` | WhatsApp | 🟢 |
| `painel/docker-compose.yml` | painel | 🟢 |
| `cloudflared_config.yml` | rotas do túnel | 🟢 |
| `scripts/novo-cliente.sh`, `atualizar-cliente.sh`, `trocar-chave-waha.sh`, `testar-agendas.js` | operação | 🟢; sem teste |
| `.gitignore`, `.gitattributes` | regras do Git | 🟢 |
| `docs/DOCUMENTACAO-SLOTME.md`, `CLAUDE.md` | procedimentos de operação | 🟢 |
