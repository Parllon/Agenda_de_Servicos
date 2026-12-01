# Cadastro automático — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Formatos das chamadas: `contracts.md`.

## Interface

### Rotas

| Método | Caminho | Acesso | Resposta |
|---|---|---|---|
| POST | `/api/pedidos` | internet e rede local | 202, 200, 400, 409, 429, 500 |
| GET | `/api/pedidos/:protocolo/status` | internet e rede local | 200, 404, 429 |
| GET | `/api/pedidos` | rede local, com login | resumo dos pedidos |
| POST | `/api/pedidos/:protocolo/reprocessar` | rede local, com login | 200, 404, 409 |

### Funções

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `validarPedido` | `(pedido)` | `true` ou lança `ErroPedido` (status 400) | 🟢 |
| `escolherSlug` | `(pedido)` | texto | 🟢 lança erro se não achar livre até o sufixo 99 |
| `paraConfig` | `(pedido, {slug})` | `{slug, url, tema, perfil, dados, env, avisos}` | 🟢 |
| `guardarFotos` | `(pedido)` | lista de avisos | 🟢 **muta** o pedido, trocando cada foto por `"recebida"` ou `null` |
| `enfileirar` | `(protocolo)` | promessa | 🟢 |
| `novo`, `ler`, `gravar`, `listar` | em `pedidos-store.js` | registro | 🟢 |
| `criarAgendasDoCliente` | `(dados)` | `{criadas, jaExistiam, naoTentadas, erros}` | 🟢 **muta** `dados` |

## Fluxo Principal

### 1. Receber o pedido 🟢

Ordem em `POST /api/pedidos`:

1. Limite de 3 por hora por IP e `Origin` permitida (`PEDIDOS_ORIGENS`; padrão: site e `localhost:5173`).
2. Leitura do corpo, até 4 MB.
3. `validarPedido`; erro devolve 400 com a mensagem.
4. Se o protocolo já existe, 200 com o que há, **incluindo a chave**.
5. Se há pedido não `erro` com o mesmo e-mail ou WhatsApp, 409 `{codigo:'duplicado'}`.
6. `escolherSlug`, endereço `https://<slug>.agendamentos.app.br`.
7. `guardarFotos`: tira as fotos do pedido e as grava em disco.
8. Conta os pedidos `recebido`, `provisionando` ou `pronto` criados nas últimas 24 horas. Menos que o teto: `recebido`; senão `aguardando`.
9. Grava o registro, com `chave_status` de 16 bytes aleatórios em hexadecimal.
10. Responde 202.
11. Se `recebido`, enfileira; senão registra o aviso de teto.

### 2. Criar o salão (`executar`) 🟢

```mermaid
flowchart TD
    A["lê o registro; status = provisionando"] --> B{"próxima fase"}
    B -->|"já ok"| B
    B --> C["executa a fase"]
    C -->|"deu certo"| D["marca ok"]
    C -->|"falhou"| E["marca falhou, anota o erro"]
    E --> F{"fase crítica?"}
    F -->|"sim"| G["interrompe"]
    F -->|"não"| B
    D --> B
    B -->|"acabaram"| H{"as 3 críticas ok?"}
    G --> H
    H -->|"sim"| P["pronto"]
    H -->|"não"| R["erro"]
    P --> T["reinicia o cloudflared, sem esperar"]
```

Cada fase grava o registro ao terminar (`finally`).

| Fase | Faz | Crítica |
|---|---|---|
| `config` | se o slug foi tomado nesse meio-tempo, escolhe outro; `paraConfig`; `proximaPorta`; `criar` (pasta, molde, `.env` com segredos); grava o `.env` com os valores do pedido e `CADASTRO_PROTOCOLO`; guarda a porta e os avisos | sim |
| `google` | `criarAgendasDoCliente` e grava os `calendar_id` na ficha; erro lança com a lista | não |
| `almoco` | `sincronizarCliente` (ver `almoco-por-profissional`); qualquer aviso conta como falha | não |
| `fotos` | copia `prof-<id>.jpg` para a pasta do salão, preenche `foto_url` e apaga o arquivo de espera | não |
| `docker` | `aplicar(slug)`: `up -d`, `seed`, `restart`; guarda os últimos 4000 caracteres do log | sim |
| `dns` | cria o CNAME (tolera "já existe") e, se o endereço ainda não consta em `cloudflared_config.yml`, acrescenta a rota | sim |

🟢 O `.env` é escrito direto por `updateEnv`, e não pelo gravador do painel, porque este ignora valor vazio e `FOLGAS=""` (aberto todos os dias) precisa ser gravado.

🟢 O pedido guarda no máximo 2000 caracteres de erro.

### 3. Conversão (`paraConfig`) 🟢

| Origem no pedido | Destino |
|---|---|
| `negocio.nome`, `cidade`, `especialidade_rotulo`, `instagram` | `negocio.nome`, `cidade`, `subtitulo`, `rede_social` |
| `contato.whatsapp` | `telefone`, `whatsapp_contato` |
| `contato.email_google` | `email_dono`, em minúsculas |
| `avisos_whatsapp` | `whatsapp_aviso` (vazio se desativado) |
| `visual` | `TEMA`, `PERFIL_PROFISSIONAL`, `tema_custom` |
| `profissionais[]` | `profissionais[]` com `id = posição + 1`, `calendar_id` vazio, serviços copiados da lista geral por nome |
| `horarios` | `EXPEDIENTE_INICIO`, `EXPEDIENTE_FIM`, `FOLGAS`, almoço de cada um |
| — | `SLOT_STEP_MIN=30`, `JANELA_DIAS=30`, `WHATSAPP_MODE=central`, `WHATSAPP_INSTANCE(_CENTRAL)=agendamento`, `WHATSAPP_PREFIXO_NOME=true`, rótulo, `CORS_ORIGIN` e `LANDING_URL` com o endereço |

🟢 `bairro` e `observacoes` **não vão** para a ficha.

### 4. Agendas (`criarAgendasDoCliente`) 🟢

Para cada profissional, na ordem:

1. Se já tem `calendar_id`, vai para `jaExistiam`.
2. Cria a agenda e compartilha com o dono, com o profissional (se houver e-mail) e com a administração.
3. Preenche `calendar_id`. Se algo lançar, registra o erro, marca `interrompido` e os demais vão para `naoTentadas`.

🟡 Se a criação der certo e o compartilhamento falhar, a agenda criada **não é guardada** e a nova tentativa cria outra (CA-11).

### 5. Situação do pedido 🟢

`GET …/status` lê o registro e devolve `{status, url}`. Se o pedido está `pronto` **e** `chave` confere, calcula os links (`linksDoCliente`) e acrescenta `agenda`. Erro nesse cálculo só vai para o log.

### 6. Liberar e reprocessar 🟢

`reprocessar`: 404 se não existe, 409 se `provisionando`, 409 se `pronto`; senão põe `recebido`, grava e enfileira. A tela de métricas é a única interface que chama essa rota.

### 7. Assistente de cadastro 🟢

Na rede local (`/cadastro.html`), o navegador faz: `POST /api/clientes` (criar), `PUT /api/clientes/:slug` (ficha e `.env`), `POST …/agendas` (se ligado), `POST …/aplicar`, `POST …/cloudflare`; espera 15 s e mostra o resultado. Um erro na criação interrompe; os demais passos seguem mesmo com falha. A tela pede senha do painel e a porta vem de `GET /api/next-porta`.

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Registro de pedido inexistente em `executar` | retorna sem fazer nada | 🟢 |
| Falha ao gravar o registro | o pedido pode ficar `provisionando`, que a rota recusa; só um reinício o retoma | 🟡 |
| Slug tomado entre o pedido e a fase `config` | escolhe outro slug e muda o endereço | 🟢 |
| Falha no meio da fase `config` | a nova execução cria **outro** salão, com outro slug (CA-11) | 🟡 |
| `AGENDAS_ADMIN_EMAIL` vazio | não compartilha com a administração, em silêncio | 🟢 |
| Pasta de fotos com arquivo cujo profissional não existe | ignorado, não apagado | 🟢 |
| Cloudflare não configurado | a fase `dns` falha, e o pedido vira `erro` | 🟢 |
| Erro inesperado na fila | registrado no log; a fila continua | 🟢 |

## Configuração 🟢

| Variável (`.env` do painel) | Padrão | Efeito |
|---|---|---|
| `PEDIDOS_MAX_DIA` | 5 | teto de criações em 24 h |
| `PEDIDOS_ORIGENS` | site e `localhost:5173` | CORS |
| `WAHA_API_KEY`, `WAHA_URL`, `WAHA_SESSION` | vazio, `http://waha:3000`, `agendamento` | copiados ao salão novo; sem a chave, o salão nasce sem WhatsApp |
| `AGENDAS_ADMIN_EMAIL` | vazio | acesso de edição às agendas criadas |
| `GOOGLE_CREDENTIALS_PATH` | `<projeto>/app/credentials.json` | conta de serviço |
| `CLOUDFLARE_API_TOKEN`, `_ZONE_ID`, `_TUNNEL_ID` | vazio | DNS |
| `PROJETO_RAIZ` | `/DATA/Agendamento` | onde estão os salões |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Google Calendar | criar e compartilhar agendas | 🟢 |
| Docker | `aplicar` | 🟢 |
| Cloudflare | DNS e rota | 🟢 |
| Site SlotMe | origem do pedido e do protocolo | 🟢 |
| `painel-de-clientes` | `criar`, `clientes.js`, `env.js`, `cloudflare.js`, `aplicar.js` | 🟢 |
| `almoco-por-profissional` | fase `almoco` | 🟢 |
| `agenda-por-assinatura` | link no status; segredo e protocolo | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| Cadastro automático com fila em série, fases e teto | 0011 | 🟢 |
| O sistema cria as agendas e convida o dono | 0010 | 🟢 |
| E-mail só Gmail ou iCloud | 0012 | 🟢 |
| Texto do público não é confiável | 0014 | 🟢 |
| Um arquivo JSON por pedido, sem banco | — | 🟢 |
| Gravar o arquivo em temporário e renomear | — | 🟢 |
| Conversão refeita no servidor | — | 🟢 |

## Estado Interno

| Onde | O quê | Conf. |
|---|---|---|
| `painel/pedidos/<protocolo>.json` | o registro, ver `../data-dictionary.md` | 🟢 |
| `painel/pedidos/fotos/` | fotos à espera | 🟢 |
| Memória | a fila de execução | 🟢 |

🟢 Os pedidos e as fotos ficam **fora do Git** e fora da imagem Docker do painel (`.dockerignore`).

## Observabilidade

- 🟢 `[pedidos]`, `[provisionar:<protocolo>]` com a fase e a situação final, `[painel] retomando pedido`.
- 🟢 O registro guarda as fases, os avisos e o erro; a tela de métricas mostra os pedidos recentes, mas **não** os avisos (ME-01) e não há alerta ativo de erro (ME-02).

## Riscos e Lacunas

- 🔴 Versão do Docker Compose do servidor (CA-01, já corrigida no código).
- 🟡 O teto diário não conta pedidos com erro, e os `aguardando` não têm limite.
- 🟡 A espera de 15 segundos do assistente não considera o tempo real dos containers.
