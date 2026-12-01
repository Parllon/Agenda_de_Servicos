# Painel de clientes — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Formatos das chamadas: `contracts.md`.

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `restringirAcessoPublico` | `({hostsAdmin})` | middleware | 🟢 |
| `listar` | `()` | `[{slug, nome, porta, tema, erro}]` | 🟢 ordenado por slug |
| `ler` | `(slug)` | `{dados, env}` | 🟢 `env` só com as chaves editáveis, vazias como `''` |
| `validar` | `({dados, env}, slug)` | nada ou lança `Error` | 🟢 |
| `normalizarDados` | `(dados)` | `dados` | 🟢 **muta**; renumera IDs |
| `gravar` | `(slug, {dados, env})` | nada | 🟢 |
| `proximaPorta` | `()` | número | 🟢 |
| `parseEnv`, `updateEnv` | texto | objeto, texto | 🟢 `updateEnv` preserva comentários |
| `criar` | `({slug, porta, tema, perfil, dados})` | `{slug, porta, tema, perfil}` | 🟢 |
| `aplicar` | `(slug)` | log em texto | 🟢 |
| `pausar`, `reativar` | `(slug)` | nada | 🟢 |
| `estaAtivo` | `(slug)` | `true`, `false` ou `null` | 🟢 `null` também quando o `inspect` falha |
| `deletar` | `(slug)` | nada | 🟢 |
| `registrarDNS` | `(slug)` | nada | 🟢 |
| `atualizarConfig` | `(slug, porta)` | nada | 🟢 |
| `reloadCloudflared` | `()` | `{ok}` | 🟢 |
| `urlPorPorta` | `(porta, conteudo?)` | endereço ou `''` | 🟢 |
| `completarTokens` | `({simular})` | `{alterados, semToken}` | 🟢 |

## Fluxo Principal

### 1. Filtro de acesso e login 🟢

```mermaid
flowchart TD
    R["requisição"] --> H["Helmet, sem HSTS nem upgrade-insecure-requests"]
    H --> A{"da rede local?"}
    A -->|"sim"| N["segue"]
    A -->|"não"| P{"é uma das três rotas públicas?"}
    P -->|"sim"| N
    P -->|"não"| X["404"]
    N --> L{"rota de administração?"}
    L -->|"sim"| C{"cookie assinado vale ok?"}
    C -->|"não"| X401["401 não autenticado"]
    C -->|"sim"| ROTA["executa"]
```

O cookie é assinado com `PAINEL_COOKIE_SECRET`; sem ele, com a senha mais um sufixo fixo (PC-11).

### 2. Salvar a ficha (`PUT /api/clientes/:slug`) 🟢

1. Lê a ficha atual (`antes`), se existir.
2. `gravar(slug, corpo)`: valida, normaliza, grava o `dados.json` e, com `env`, as chaves não vazias do `.env`. Erro vira 400.
3. Se há `dados` no corpo, sincroniza o almoço (`sincronizarCliente`); se criou ou houve aviso, grava de novo os `evento_id`. Erro do Google vira aviso.
4. Responde `{ok: true, almoco}`.

### 3. Criar (`POST /api/clientes`) 🟢

1. `criar` valida tudo **antes** de tocar no disco: slug, porta numérica, tema (ou `custom` com cor), perfil, pasta inexistente, porta livre, molde presente e ficha válida.
2. Lê o molde (`.env`, compose e, se não houver ficha, `dados.json`) **na memória** (copiar pastas dava erro em compartilhamento de rede).
3. Monta o `.env` com identidade, `WHATSAPP_INSTANCE = slug`, dados do WAHA, `AGENDA_ICS_SEGREDO` e `WEBHOOK_TOKEN`.
4. Cria `banco_dados/` e `fotos/` e grava os três arquivos.

A tela faz depois um `PUT` com os demais campos do `.env`; se ele falhar, o salão fica pela metade (PC-12).

### 4. Aplicar (`POST /api/clientes/:slug/aplicar`) 🟢

1. Responde `{ok: true, log: 'subindo em segundo plano'}` **na hora**.
2. Em segundo plano: `compose up -d`, `compose run --rm app node seed.js`, `compose restart`. Erros vão para o log do painel.

Cada comando roda na pasta do salão, com o ambiente de `ambienteDocker()`.

### 5. Pausar, reativar, excluir 🟢

| Ação | Comando | Falha |
|---|---|---|
| Pausar | `docker compose stop` | 500 com o erro |
| Reativar | `docker compose start` | 500 |
| Excluir | `docker compose down --remove-orphans` (ignora erro), log das agendas, `rm -rf` da pasta | 500 só se algo lançar |
| Situação | `docker inspect -f {{.State.Running}} <slug>-app` | `null` |

### 6. Publicar (`POST /api/clientes/:slug/cloudflare`) 🟢

1. `registrarDNS(slug)`; erro vira aviso.
2. `atualizarConfig(slug, porta)`: valida slug e porta (1024 a 65535), acrescenta a entrada acima do catch-all e, se `/etc/cloudflared/config.yml` for acessível, faz o mesmo nele. Erro vira aviso.
3. **Responde** `{ok, dns, config, reload: true, avisos}`; o `reload` é fixo.
4. Depois, `reloadCloudflared()`.

### 7. Listar 🟢

`GET /api/clientes` lê todos os salões e consulta o Docker de cada um em paralelo, acrescentando `ativo`.

### 8. A tela 🟢

| Tela | Mostra |
|---|---|
| Login | senha |
| Lista | cartões com nome, estado, slug, porta, tema e botões Editar, Aplicar, Pausar ou Reativar, Excluir |
| Formulário | negócio, visual, expediente, WhatsApp, avisos, mensagens, profissionais e serviços, almoço, links da agenda |

- 🟢 O almoço guarda o `evento_id` fora da tela para o servidor atualizar o mesmo evento.
- 🟢 Aparece um aviso quando há almoço numa agenda que **não** termina em `@group.calendar.google.com`, ou seja, numa agenda pessoal.
- 🟢 "Duplicar" um profissional copia os campos, apaga `calendar_id`, Telegram, foto e `evento_id`, e põe " (cópia)" no nome.
- 🟢 Tema `custom` mostra os campos de cor, com `#5C2330` e `#C6A04A` de partida; a tela sempre os envia, mesmo com preset.
- 🟢 O texto vindo do servidor é escapado com uma função `esc` própria da tela.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Ficha ilegível | cartão mostra `dados.json inválido` | 🟢 |
| Pasta sem `.env` | listada com `erro ao ler .env`, mas `existe` a trata como inexistente | 🟢 |
| `PUT` sem `dados` | 400 `dados.json ausente ou inválido.` | 🟢 |
| Porta reservada ou em uso | 400 com o dono da porta | 🟢 |
| Docker indisponível | `estaAtivo` devolve `null`; aplicar e pausar falham com o erro | 🟢 |
| Cloudflare sem credenciais | aviso `CLOUDFLARE_API_TOKEN, …` | 🟢 |
| `docker restart cloudflared` falha | tenta o container privilegiado | 🟢 |
| Excluir, pausar, reativar, aplicar, agendas e links com slug de salão inexistente | 404 `cliente '<slug>' não existe` | 🟢 |
| `PUT` com slug de salão inexistente | 400 `cliente '<slug>' não existe` | 🟢 |
| Rota de publicar com slug de salão inexistente | **não confere**; tenta criar o DNS | 🟢 (R-39) |

## Configuração do painel 🟢

| Variável | Padrão | Efeito |
|---|---|---|
| `PAINEL_SENHA` | vazio | sem ela, ninguém entra |
| `PAINEL_COOKIE_SECRET` | senha + sufixo fixo | assinatura |
| `PAINEL_HOSTS_ADMIN` | vazio | nomes extras tratados como rede local; **nunca** um domínio do túnel |
| `PROJETO_RAIZ` | `/DATA/Agendamento` | caminho do projeto no servidor |
| `DOCKER_CONFIG` | `/DATA/.docker` | configuração do Docker |
| `WAHA_API_KEY`, `WAHA_URL`, `WAHA_SESSION` | vazio, `http://waha:3000`, `agendamento` | copiadas aos salões novos |
| `CLOUDFLARE_API_TOKEN`, `_ZONE_ID`, `_TUNNEL_ID` | vazio | DNS |
| `PORT` | 3000 | porta interna; a externa é 8099 |

🟢 Valores fixos no código: o domínio `agendamentos.app.br` (em três arquivos), o IP `192.168.1.100`, a lista de portas reservadas e o limite de login.

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Docker (socket do servidor) | aplicar, pausar, excluir, situação, reiniciar o túnel | 🟢 |
| Sistema de arquivos do projeto | `clientes/`, `cloudflared_config.yml` | 🟢 |
| Cloudflare API | DNS | 🟢 |
| `cadastro-automatico`, `almoco-por-profissional`, `agenda-por-assinatura` | usam `criar`, `clientes`, `aplicar`, `cloudflare`; chamam `sincronizarCliente` | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| Painel só na rede local, com três rotas públicas | 0009 | 🟢 |
| Um painel que vê todos os salões e age por arquivos e Docker | 0001 | 🟢 |
| Montar o projeto no mesmo caminho do servidor | — (`painel/docker-compose.yml`) | 🟢 |
| Pausar em vez de apagar | — | 🟢 |
| Ler o molde na memória | — (comentário de `criar.js`) | 🟢 |
| Situação do salão vem do Docker, não de arquivo | — | 🟢 |
| Ambiente do Docker com lista fechada | 0014 | 🟢 |

## Estado Interno

| Onde | O quê | Conf. |
|---|---|---|
| Arquivos | `clientes/<slug>/.env`, `dados.json`; `cloudflared_config.yml` | 🟢 |
| Memória do painel | limite de login | 🟢 |
| Navegador | `modoCriar`, `slugAtual`, `META` | 🟢 |

🟢 Nada do estado do painel vai para um banco; a verdade está nos arquivos e no Docker.

## Observabilidade

- 🟢 Logs do painel: `[aplicar:<slug>]`, `[criar]`, `[deletar:<slug>]` (com as agendas que sobram), `[cloudflare reload]`, `[painel]`.
- 🟢 A tela mostra o log do aplicar, mas ele quase sempre diz só "subindo em segundo plano".
- 🟢 Não há histórico de quem alterou o quê.

## Riscos e Lacunas

- 🟡 O painel roda como root, monta o socket do Docker e pode abrir um container privilegiado (IF-04). Qualquer falha numa rota alcança o servidor inteiro.
- 🟡 Só a rota de métricas valida o slug; nas demais, o texto da URL entra na montagem do caminho (PC-09).
- 🟡 `cloudflared_config.yml` é um arquivo versionado que o painel altera (IF-05); o `git pull` pode dar conflito.
- 🔴 Como o servidor real mantém `/etc/cloudflared/config.yml` em relação ao do repositório.
