# Personalização por cliente — Design técnico

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Reflete a `origin/main`. Esta unit não expõe rotas próprias além de `/` e `/link`, cujos formatos estão abaixo.

## Interface

| Rota | Entrada | Saída | Status |
|---|---|---|---|
| `GET /` | — | HTML pronto, o mesmo para todos os acessos | 200 |
| `GET /link` | — | HTML com `og:*` e redirecionamento para o WhatsApp | 200 |
| `GET /<arquivos>` | — | `app.js`, `styles.css`, `/fotos/*`, com `max-age` de 7 dias | 200, 404 |

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `cssVars` | `(tema)` | texto `--c-ivory:…;--f-display:…` | 🟢 |
| `gerarTemaCustomizado` | `({cor_primaria, cor_destaque, modo})` | tema `{cores, fontes, fonteUrl, rotulos}` | 🟢 |
| `paginaInicial` | `()` | HTML | 🟢 chamada uma vez ao subir |
| `escHtml` | `(texto)` | texto escapado de `& < > " '` | 🟢 na `origin/main` |
| `montarMensagem` | `(tipo, dados)` | texto | 🟢 ver `lembretes-e-respostas-whatsapp` |

## Fluxo Principal

### 1. Resolver tema, perfil e identidade ao subir 🟢

```mermaid
flowchart TD
    A["lê o dados.json (negocio)"] --> B{"TEMA = custom com cor_primaria?"}
    B -->|"sim"| C["gerarTemaCustomizado"]
    B -->|"não"| D["TEMAS[TEMA] ou tema_1"]
    C --> E["tema"]
    D --> E
    E --> F["PERFIL = PERFIS[PERFIL_PROFISSIONAL] ou os rótulos do tema"]
    A --> G["NEGOCIO: ficha, depois .env, depois valor fixo"]
    E --> H["paginaInicial: troca os marcadores"]
    F --> H
    G --> H
    H --> I["PAGE_HTML, guardado em memória"]
```

### 2. Montagem da página 🟢

O `index.html` tem os marcadores abaixo; o servidor troca cada um uma vez.

| Marcador | Valor | Escape |
|---|---|---|
| `<!--TEMA-->` | `<style>:root{vars}</style>`, `<link>` da fonte, `<script>window.__CFG=…</script>` | `__CFG` é `JSON.stringify` de rótulos fixos do tema e do booleano de dois serviços |
| `{{NOME}}` | nome do salão (aparece no `<title>`, no cabeçalho e no rodapé) | 🟢 `escHtml` |
| `{{SUBTITULO}}`, `{{CIDADE}}` | idem | 🟢 `escHtml` |
| `{{T_STEP_PROF}}`, `{{T_TITULO_PROF}}`, `{{T_SUB_PROF}}`, `{{T_SUB_SERV}}` | textos do perfil | não; são fixos no código |

🟡 `window.__CFG.labelProfissional` vem de `tema.rotulos`, e não do perfil (IN-01).

### 3. Cor própria 🟢

Entrada: `cor_primaria` (`#RRGGBB`), `cor_destaque` (opcional), `modo`. Com `(h, s, l)` da primária:

| Papel | Modo claro | Modo escuro |
|---|---|---|
| `wine` | a cor, sem arredondar | a cor |
| `wineDark` | `l × 0,70` | `l + (100 − l) × 0,32` |
| `blush` | `s × 0,7`, `l + (100 − l) × 0,65` | `s × 0,7`, `l × 0,46` |
| `blushSoft` | `s × 0,5`, `l + (100 − l) × 0,85` | `s × 0,5`, `l × 0,26` |
| `clay` | `s × 0,45`, `l = 57` | igual |
| `card` | `255 255 255` | `h`, `s = 8`, `l = 12` |
| `ivory` | `h`, `s = 20`, `l = 97` | `h`, `s = 10`, `l = 6` |
| `gold` | a cor de destaque ou `198 160 74` | igual |

Fontes e URL: as do `tema_8`. Rótulos: os do perfil `profissional`.

### 4. `/link` 🟢

1. Título: `<nome> — <subtítulo>` (sem o subtítulo, só o nome). Descrição: `Agende seu horário com <nome>`.
2. Destino: `https://wa.me/<contato>`; sem contato, `LANDING_URL` (ou `/`).
3. HTML com `og:type`, `og:title`, `og:description`, `og:image` (se houver), `og:url`, `<meta refresh>` e um `window.location.replace`.
4. Na `origin/main`, título, descrição, imagem e destinos passam por `escHtml`; o script usa `JSON.stringify`.

### 5. Textos de mensagens 🟢

`carregarCustom()` lê `mensagens` da ficha **uma vez**, ao subir. Para cada tipo existente em `PADRAO`:

1. Texto → vira lista de um item.
2. Lista não vazia → substitui a padrão.
3. Qualquer outro caso → padrão.

### 6. Fotos 🟢

O compose monta `./fotos` do salão em `/app/public/fotos`, somente leitura. A página usa `foto_url` (ex.: `/fotos/prof-1.jpg`) e, se o arquivo faltar, o `onerror` troca por uma inicial.

## Contrato da configuração

### `negocio` (ficha) 🟢

| Campo | Efeito nesta unit |
|---|---|
| `nome`, `subtitulo`, `cidade` | identidade da página |
| `telefone`, `whatsapp_contato` | contato de `/link` e rodapé das mensagens |
| `og_imagem` | prévia de `/link` |
| `permitir_dois_servicos` | só `true` liga |
| `tema_custom` | `cor_primaria`, `cor_destaque`, `modo` |
| `rede_social` | gravado pelo cadastro; **nenhum código o lê** |
| `telegram_chat_id`, `whatsapp_aviso` | `avisos-a-gestao` |
| `calendar_central`, `email_dono` | agenda e boas-vindas |

### `mensagens` (ficha) 🟢

Objeto opcional. Chave é um tipo (`confirmacao`, `vespera`, `lembrete1h`, `reagendar`, `confirmado`, `cancelado`, `boas_vindas_google`, `boas_vindas_iphone`); valor é texto ou lista de textos.

### `.env` 🟢

| Variável | Padrão | Efeito |
|---|---|---|
| `TEMA` | `tema_1` | `tema_1` a `tema_8` ou `custom` |
| `PERFIL_PROFISSIONAL` | (o molde traz `profissional`) | um dos 7 perfis |
| `NEGOCIO_NOME`, `NEGOCIO_SUBTITULO`, `NEGOCIO_CIDADE` | valores fixos | só valem se a ficha não tiver |
| `LANDING_URL` | `http://localhost:8090` | domínio de `/link` e das mensagens |

### Temas 🟢

| Tema | Visual | Fontes |
|---|---|---|
| `tema_1` | marfim e vinho | Fraunces e Jost |
| `tema_2` | preto e dourado | Oswald e Barlow |
| `tema_3` | branco e verde esmeralda | Cormorant Garamond e Raleway |
| `tema_4` | branco e rosa cerise | Playfair Display e Lato |
| `tema_5` | bege e caramelo | Cormorant Garamond e Nunito |
| `tema_6` | preto e vermelho | Bebas Neue e Barlow |
| `tema_7` | pérola e champagne | Cormorant Garamond e Montserrat |
| `tema_8` | branco, preto e cinza | Space Grotesk e Inter |

🟢 As cores são guardadas como canais `R G B` separados por espaço, para o Tailwind aplicar transparência (`rgb(var(--c-wine) / .4)`).

## Fluxos Alternativos

| Condição | Comportamento | Conf. |
|---|---|---|
| Ficha ilegível | aviso no log; identidade cai no `.env` e nos valores fixos | 🟢 |
| `cor_primaria` inválida | cores `NaN`; o motor não valida o formato | 🟡 pela leitura |
| `og_imagem` relativa sem `/` | sem imagem de prévia | 🟢 |
| Sem `whatsapp_contato` e sem `telefone` | `/link` redireciona para a página | 🟢 |
| Foto que não carrega | inicial do nome | 🟢 |
| Fonte do Google bloqueada | usa a fonte padrão do navegador 🟡 | |

## Dependências

| Dependência | Uso | Conf. |
|---|---|---|
| Google Fonts e Tailwind (CDN) | aparência | 🟢 |
| `agendamento-online` | a página que recebe o tema | 🟢 |
| `lembretes-e-respostas-whatsapp` | textos e rodapé | 🟢 |
| `painel-de-clientes` e `cadastro-automatico` | quem grava a ficha e o `.env` | 🟢 |

## Decisões de Design Identificadas

| Decisão | ADR | Conf. |
|---------|---|-----------|
| Aparência e vocabulário separados; cor própria calculada | 0007 | 🟢 |
| Um código, configuração por salão | 0001 | 🟢 |
| Tema injetado no servidor | — | 🟢 |
| Escape de tudo que vem da ficha | 0014 | 🟢 |
| Ficha para negócio e `.env` para máquina | 0001 | 🟢 |

## Estado Interno

🟢 Em memória: `PAGE_HTML`, tema, perfil, identidade e `VARIACOES`; tudo fixo até o processo reiniciar. Nada é gravado.

## Observabilidade

🟢 Só avisos de boot: `Aviso: não consegui ler a identidade do dados.json`, `[mensagens] customizacoes ignoradas`, `[boot] Cenário 2 ativo`. Não há registro de qual tema cada salão usa.

## Riscos e Lacunas

- 🟡 Tema, perfil, nome e textos exigem recriar `app` **e** `cron`; esquecer o `cron` deixa mensagens com texto antigo.
- 🟡 Alterar o `app.js` leva até 7 dias para chegar ao navegador (IN-06).
- 🔴 Contraste de cada cor própria (IN-09).
