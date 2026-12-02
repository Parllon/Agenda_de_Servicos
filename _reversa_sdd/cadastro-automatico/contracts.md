# Cadastro automático — Contratos

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Dados dos exemplos são fictícios. A versão em formato OpenAPI sairá em `../openapi/painel.yaml`.
> 🔴 O lado do site fica em outro repositório (`src/lib/cadastro/pedido.js`); este contrato é o que o **painel** exige.

## 1. `POST /api/pedidos`

Cabeçalho `Content-Type: application/json`. Origem aceita: `PEDIDOS_ORIGENS`. Corpo até 4 MB.

```json
{
  "versao": 2,
  "protocolo": "SLT-AB12CD",
  "consentimentos": { "termo_teste": true, "lgpd": true },
  "contato": { "nome": "Maria Exemplo", "whatsapp": "5521999990000", "email_google": "maria.exemplo@gmail.com" },
  "negocio": {
    "nome": "Studio Exemplo",
    "cidade": "Rio de Janeiro",
    "bairro": "Centro",
    "instagram": "@studioexemplo",
    "especialidade_rotulo": "Nail Designer"
  },
  "servicos": [
    { "nome": "Manicure", "duracao_min": 60, "valor": 35 }
  ],
  "profissionais": [
    {
      "nome": "Ana Exemplo",
      "email": "ana.exemplo@gmail.com",
      "servicos": ["Manicure"],
      "horario_diferente": "",
      "pausa": { "inicio": "12:00", "fim": "13:00" },
      "foto": "data:image/jpeg;base64,/9j/..."
    }
  ],
  "horarios": {
    "semana": [
      { "dia": 0, "aberto": false },
      { "dia": 1, "aberto": true, "abre": "09:00", "fecha": "18:00" }
    ],
    "pausa": { "inicio": "12:00", "fim": "13:00" },
    "pausa_por_profissional": false
  },
  "visual": {
    "tema": "custom",
    "tema_sugerido": "tema_1",
    "tema_custom": { "cor_primaria": "#5C2330", "cor_destaque": "", "modo": "claro" },
    "perfil": "designer"
  },
  "avisos_whatsapp": { "ativo": true, "numero": "5521999990000" },
  "observacoes": ""
}
```

`semana` tem **sempre 7 itens**, com `dia` de 0 a 6. Os exemplos acima mostram só dois por brevidade.

### Campos e validações 🟢

| Campo | Obrigatório | Regra |
|---|---|---|
| `versao` | sim | 1 ou 2 |
| `protocolo` | sim | `^SLT-[A-Z0-9]{6}$` |
| `consentimentos.termo_teste`, `.lgpd` | sim | ambos `true` |
| `contato.nome` | sim | texto, até 80, sem controle |
| `contato.whatsapp` | sim | `^55[1-9]\d9\d{8}$` |
| `contato.email_google` | sim | e-mail de Gmail, iCloud, me.com ou mac.com; até 120 |
| `negocio.nome` | sim | até 80, sem controle e **sem `$`** |
| `negocio.cidade` | sim | até 80 |
| `negocio.bairro`, `instagram`, `especialidade_rotulo` | não | até 80 |
| `servicos[]` | sim, 1 a 30 | `nome` único; `duracao_min` inteiro de 5 a 600; `valor` > 0 e < 100.000 |
| `profissionais[]` | sim, 1 a 10 | `nome`; `email` opcional (mesmos provedores); `servicos` com nomes da lista, ao menos 1; `horario_diferente` até 200; `foto` texto |
| `horarios.semana` | sim | 7 itens; ao menos um `aberto: true`; `abre` e `fecha` em `HH:MM`, `fecha` > `abre` |
| `horarios.pausa` / `profissionais[].pausa` | não | `HH:MM`, fim > início, dentro de [menor abertura, maior fechamento] |
| `visual.tema` | sim | `tema_1` a `tema_8`, `auto` ou `custom` |
| `visual.tema_custom` | só se `custom` (versão 2) | `cor_primaria` `#RRGGBB`; `cor_destaque` opcional; `modo` `claro` ou `escuro` |
| `visual.perfil` | não | um dos 7 |
| `avisos_whatsapp` | não | se `ativo`, `numero` no formato do WhatsApp |
| `observacoes` | não | até 1000, só `\n` como controle; **não vai para a ficha** |

### Respostas

| Status | Corpo | Quando |
|---|---|---|
| 202 | `{ "ok": true, "protocolo", "slug", "url", "status", "chave" }` | registrado; `status` é `recebido` ou `aguardando` |
| 200 | `{ "ok": true, "protocolo", "slug", "url", "status", "chave" }` | protocolo já existia |
| 400 | `{ "erro": "<mensagem>" }` | validação |
| 409 | `{ "erro": "Já existe um cadastro com este e-mail ou WhatsApp.", "codigo": "duplicado" }` | duplicidade |
| 429 | `{ "erro": "Muitos cadastros deste endereço. Tente de novo mais tarde ou chame no WhatsApp." }` | limite por IP |
| 500 | `{ "erro": "Falha ao registrar o cadastro." }` | erro interno |

🟢 `chave` é um segredo de 32 caracteres hexadecimais. Quem a tem consegue o link da agenda do dono quando o pedido fica `pronto`.

### Mensagens de validação mais comuns 🟢

`Pedido vazio.` · `Versão do cadastro não suportada. Atualize a página e tente de novo.` · `Protocolo inválido.` · `É preciso aceitar os termos do teste e a política de privacidade.` · `WhatsApp inválido.` · `E-mail inválido.` · `Use um e-mail do Gmail ou do iCloud.` · `Campo obrigatório: <campo>.` · `Campo muito longo: <campo>.` · `Caracteres inválidos em: <campo>.` · `Cadastre pelo menos 1 serviço.` · `Serviço repetido: <nome>.` · `Duração inválida em "<nome>".` · `Preço inválido em "<nome>".` · `Horários incompletos.` · `Abra pelo menos 1 dia da semana.` · `Estilo inválido.` · `Cor personalizada exige a versão nova do cadastro.`

## 2. `GET /api/pedidos/:protocolo/status?chave=<chave>`

```json
{ "status": "pronto", "url": "https://studioexemplo.agendamentos.app.br", "agenda": "https://studioexemplo.agendamentos.app.br/assinar/<token>" }
```

| Caso | Resposta |
|---|---|
| protocolo desconhecido ou fora do formato | 404 `{"erro":"não encontrado"}` |
| qualquer pedido | 200 `{status, url}` |
| `pronto` e chave certa | acrescenta `agenda` |
| limite | 429 (30 por minuto por IP) |

`status` é `recebido`, `aguardando`, `provisionando`, `pronto` ou `erro`.

## 3. Rotas de administração (rede local, com cookie de login)

### `GET /api/pedidos`

Lista de registros sem os campos `pedido` e `log_docker`, mais `negocio` (o nome). Ordem: do mais recente ao mais antigo.

### `POST /api/pedidos/:protocolo/reprocessar`

| Status | Corpo |
|---|---|
| 200 | `{"ok": true}` |
| 404 | `{"erro":"pedido não encontrado"}` |
| 409 | `{"erro":"já está em andamento"}` ou `{"erro":"pedido já concluído"}` |

## 4. Registro do pedido (arquivo)

`painel/pedidos/<protocolo>.json`. Campos em `../data-dictionary.md` ("Registro de pedido"). Resumo:

```json
{
  "protocolo": "SLT-AB12CD",
  "status": "pronto",
  "slug": "studioexemplo",
  "url": "https://studioexemplo.agendamentos.app.br",
  "porta": 8104,
  "contato": { "nome": "Maria Exemplo", "email": "maria.exemplo@gmail.com", "whatsapp": "5521999990000" },
  "fases": { "config": "ok", "google": "ok", "almoco": "ok", "fotos": "ok", "docker": "ok", "dns": "ok" },
  "avisos": [],
  "erro": null,
  "criado_em": "2026-12-01T12:00:00.000Z",
  "atualizado_em": "2026-12-01T12:03:00.000Z",
  "trial_ate": "2026-12-31T12:00:00.000Z",
  "chave_status": "<32 hex>",
  "pedido": { "...": "o pedido recebido, com cada foto trocada por \"recebida\" ou null" },
  "log_docker": "<últimos 4000 caracteres>"
}
```

🟢 `trial_ate` é `criado_em` + 30 dias.

## 5. Chamadas de saída

| Para | Operação | Autenticação | Conf. |
|---|---|---|---|
| Google Calendar | `calendars.insert` (`summary`, `timeZone`); `acl.insert` (`role: writer`, `scope: user`, `sendNotifications: true`) | conta de serviço | 🟢 |
| Cloudflare | `POST /zones/{zona}/dns_records` com `CNAME`, `<slug>.agendamentos.app.br` → `<túnel>.cfargotunnel.com`, `proxied: true` | `Bearer` | 🟢 |
| Docker | `compose up -d`, `compose run --rm app node seed.js`, `compose restart` na pasta do salão | socket | 🟢 |

## 6. Contratos internos afetados

`CT-03` campos da ficha, `CT-04` chaves do `.env`, `CT-10` pedido versões 1 e 2, `CT-11` protocolo, `CT-15` porta e endereço (`../traceability/spec-impact-matrix.md`).
