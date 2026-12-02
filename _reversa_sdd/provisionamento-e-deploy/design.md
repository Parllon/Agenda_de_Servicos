# Provisionamento e deploy — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete os arquivos da `origin/main`. O servidor não foi acessado. Esta unit não expõe rotas.

## Topologia

```mermaid
flowchart TB
    subgraph rede["rede Docker externa agenda-net"]
        subgraph s1["por salão"]
            app["slug-app, porta PORTA_EXTERNA"]
            cron["slug-cron"]
        end
        disp["webhook-dispatcher, sem porta publicada"]
        waha["waha, 21465 só na rede local"]
    end
    painel["painel-slotme, 8099, fora da agenda-net"]
    cf["cloudflared: container ou serviço 🔴"]
    img1[("imagem motor-agendamento:v1")]
    img2[("imagem painel-slotme:v1")]

    img1 --> app
    img1 --> cron
    img1 --> disp
    img2 --> painel
    cf -->|"HTTP pelas portas do servidor"| app
    cf -->|"cadastro.* para a 8099"| painel
    waha --> disp
    disp --> app
    app --> waha
    cron --> waha
    painel -.->|"socket do Docker"| s1
```

## Arquivos de containers

### Salão (`clientes/<slug>/docker-compose.yml`) 🟢

| Serviço | Imagem | Nome | Porta | Volumes | Outros |
|---|---|---|---|---|---|
| `app` | `motor-agendamento:v1` | `${CLIENTE}-app` | `${PORTA_EXTERNA}:3000` | `./banco_dados:/data`; `./dados.json:/cliente/dados.json:ro`; `./fotos:/app/public/fotos:ro`; `../../app/credentials.json:/app/credentials.json:ro` | `env_file: .env`; rede `agenda-net` |
| `cron` | idem | `${CLIENTE}-cron` | — | banco, ficha e credencial (sem fotos) | comando `node cron-lembretes.js`; `depends_on: app` |

🟢 Os quatro salões do repositório têm o mesmo compose do molde (mesmo conteúdo no Git). Quem os distingue é o `.env`.

### Distribuidor 🟢

Imagem do motor, comando `node webhook-dispatcher.js`, `DISPATCH_PORT=3000`, `CLIENTES_DIR=/clientes`, volume `../clientes:/clientes:ro`, rede `agenda-net`, sem porta publicada.

### WAHA 🟢

`devlikeapro/waha:latest`; `WHATSAPP_API_KEY=${WAHA_API_KEY:?…}` (de `waha/.env`); `WAHA_DEFAULT_ENGINE=WEBJS`; `./sessions:/app/.sessions`; porta `21465:3000`; rede `agenda-net`.

### Painel 🟢

`painel-slotme:v1`; `env_file: .env`; porta `8099:3000`; volumes `${PROJETO_RAIZ}:${PROJETO_RAIZ}`, `/var/run/docker.sock` e `/DATA/.docker`; **sem** `agenda-net`.

🟢 Motivo do caminho igual: o `docker compose` dos salões usa caminhos relativos (`./banco_dados`, `../../app/...`), e quem os resolve é o Docker **do servidor**. Um caminho diferente dentro do painel quebraria os volumes.

## Túnel 🟢

`cloudflared_config.yml`: túnel `agendamento`, arquivo de credenciais em `/DATA/cloudflared/.cloudflared/`, regras `hostname` para `http://192.168.1.100:<porta>` e uma última regra `http_status:404`.

| Tipo de rota | Exemplos |
|---|---|
| Painel (só as 3 rotas públicas, pelo filtro do painel) | `cadastro.agendamentos.app.br` para a 8099; `^/crm` para a 8100 |
| Salões | `agendamento.*`, `navalha.*`, `studiobeauty.*`, `studiobeleza.*` |
| Site do SlotMe | `slotme.agendamentos.app.br` para a 8101 |
| Outros projetos no mesmo servidor | `auralab.deadzone.com.br` (8102), `parllondev.com.br` e `www` (8103) |

🟢 Também há rotas com o domínio antigo `deadzone.com.br`.
🟢 O arquivo do repositório **não** tem todos os salões do servidor e é alterado pelo painel (IF-05).

## Publicação

### Mudança de código do motor 🟢

```text
cd app                      →  docker build -t motor-agendamento:v1 .
cd clientes/<slug>          →  docker compose up -d      (um por vez; o distribuidor também)
```

Todos os comandos com `sudo env DOCKER_CONFIG=/DATA/.docker docker …`. O `CLAUDE.md` pede que, sempre que uma mudança exigir reconstruir, o bloco de comandos pronto seja entregue ao final da resposta.

### Roteiro do webhook protegido (§8.4 da documentação) 🟢

1. Código, cópia da imagem atual e painel (o `.dockerignore` novo exclui os backups do `.env`).
2. Senhas: simular, aplicar e conferir. **Não** recriar salões ainda.
3. Imagem do motor.
4. Distribuidor **primeiro**.
5. Todos os salões, um por vez, a Bya por último; pausados também, sem ligar.
6. Conferir o webhook no WAHA.
7. Testar com o próprio número e conferir o 403 sem senha.

## Scripts

### `novo-cliente.sh` 🟢

1. Define `RAIZ` como a pasta do próprio script e `TEMPLATE` como `RAIZ/clientes/_template` ⚠️ (IF-06).
2. Confere argumentos, tema e perfil (listas fixas), pasta inexistente e molde presente.
3. Copia o molde, cria `banco_dados/` e `fotos/`.
4. Com `sed`, preenche `CLIENTE`, `PORTA_EXTERNA`, `TEMA`, `PERFIL_PROFISSIONAL`, `WHATSAPP_INSTANCE` e `WEBHOOK_TOKEN`.
5. Imprime o que fazer antes de subir.

🟡 O `sed` usa o slug sem escapar: um slug com `/` ou `&` quebraria o comando.

### `atualizar-cliente.sh` 🟢

`cd` na pasta do salão, `docker compose up -d`, `run --rm app node seed.js`, `restart`, e imprime `http://192.168.1.100:<porta>`.

### `trocar-chave-waha.sh` 🟢

```mermaid
flowchart TD
    A["conferências: compose lê a chave do .env; painel/.env existe; lê a chave atual do container waha"] --> B["lista os .env a atualizar e procura containers de fora com a mesma chave"]
    B --> C{"--aplicar?"}
    C -->|"não"| SIM["SIMULAÇÃO: nada muda"]
    C -->|"sim"| D{"há containers de fora?"}
    D -->|"sim, sem --ignorar-outros"| STOP["para sem alterar nada"]
    D -->|"não, ou com --ignorar-outros"| E["chave nova (32 bytes aleatórios), reaproveitando a de uma tentativa anterior"]
    E --> F["grava waha/.env; copia cada .env com carimbo e troca a chave"]
    F --> G["recria WAHA, painel e cada salão; pausado: recria sem ligar"]
    G --> H["confere a sessão por até 24 tentativas; reinicia a sessão se STOPPED"]
    H --> I["avisa o webhook, o estado e manda apagar as cópias"]
```

### `testar-agendas.js` 🟢

Usa `getCalendarClient` do painel: cria "SlotMe — Teste" e compartilha com o e-mail com permissão de edição, ou, com `--delete <id>`, apaga a agenda.

## Variáveis por serviço

| Serviço | Origem | Principais |
|---|---|---|
| Salão | `clientes/<slug>/.env` | `CLIENTE`, `PORTA_EXTERNA`, `TEMA`, `PERFIL_PROFISSIONAL`, expediente, `WHATSAPP_*`, `WAHA_*`, `WEBHOOK_TOKEN`, `AGENDA_ICS_SEGREDO`, `CADASTRO_PROTOCOLO`, `LANDING_URL`, `CORS_ORIGIN`, `TELEGRAM_BOT_TOKEN`, `GOOGLE_CREDENTIALS_PATH`, `CAMINHO_DADOS_JSON`, `DB_PATH` |
| WAHA | `waha/.env` | `WAHA_API_KEY` |
| Painel | `painel/.env` | `PAINEL_SENHA`, `PAINEL_COOKIE_SECRET`, `PROJETO_RAIZ`, `WAHA_*`, `CLOUDFLARE_*`, `AGENDAS_ADMIN_EMAIL`, `METRICS_TOKEN`, `PEDIDOS_*` |
| Distribuidor | no compose | `DISPATCH_PORT`, `CLIENTES_DIR` |

🟢 O molde do `.env` não traz `AGENDA_ICS_SEGREDO`, `CADASTRO_PROTOCOLO`, `BLOQUEAR_DIA_ATUAL` nem `CALENDAR_CENTRAL`.
🟢 O `painel/docker-compose.yml` manda copiar `exemplo.env`, que **não** está versionado.

## Regras do Git

| Regra | Efeito | Conf. |
|---|---|---|
| `.env`, `.env.*` | ignorados, **menos** `clientes/_template/.env` | 🟢 |
| `credentials.json` | ignorado | 🟢 |
| `*.db*`, `banco_dados/` | ignorados | 🟢 |
| `clientes/*/dados.json` | ignorado, **menos** o molde | 🟢 |
| fotos, sessões do WAHA, imagens de contexto | ignoradas | 🟢 |
| `.gitattributes` | LF em `*.sh`, `Dockerfile`, `*.yml`, `*.yaml` | 🟢 |

🟢 Por isso o repositório não reconstrói o servidor e não tem os dados dos salões reais.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Container do painel sem `PROJETO_RAIZ` correto | os volumes dos salões apontam para caminhos que não existem | 🟢 |
| Recriar um salão com a imagem antiga depois de o `.env` ganhar senha | o salão recusa todas as respostas do WhatsApp | 🟢 |
| Cloudflared não reiniciou | o endereço novo não responde, e o pedido pode constar `pronto` | 🟢 |
| `git pull` com o arquivo do túnel alterado pelo painel | conflito possível | 🟡 |
| Queda de energia | os containers voltam sozinhos; a sessão do WhatsApp pode precisar de QR | 🟡 |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Docker Engine e Compose no ZimaOS | tudo | 🟢 |
| Cloudflare (túnel e DNS) | acesso público | 🟢 |
| Google Cloud (conta de serviço) | agendas | 🟢 |
| GitHub | origem do código; o servidor faz `git pull` | 🟢 |
| `devlikeapro/waha`, Tailwind CDN | sem versão fixa | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| Uma imagem, configuração por salão | 0001 | 🟢 |
| Dados e segredos fora do Git | 0004 | 🟢 |
| WAHA central e distribuidor | 0005 | 🟢 |
| Painel na rede local, com o Docker do servidor | 0009 | 🟢 |
| Publicação manual, sem pipeline | — | 🟢 |
| Simular antes de aplicar nos scripts de manutenção | — | 🟢 |

## Estado Interno

🟢 O estado está em arquivos e volumes do servidor (ver R-19). Nenhum serviço guarda estado só em memória que precise sobreviver a um reinício, salvo a fila de envio e a fila de cadastro, que se perdem (`../architecture.md`).

## Observabilidade

- 🟢 Apenas os logs dos containers, no padrão do Docker, sem rotação definida (IF-08).
- 🟢 Não há `healthcheck`, métricas de infraestrutura nem alerta (IF-02).
- 🟢 O distribuidor responde 200 a qualquer `GET`, o que serviria de verificação, mas ninguém a consulta.

## Riscos e Lacunas

- 🟡 Perder o disco do servidor perde tudo, inclusive a sessão do WhatsApp (IF-01).
- 🟡 O Docker Compose do painel (5.8.0) e o do servidor (2.32.4) são versões diferentes; a simulação já recriou containers de salões e a causa não foi investigada (registro da sessão de 2026-11-29, fora do repositório).
- 🔴 Quanto o servidor aguenta (memória, disco, número de salões).
