# Permissões — SlotMe

> Gerado pelo Reversa Detetive.
> Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Análise do repositório. Acesso ao servidor (SSH, firewall, Cloudflare) não foi conferido.

## Resumo

🟢 **Não há RBAC.** Não existem usuários, papéis nem sessão por pessoa. O único login é o do painel, com **uma senha compartilhada**. Nos demais casos, o acesso depende de ter um segredo (link ou token), de estar na rede local ou de ter um número de telefone.

## 1. Atores e credenciais

| Ator | Como o sistema o reconhece | Conf. |
|---|---|---|
| Visitante ou cliente final (web) | não reconhece; acesso anônimo | 🟢 |
| Cliente final (WhatsApp) | número do remetente | 🟢 |
| Dono do salão | não tem login. Conta com: convite da agenda no e-mail, link `.ics`, chave de status, protocolo no texto, ou o número do salão mais as palavras "ativar" ou "agenda" | 🟢 |
| Profissional | convite da agenda (se informou e-mail) e link `.ics` próprio | 🟢 |
| Administração do SlotMe | rede local + `PAINEL_SENHA`; e-mail `AGENDAS_ADMIN_EMAIL` com edição nas agendas criadas pelo sistema; acesso ao servidor, fora do repositório | 🟢 |
| Site SlotMe | rota pública; o CORS só limita navegadores | 🟢 |
| Landing pages e site | `METRICS_TOKEN`, presente em páginas públicas | 🟢 |
| Distribuidor | `WEBHOOK_TOKEN` de cada salão | 🟢 |
| WAHA → distribuidor | sem senha; depende da rede interna (WA-10) | 🟢 |

## 2. Matriz de operações

✅ pode · 🔑 pode com o segredo indicado · ❌ não pode · — não se aplica

| Operação | Cliente final | Dono | Profissional | Admin | Qualquer um na internet |
|---|---|---|---|---|---|
| Ver profissionais, serviços, preços e horários livres | ✅ | ✅ | ✅ | ✅ | ✅ |
| Marcar horário, com qualquer nome e telefone | ✅ | ✅ | ✅ | ✅ | ✅ (5 por 15 min por IP) |
| Cancelar ou remarcar pelo sistema | 🔑 número do agendamento | ❌ | ❌ | ❌ no painel | ❌ |
| Ver todos os agendamentos com nome e telefone | ❌ | 🔑 convite do Google ou link do dono | só os próprios | ✅ agendas e servidor | 🔑 link, ou protocolo (AG-02, CA-06) |
| Criar, mover ou apagar evento na agenda | ❌ | ✅ pelo Google | ✅ pelo Google, se convidado | ✅ pelo Google | ❌ |
| Receber os links por WhatsApp | ❌ | 🔑 protocolo, ou número + palavra | ❌ | ✅ pelo painel | 🔑 protocolo |
| Pedir um salão novo | — | ✅ | — | ✅ | ✅ (3 por hora por IP, teto diário) |
| Consultar a situação de um pedido | — | 🔑 protocolo | — | ✅ | 🔑 protocolo |
| Alterar nome, serviços, preços, horários, textos ou fotos | ❌ | ❌ pede à administração | ❌ | ✅ (fotos, só no servidor) | ❌ |
| Criar, aplicar, pausar ou excluir salão | ❌ | ❌ | ❌ | ✅ | ❌ |
| Liberar ou reprocessar pedido | ❌ | ❌ | ❌ | ✅ | ❌ |
| Ver métricas | ❌ | ❌ | ❌ | ✅ | ❌ |
| Enviar evento de métrica | — | — | — | — | 🔑 token público |

Nos agendamentos "pelo Google", o efeito vale para a disponibilidade, mas **não chega ao banco do salão** (RN-26 em `domain.md`).

## 3. Rotas por proteção

### 3.1 Motor (um por salão, publicado no túnel)

| Rota | Proteção | Limite por IP |
|---|---|---|
| `GET /`, `/link`, arquivos e fotos | nenhuma | estáticos e páginas sem limite (declaradas antes do limite geral) |
| `GET /profissionais` | nenhuma; devolve só id, nome e foto | 100/min |
| `GET /servicos`, `/horarios-disponiveis`, `/dias-disponiveis` | nenhuma | 100/min |
| `POST /agendamento` | nenhuma | 5 a cada 15 min |
| `POST /evento` | nenhuma | 60/min |
| `GET /assinar/:token`, `/agenda/:token(.ics)` | token HMAC na URL | 30/min |
| `POST /webhook-whatsapp`, `/pendentes`, `/ambiguo` | `WEBHOOK_TOKEN`; sem ele, 403 | geral |

### 3.2 Painel

| Rota | De onde | Proteção |
|---|---|---|
| `POST /api/pedidos` | internet e rede local | validação, 3/h por IP, teto diário |
| `GET /api/pedidos/:protocolo/status` | internet e rede local | protocolo; link da agenda só com a chave; 30/min |
| `POST /api/evento` | internet e rede local | `METRICS_TOKEN`, listas fechadas, 300/min |
| `POST /api/login`, `POST /api/logout`, `GET /api/sessao` | rede local | login: 5 erros a cada 15 min |
| `/api/clientes*`, `/api/meta`, `/api/next-porta`, `GET /api/pedidos`, reprocessar, `/api/metricas*` | rede local | cookie de sessão |
| Telas (`/`, `/painel`, `/metricas`) e arquivos | rede local | a página abre; os dados exigem o cookie |

🟢 "Rede local" significa: sem cabeçalhos do Cloudflare **e** `Host` local ou listado em `PAINEL_HOSTS_ADMIN` (`painel/lib/acesso.js`). De fora, o resto responde 404.

## 4. Segredos e alcance

O alcance é o que alguém conseguiria fazer com o segredo em mãos.

| Segredo | Escopo | Alcance | Como trocar | Conf. |
|---|---|---|---|---|
| `credentials.json` (conta do Google) | **todos os salões** | ler e alterar as agendas compartilhadas com o sistema (IF-03) | no Google Cloud; sem ferramenta no repositório | 🟢 |
| `WAHA_API_KEY` | **todos os salões** | enviar mensagens e controlar a sessão do número central | `scripts/trocar-chave-waha.sh` | 🟢 uso / 🟡 alcance, pela API do WAHA |
| Socket do Docker no painel | **servidor inteiro** | controlar o servidor (IF-04) | — | 🟢 |
| `PAINEL_SENHA` + `PAINEL_COOKIE_SECRET` | painel | administrar todos os salões | editar o `.env` e recriar o painel | 🟢 |
| Cookie do painel | painel | o mesmo; valor fixo, sem revogação individual (PC-11) | trocar o segredo do cookie | 🟢 |
| `CLOUDFLARE_API_TOKEN` | zona DNS | alterar registros | no Cloudflare | 🟢 uso / 🔴 permissões do token |
| `TELEGRAM_BOT_TOKEN` | salões que o usam | enviar como o bot | no Telegram | 🔴 se é um bot por salão ou um só |
| `WEBHOOK_TOKEN` | um salão | forjar resposta e cancelar horário | editar o `.env` e recriar; o script só cria o que falta | 🟢 |
| `AGENDA_ICS_SEGREDO` | um salão | gerar qualquer link de agenda dele | trocar derruba todos os links (AG-03) | 🟢 |
| Link `.ics` | dono ou profissional | ler a agenda com nomes e telefones | não há revogação individual | 🟢 |
| Protocolo + `CADASTRO_PROTOCOLO` | um salão | obter o link do dono, sem validade (AG-02) | sem ferramenta | 🟢 |
| Chave de status | um pedido | obter o link do dono; é devolvida a quem repetir o protocolo (CA-06) | sem ferramenta | 🟢 |
| `METRICS_TOKEN` | coletor | inserir eventos falsos (ME-05) | editar o `.env` | 🟢 |

## 5. Isolamento entre salões

| Recurso | Isolado? | Conf. |
|---|---|---|
| Banco, ficha, fotos, containers, porta e endereço | ✅ sim (ver ressalvas de endereço: CA-02, PC-03) | 🟢 |
| Número de WhatsApp (modo central) | ❌ compartilhado: um bloqueio atinge todos | 🟢 |
| Respostas recebidas | ❌ o distribuidor entrega cada mensagem a todos os salões, que a registram no log (WA-03) | 🟢 |
| Credencial do Google e chave do WAHA | ❌ compartilhadas | 🟢 |

## 6. Dados pessoais

| Dado | Onde fica | Quem acessa | Prazo de descarte |
|---|---|---|---|
| Nome e telefone do cliente final | banco do salão, agenda Google, `.ics`, avisos, logs de todos os salões | salão, administração, quem tiver o link | não há |
| Nome, e-mail e WhatsApp do dono | registro do pedido e ficha | administração | não há (CA-13) |
| Identificador de visita | bancos de métricas | administração | não há |

- 🟢 O cadastro do **salão** exige aceite de LGPD.
- 🟢 Na página do **cliente final** (`app/public/`) não há aviso de privacidade, termos nem consentimento: a busca por esses termos não encontrou nada.
- 🟢 Não há função para exportar ou apagar os dados de um cliente final.

## 7. Lacunas

- 🔴 Quem, além da administração, tem acesso ao servidor e à rede local.
- 🔴 Permissões do token do Cloudflare.
- 🟢 Acesso próprio do dono para alterar o salão: previsto para o futuro, fora do escopo agora (D-05 em `domain.md`). Quando vier, esta matriz muda.
