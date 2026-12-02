# Matriz de impacto — SlotMe

> Gerado pelo Reversa Arquiteto. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Componentes `C01` a `C17`: ver `c4-components.md`.
> Reflete a `origin/main`.

## Como ler

Escolha a linha do componente que vai **mudar**. As marcas mostram quem pode quebrar.

- **●** dependência direta no código ou contrato obrigatório 🟢
- **○** dependência indireta, por dados ou comportamento 🟡

## 1. Componente × componente

| Mudou ↓ / Afeta → | C01 | C02 | C03 | C04 | C05 | C06 | C07 | C08 | C09 | C10 | C11 | C12 | C13 | C14 | C15 | C16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **C01** API | — | | | ● | | ○ | ○ | | | | | | | | | ● |
| **C02** Disponibilidade | ● | — | | ○ | | ● | | | ● | | | | | | | |
| **C03** Persistência | ● | | — | | | ● | ○ | ● | ● | | ○ | ○ | | | | ● |
| **C04** Interface | ● | | | — | | | | | | | ○ | | | ○ | | ○ |
| **C05** Envio | ● | | | ○ | — | ● | ○ | ● | | | | | | | | |
| **C06** Respostas | ○ | | ○ | | | — | ● | ○ | | | | | | | | ○ |
| **C07** Distribuidor | | | | | | ● | — | | | | | | | | | |
| **C08** Notificações | ● | | | | | ● | | — | ● | | ○ | | | | | |
| **C09** Agenda `.ics` | ● | | | | | ○ | | ○ | — | ● | ● | | | ● | | |
| **C10** Painel e acesso | | | | | | | | | | — | | | ○ | ● | | ● |
| **C11** Gestão de salões | ○ | | ● | ○ | | | ○ | ○ | ● | ● | — | ● | ● | ● | ● | ● |
| **C12** Orquestração | | | ○ | | | | | | | ● | | — | ○ | ● | | ○ |
| **C13** Publicação | | | | | | | | | ○ | ● | | | — | ● | | ● |
| **C14** Cadastro automático | | | | | | ○ | | | | ● | ○ | | | — | | ● |
| **C15** Agendas e almoço | | ○ | | | | | | | ○ | ● | | | | ● | — | |
| **C16** Métricas | | | | | | | | | | ● | | | | | | — |
| **C17** Contrato de configuração | ● | ○ | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |

### Componentes de maior alcance

| Componente | Por que é sensível |
|---|---|
| C17 contrato de configuração | `.env` e ficha ligam painel, motor, distribuidor e operação |
| C11 gestão de salões | `clientes.js` é usado por quase todo o painel, e grava o que o motor lê |
| C03 persistência | o esquema é lido pelo motor, pelo cron e, direto no arquivo, pelo painel |

## 2. Contratos que atravessam fronteiras

Estes mudam **juntos**. Nenhum `require` avisa se um lado ficar para trás.

| ID | Contrato | Lado A | Lado B | Teste que protege | Conf. |
|---|---|---|---|---|---|
| CT-01 | esquema de `agendamentos` e `eventos` | motor e cron | `painel/lib/metricas.js` | só o do painel, com banco próprio de teste | 🟢 / 🟡 cobertura |
| CT-02 | valores de `status` | webhook e marcação | cron, `pendentes.js`, métricas | parcial | 🟢 |
| CT-03 | campos da ficha | painel, cadastro, molde | `server.js`, `seed.js`, `mensagens.js` | não | 🟢 |
| CT-04 | chaves do `.env` | `criar.js`, `provisionar.js`, `ENV_EDITAVEIS` | motor, cron, distribuidor, compose | parcial | 🟢 |
| CT-05 | ID do profissional | `normalizarDados` | banco, `agendamentos`, token `.ics`, fotos do cadastro | não | 🟢 |
| CT-06 | token `.ics` | `agenda-ics.js` | `agenda-links.js` | não há teste cruzado | 🟢 |
| CT-07 | `WEBHOOK_TOKEN` e cabeçalho | distribuidor | rotas do webhook | `contrato-distribuidor.test.js` | 🟢 |
| CT-08 | JSON de `/pendentes` e `/ambiguo` | distribuidor | motor | `contrato-distribuidor.test.js` | 🟢 |
| CT-09 | `<CLIENTE>-app` na porta 3000 | compose do salão | distribuidor, `estaAtivo` | não | 🟢 |
| CT-10 | pedido, versões 1 e 2 | site (outro repositório) | `pedido.js` | só do lado do painel | 🟢 / 🔴 o site |
| CT-11 | formato do protocolo e "oi" do dono | site | `pedidos-store.js`, `ehMensagemDoDono` | parcial | 🟢 |
| CT-12 | temas e perfis | `temas.js` | `clientes.js`, `novo-cliente.sh` | não | 🟢 |
| CT-13 | tipos de mensagem e marcadores | `mensagens.js` e chamadores | tela de edição (conhece 6 de 8) | só do lado do motor | 🟢 |
| CT-14 | tipos de funil | `app/public/app.js` e `server.js` | `metricas.js` | não cruzado | 🟢 |
| CT-15 | porta ↔ endereço | `.env`, rota do túnel | `urlPorPorta`, métricas | parcial | 🟡 |

## 3. O que publicar depois de cada mudança

| Mudou | Ação | Conf. |
|---|---|---|
| C01 a C06, C08, C09 (lado do motor) | reconstruir `motor-agendamento:v1` e recriar `app` e `cron` de **cada** salão, inclusive os pausados | 🟢 regra do `CLAUDE.md` e §8.4 |
| C07 | reconstruir a imagem do motor e recriar o distribuidor | 🟢 |
| C03 com migração de coluna | idem motor; recriar também o painel se C16 usar a coluna | 🟡 |
| C10 a C16 | reconstruir `painel-slotme:v1` e recriar o painel | 🟢 |
| Ficha de um salão | `atualizar-cliente.sh` ou "Aplicar" | 🟢 |
| Só textos | `restart` | 🟢 |
| Só `.env` | `up -d --force-recreate` | 🟢 |
| Tela do motor (`app.js`, `styles.css`) | além da imagem, o navegador e o Cloudflare podem manter a versão antiga por até 7 dias (IN-06) | 🟢 código / 🟡 efeito |

🟢 Quando painel e motor mudam juntos, a ordem importa. O roteiro do webhook protegido (§8.4) mostra o cuidado: senha nos `.env` antes, distribuidor antes dos salões.

## 4. Impacto dos itens em aberto

### 4.1 Falhas altas

| Item | Componentes | Contratos | Publicar |
|---|---|---|---|
| MA-02 marcação confia no navegador | C01, C04, C03 | CT-03 | motor |
| NO-02 texto de terceiros pelo número | C01, C06, C08 (a solução principal é a de MA-02) | CT-13 | motor |
| CA-02 endereço de salão existente | C14, C13 | CT-15 | painel |
| PC-03 endereço de salão excluído | C12, C13, C11 | CT-15 | painel |
| AG-01 link mostra outra agenda | C11, C09 | CT-05, CT-06 | painel; motor se o token mudar |
| PC-01 / NO-03 salvar apaga campos | C10 (tela), C11 | CT-03, CT-13 | painel |
| PC-02 salvar quebra mensagens | C10 (tela), C11 | CT-13 | painel |
| IF-01 sem cópia de segurança | operação | — | servidor |
| NO-01 véspera sem nova tentativa | C08, C05, C03 | CT-01 | motor |
| IF-02 nada vigia o sistema | operação, C12 | CT-09 | servidor |
| WA-01 nono dígito | C06 (`pendentes.js`), C07 | CT-08 | motor e distribuidor |
| CA-03 `pronto` não reprocessa | C14, C16 (tela) | — | painel |
| CA-04 horários por dia | C14, C02, C04, C11, C17 | CT-03, CT-04, CT-10 | painel e motor |

🟡 CA-04 é o mais largo: horários por dia mudam o modelo de configuração inteiro, e não só o cadastro.

### 4.2 Comportamentos desejados

| Desejo | Componentes | Contratos | Publicar |
|---|---|---|---|
| D-01 consultar a agenda antes do lembrete | C08, C02 | CT-02 | motor |
| D-02 separar remarcação | C06, C03, C16, C08 | CT-01, CT-02 | motor e painel |
| D-03 registrar confirmação | C06, C03, C08, C16 | CT-01, CT-13 | motor e painel |
| D-04 cobrança automática | C10, C14, C16, C12 e um componente novo | CT-10 | painel |
| D-05 dono alterar o salão | C10, C11, C12, C15 e identidade nova | CT-03, CT-04 | painel |
| D-06 prazo para cancelar | C06, C08; C17 se o prazo for configurável por salão | CT-04, CT-13 | motor |

🟢 D-05 está fora do escopo por decisão do dono do produto.

## 5. Rastreio com as próximas fases

🟡 A matriz spec ↔ código (`code-spec-matrix.md`) é gerada pelo Redator. As 10 features sugeridas em `surface.json` cruzam com os componentes assim:

| Feature | Componentes |
|---|---|
| agendamento-online | C01, C02, C03, C04 |
| lembretes-e-respostas-whatsapp | C05, C06, C07, C08 |
| avisos-a-gestao | C08, C01, C06 |
| agenda-por-assinatura | C09 |
| personalizacao-por-cliente | C04, C08, C17 |
| cadastro-automatico | C14, C15, C13, C12 |
| painel-de-clientes | C10, C11, C12, C13 |
| almoco-por-profissional | C15, C14, C11 |
| metricas-de-funil | C16, C01 |
| provisionamento-e-deploy | C12, C13, C17 |
