# Painel de clientes — Contratos

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> API interna da administração, só na rede local. A versão em formato OpenAPI sairá em `../openapi/painel.yaml`.
> Dados dos exemplos são fictícios. Os pedidos do site estão em `../cadastro-automatico/contracts.md`; o coletor e as métricas, em `../metricas-de-funil/`.

## Convenções 🟢

- Corpo e resposta em JSON. Erro: `{"erro": "<mensagem>"}`.
- Sem cookie válido: **401** `{"erro":"não autenticado"}`. De fora da rede local: **404** sem corpo.
- Limite do corpo: 1 MB (a rota de pedidos tem o dela).

## Sessão

| Método | Caminho | Entrada | Saída |
|---|---|---|---|
| POST | `/api/login` | `{"senha": "..."}` | 200 `{"ok":true}` com cookie; 401 `{"erro":"senha incorreta"}`; 429 acima de 5 erros em 15 min |
| POST | `/api/logout` | — | 200 `{"ok":true}` |
| GET | `/api/sessao` | — | 200 `{"logado": true}` ou `false` |
| GET | `/api/meta` | — | 200 `{ "temas": ["tema_1", …], "perfis": ["profissional", …], "envEditaveis": [...] }` |

Cookie `painel_auth`: valor `ok`, assinado, `httpOnly`, `sameSite=strict`, 8 horas.

## Salões

### `GET /api/clientes`

```json
[
  { "slug": "salao1", "nome": "Salão Exemplo", "porta": "8090", "tema": "tema_1", "erro": null, "ativo": true }
]
```

`ativo`: `true` (rodando), `false` (parado), `null` (nunca aplicado ou Docker indisponível).

### `GET /api/clientes/:slug`

```json
{
  "dados": { "negocio": { }, "mensagens": { }, "profissionais": [ ] },
  "env": { "PORTA_EXTERNA": "8090", "TEMA": "tema_1", "PERFIL_PROFISSIONAL": "profissional", "EXPEDIENTE_INICIO": "9", "…": "demais chaves editáveis" }
}
```

404 se o salão não existe.

### `PUT /api/clientes/:slug`

Entrada: `{ "dados": {…}, "env": {…} }`. `dados` é obrigatório.

200 `{ "ok": true, "almoco": { "criados": [], "alterados": [], "removidos": [], "avisos": [] } }`. `almoco` é `null` se o salão não existia antes ou se não houve `dados`. 400 com a mensagem de validação.

| Mensagens de validação 🟢 |
|---|
| `Informe o nome do negócio.` · `Cadastre pelo menos 1 profissional.` · `Profissional #<n>: informe o nome.` · `Profissional "<nome>": cadastre pelo menos 1 serviço.` · `Profissional "<nome>": horário de almoço inválido (use HH:MM).` · `…o almoço precisa terminar depois de começar.` · `Tema customizado: informe uma cor primária válida (#RRGGBB).` · `Tema inválido: <tema>.` · `Perfil inválido: <perfil>.` · `Porta <n> já está em uso por "<slug>".` · `Porta <n> é reservada por um serviço do Zima. Escolha outra.` |

### `POST /api/clientes`

```json
{ "slug": "salao2", "porta": 8092, "tema": "tema_2", "perfil": "barbeiro", "dados": { } }
```

200 `{ "ok": true, "slug", "porta", "tema", "perfil" }`. 400 em caso de erro; nada é criado.

Mensagens próprias: `Slug inválido. Use letras, números, ponto, hífen ou _ (sem espaços).` · `Porta inválida (use só números).` · `Tema inválido: <tema>.` · `Já existe um cliente '<slug>'. Escolha outro slug.` · `Molde não encontrado em <caminho>.`

### `DELETE /api/clientes/:slug`

200 `{"ok":true}`; 404 se não existe; 500 com a mensagem.

### `POST /api/clientes/:slug/pausar` e `/reativar`

200 `{"ok":true}`; 404; 500 com a mensagem do Docker.

### `POST /api/clientes/:slug/aplicar`

200 imediato `{ "ok": true, "log": "subindo em segundo plano" }`. 404 se não existe. O resultado real só aparece no log do painel.

### `GET /api/next-porta`

200 `{ "porta": 8104 }`.

### `POST /api/clientes/:slug/agendas`

Cria as agendas Google que faltam. Síncrona.

200 `{ "ok": <sem erros>, "criadas": [{profissional, calendar_id}], "jaExistiam": [...], "naoTentadas": [...], "erros": [{profissional, erro}] }`. 400 com a mensagem; 404 se não existe.

### `POST /api/clientes/:slug/cloudflare`

Entrada: `{ "porta": 8104 }`.

200 `{ "ok": true, "dns": <bool>, "config": <bool>, "reload": true, "avisos": [] }`.

⚠️ 🟢 `reload` é **sempre** `true`; o reinício acontece depois da resposta e seu resultado só vai para o log. Não há conferência de que o salão existe.

### `GET /api/clientes/:slug/agenda-links`

Ver `../agenda-por-assinatura/contracts.md`, §5.

## Telas

| Caminho | Quando abre |
|---|---|
| `/` | painel; no host `cadastro.*`, o assistente de cadastro |
| `/painel` | painel (a barra final redireciona para `/painel`) |
| `/cadastro.html` | assistente |
| `/metricas`, `/metricas/salao/:slug` | métricas |
| arquivos estáticos | `app.js`, estilos |

🟢 As telas abrem sem login; os **dados** exigem o cookie.

## Ficha: campos que a tela grava e os que ela perde 🟢

| Campo | A tela lê | A tela grava |
|---|---|---|
| `negocio.nome`, `subtitulo`, `cidade`, `telefone`, `telegram_chat_id`, `calendar_central`, `whatsapp_contato`, `whatsapp_aviso`, `permitir_dois_servicos`, `tema_custom` | sim | sim |
| `negocio.email_dono`, `rede_social`, `og_imagem` | não | **não: somem ao salvar** |
| `profissionais[].nome`, `calendar_id`, `foto_url`, `telegram_chat_id`, `subject_email`, `pausa`, `servicos` | sim | sim |
| `profissionais[].id` | não | **não**; o servidor usa a posição |
| `profissionais[].email` | não | **não: some** |
| `mensagens` dos 6 tipos de cliente | sim, uma variação por linha | sim, uma variação por linha |
| `mensagens.boas_vindas_*` | não | **não: some** |

## Comandos do Docker usados 🟢

Todos com o ambiente de lista fechada (`PATH`, `HOME`, `DOCKER_HOST`, `DOCKER_CONFIG`; no Windows também `Path`, `SystemRoot`, `USERPROFILE`).

| Ação | Comando |
|---|---|
| Aplicar | `docker compose up -d`; `docker compose run --rm app node seed.js`; `docker compose restart` |
| Pausar | `docker compose stop` |
| Reativar | `docker compose start` |
| Excluir | `docker compose down --remove-orphans` |
| Situação | `docker inspect -f {{.State.Running}} <slug>-app` |
| Túnel | `docker restart cloudflared`; ou `docker run --rm --pid=host --privileged node:22-slim nsenter -t 1 -m -u -i -n -- sh -c "cp <repo>/cloudflared_config.yml /etc/cloudflared/config.yml && systemctl restart cloudflared"` |

## Cloudflare 🟢

`POST /client/v4/zones/{zona}/dns_records` com `{ "type":"CNAME", "name":"<slug>.agendamentos.app.br", "content":"<túnel>.cfargotunnel.com", "proxied":true, "ttl":1 }`, `Authorization: Bearer <token>`.

Entrada acrescentada ao arquivo do túnel:

```yaml
  - hostname: <slug>.agendamentos.app.br
    service: http://192.168.1.100:<porta>
```

## Contratos internos afetados

`CT-03` campos da ficha, `CT-04` chaves do `.env`, `CT-05` ID do profissional, `CT-09` nome do container, `CT-13` tipos de mensagem, `CT-15` porta e endereço (`../traceability/spec-impact-matrix.md`).
