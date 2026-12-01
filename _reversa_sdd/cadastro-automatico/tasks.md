# Cadastro automático — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] `painel-de-clientes` (criar salão, ler e gravar ficha e `.env`, aplicar, Cloudflare)
- [ ] `almoco-por-profissional` (fase `almoco`)
- [ ] `agenda-por-assinatura` (segredo e link)
- [ ] Conta de serviço do Google, e-mail da administração, token do Cloudflare e chave do WAHA no `.env` do painel
- [ ] Um salão de teste (`navalha_de_ouro`) e um e-mail Gmail de teste para receber convites

## Tarefas

- [ ] T-01, Validação do pedido: campos, limites, formatos, provedores de e-mail, caracteres de controle e `$` no nome
  - Origem no legado: `painel/lib/pedido.js`, `validarPedido`
  - Critério de pronto: cada mensagem de `contracts.md` aparece no caso certo
  - Confiança: 🟢. Decidir antes: confirmar a posse do e-mail e do WhatsApp (CA-07)

- [ ] T-02, Escolha do slug com lista de reservados e sufixo numérico
  - Origem no legado: `painel/lib/pedido.js`, `slugBase`, `escolherSlug`
  - Critério de pronto: `Studio` vira `studio`; com a pasta existente, `studio2`
  - Confiança: 🟢. **Decidir antes:** comparar também com as rotas do túnel e com endereços de salões excluídos (CA-02, PC-03)

- [ ] T-03, Conversão do pedido em ficha e `.env`
  - Origem no legado: `painel/lib/pedido.js`, `paraConfig`
  - Critério de pronto: a tabela de conversão de `design.md`; `bairro` e `observacoes` ficam de fora
  - Confiança: 🟢. **Decidir antes:** horários por dia e meia hora (CA-04), que hoje abrem o salão quando ele deveria estar fechado

- [ ] T-04, Registro em arquivo, com gravação atômica, listagem, duplicidade e contagem de 24 horas
  - Origem no legado: `painel/lib/pedidos-store.js`
  - Critério de pronto: crash no meio da gravação não deixa JSON pela metade
  - Confiança: 🟢. Decidir antes: prazo de descarte (CA-13) e liberar e-mail e WhatsApp quando o salão for excluído (L-07, PC-08)

- [ ] T-05, Rota `POST /api/pedidos`, com CORS, limite por IP, limite de corpo e a ordem de `design.md`
  - Origem no legado: `painel/server.js`
  - Critério de pronto: os cenários de entrada de `requirements.md`
  - Confiança: 🟢. Decidir antes: devolver a chave só na primeira resposta (CA-06) e a resposta 409 que revela cadastros (CA-14)

- [ ] T-06, Rota de status com chave comparada em tempo constante
  - Origem no legado: `painel/server.js`, `mesmaChave`
  - Critério de pronto: sem a chave, nunca há `agenda`
  - Confiança: 🟢

- [ ] T-07, Fotos: validar JPEG, guardar, copiar e apagar
  - Origem no legado: `painel/lib/provisionar.js`, `guardarFotos`, `fotosPendentes`, `faseFotos`
  - Critério de pronto: arquivo renomeado ou grande demais vira aviso
  - Confiança: 🟢

- [ ] T-08, Fases e fila em série, com marcas, retomada e reinício do túnel por último
  - Origem no legado: `painel/lib/provisionar.js`, `executar`, `enfileirar`
  - Critério de pronto: reprocessar continua de onde parou; duas execuções simultâneas não ocorrem
  - Confiança: 🟢. **Decidir antes:** `pronto` com fase falha (CA-03), `pronto` antes do túnel reiniciar (CA-10), pedidos `aguardando` sem liberação automática

- [ ] T-09, Criação das agendas e compartilhamento com dono, profissional e administração
  - Origem no legado: `painel/lib/agendas.js`
  - Critério de pronto: nunca concede propriedade; para no primeiro erro e diz o que faltou
  - Confiança: 🟢. Decidir antes: guardar a agenda criada mesmo se o compartilhamento falhar (CA-11)

- [ ] T-10, Script de acesso da administração a agendas existentes, com `--simular`
  - Origem no legado: `painel/compartilhar-admin.js`
  - Critério de pronto: pula agendas principais e de outro dono
  - Confiança: 🟢

- [ ] T-11, Rotas de administração: listar, liberar e reprocessar
  - Origem no legado: `painel/server.js`
  - Critério de pronto: recusa `provisionando` e `pronto`
  - Confiança: 🟢. Decidir antes: reprocessar também as fases não críticas que falharam (CA-03)

- [ ] T-12, Retomada ao subir o painel
  - Origem no legado: `painel/server.js`, `app.listen`
  - Critério de pronto: pedido `provisionando` volta à fila
  - Confiança: 🟢

- [ ] T-13, Assistente de cadastro na rede local
  - Origem no legado: `painel/public/cadastro.html`, `cadastro.js`, `cadastro.css`
  - Critério de pronto: cria um salão de ponta a ponta
  - Confiança: 🟢. Decidir antes: usar a mesma fila do cadastro automático e o resultado real das fases (CA-08, CA-09, CA-11)

- [ ] T-14, Avisar a administração de pedido com erro ou aguardando
  - Origem no legado: não existe
  - Critério de pronto: um pedido em `erro` gera um aviso sem abrir a tela de métricas
  - Confiança: 🟡 melhoria (ME-02)

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, caracteres de controle no pedido e no `.env` (`seguranca.test.js`)
- [ ] TT-02, `$` no nome do negócio e `updateEnv` (`seguranca.test.js`, `origin/main`)
- [ ] TT-03, quais rotas passam pela internet (`acesso.test.js`)
- [ ] TT-04, almoço vindo do pedido (`pausas.test.js`)

Não existem no legado 🟢:

- [ ] TT-05, cada regra de validação, uma a uma
- [ ] TT-06, `escolherSlug`: reservados, pasta existente, sufixo, limite 99
- [ ] TT-07, `paraConfig`: expediente, folgas, prefixo, aviso de horário
- [ ] TT-08, `pedidos-store`: duplicidade, teto de 24 horas, arquivo atômico
- [ ] TT-09, `provisionar`: fases, retomada, falha crítica e não crítica, reprocessamento
- [ ] TT-10, `agendas`: nova tentativa, parada no primeiro erro, `naoTentadas`
- [ ] TT-11, a rota de pedidos, ponta a ponta, com o Docker e o Google simulados
- [ ] TT-12, contrato com o site, com os dois lados lendo o mesmo esquema

## Tarefas de Migração de Dados

- [ ] TM-01, Manter o formato do registro de pedido: a tela de métricas, o script de segredos e o status leem os mesmos campos
- [ ] TM-02, Decidir o que fazer com pedidos `pronto` que têm fases `falhou` (CA-03)
- [ ] TM-03, Não versionar `painel/pedidos/`, que guarda dados pessoais

## Ordem Sugerida

1. T-01 a T-03: funções puras, testáveis sem rede.
2. T-04 a T-06: entrada e registro.
3. T-07 a T-09: fases que tocam o mundo.
4. T-08 depois de T-07 e T-09. As decisões de CA-02, CA-03 e CA-04 **antes** de T-02, T-03 e T-08.
5. T-10 a T-14: operação e assistente.

## Lacunas Pendentes (🔴)

- Se há pedidos `pronto` com fases `falhou` no servidor.
- Endereços existentes no túnel que o repositório não conhece.
- Como o site gera o protocolo.
- Decisão sobre um dono com mais de um salão.
