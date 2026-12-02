# Histórias de usuário — Administração do SlotMe

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o que o sistema faz **hoje** (`origin/main`, `9bff85b`) para quem opera o SlotMe: o dono do produto, no painel e no terminal do servidor.
> Situação: ✅ funciona · ⚠️ funciona com falha conhecida · ❌ não existe hoje.

**Quem é:** a pessoa que cria e mantém os salões. Usa o painel, só pela **rede local**, com uma **senha única**, e o terminal do servidor. Tem acesso total ao Docker. 🟢

---

## Acessar com segurança

### US-AD-01 · Entrar no painel
**Como** administrador, **quero** entrar com uma senha, **para** que só eu gerencie os salões.

- Situação: ⚠️ · Spec: `painel-de-clientes` (R-04 a R-06)
- 🟢 Cinco erros em 15 minutos bloqueiam novas tentativas. O cookie vale 8 horas.
- 🟢 Falha: o cookie tem valor fixo e não pode ser revogado sem trocar o segredo (PC-11).

### US-AD-02 · Garantir que a internet não alcança a administração
**Como** administrador, **quero** que a internet só alcance o cadastro do site e a coleta de métricas, **para** o painel, que controla o servidor, ficar protegido.

- Situação: ✅ · Spec: `painel-de-clientes` (R-01 a R-03), ADR 0009
- 🟢 Fechado por padrão: o resto responde 404, e cabeçalhos forjados não liberam.
- 🔴 O painel e as rotas públicas rodam no **mesmo processo**, que tem o socket do Docker (IF-04).

---

## Gerir os salões

### US-AD-03 · Ver todos os salões e o estado de cada um
**Como** administrador, **quero** uma lista com nome, endereço interno, porta, tema e se está no ar, **para** saber como está a operação.

- Situação: ⚠️ · Spec: `painel-de-clientes` (RF-03)
- 🟢 O estado vem do Docker, na hora.
- 🟢 Falha: só o container `app` é consultado; um `cron` parado não aparece (PC-14).

### US-AD-04 · Criar um salão
**Como** administrador, **quero** criar um salão pelo painel, **para** atender quem não passa pelo site.

- Situação: ⚠️ · Spec: `painel-de-clientes` (R-21 a R-25), `cadastro-automatico` (assistente)
- 🟢 O salão nasce com pasta, `.env`, segredos próprios e chave do WAHA do painel. Nada é criado se algo falhar na validação.
- 🟢 Falha: o modo proposto é `proprio`, e endereço e CORS ficam com valores de exemplo (PC-06); a ficha de exemplo do molde ("Studio Bella Mãos") continua se não for preenchida.
- 🟢 Falha: o assistente grava ficha sem telefone e mostra sucesso sem saber (CA-08, CA-09).

### US-AD-05 · Editar a ficha e as configurações
**Como** administrador, **quero** alterar profissionais, serviços, horários, textos e configurações, **para** atender os pedidos dos donos.

- Situação: ⚠️ · Spec: `painel-de-clientes` (R-07 a R-20)
- 🟢 Falha **séria**: **cada vez que a ficha é salva** pela tela somem `email_dono`, `rede_social`, `og_imagem`, o e-mail dos profissionais e as mensagens de boas-vindas; mensagens de várias linhas viram pedaços; e os IDs dos profissionais são renumerados (PC-01, PC-02, AG-01).
- 🟢 Falha: não dá para esvaziar um campo do `.env` nem gravar o bloqueio do dia atual (PC-04, PC-05).
- 🟢 Salvar o almoço envia a mudança ao Google **na hora**, mesmo sem "Aplicar".

```gherkin
Dado um salão com email_dono preenchido
Quando salvo a ficha pela tela sem mexer em nada
Então o email_dono desaparece do arquivo (falha conhecida)
```

### US-AD-06 · Aplicar as mudanças
**Como** administrador, **quero** subir o salão com a ficha nova, **para** o cliente ver a mudança.

- Situação: ⚠️ · Spec: `painel-de-clientes` (R-26 a R-29)
- 🟢 Executa `up -d`, `seed` e `restart`.
- 🟢 Falha: a resposta é "subindo em segundo plano"; erro só aparece no log do painel, e nada impede duas aplicações ao mesmo tempo (PC-10).

### US-AD-07 · Pausar e reativar um salão
**Como** administrador, **quero** parar um salão sem perder nada, **para** casos de inadimplência ou manutenção.

- Situação: ✅ · Spec: `painel-de-clientes` (R-31, R-32)
- 🟢 Preserva pasta, banco, ficha e fotos. Reativar não recria nem recarrega o `.env`.

### US-AD-08 · Excluir um salão
**Como** administrador, **quero** apagar um salão, **para** limpar o servidor.

- Situação: ⚠️ · Spec: `painel-de-clientes` (R-33 a R-35)
- 🟢 Pede confirmação; apaga containers e pasta.
- 🟢 Falha: o endereço no túnel continua ativo e pode abrir **outro** salão (PC-03); não há cópia do banco; o registro do pedido continua e bloqueia o e-mail e o WhatsApp do dono (PC-08).

### US-AD-09 · Publicar o endereço de um salão
**Como** administrador, **quero** criar o endereço na internet, **para** o salão receber clientes.

- Situação: ⚠️ · Spec: `painel-de-clientes` (R-36 a R-40)
- 🟢 Cria o CNAME e acrescenta a rota no túnel, e reinicia depois.
- 🟢 Falha: o resultado de "recarregou" é sempre verdadeiro (CA-08); chamar duas vezes duplica a entrada; o painel altera um arquivo versionado (IF-05).

### US-AD-10 · Copiar os links da agenda
**Como** administrador, **quero** copiar o link do dono e o de cada profissional, **para** enviá-los a quem pedir.

- Situação: ⚠️ · Spec: `agenda-por-assinatura` (RF-06)
- 🟢 Falha: o painel monta o endereço com o nome da pasta, que pode não ser o endereço real de salões antigos (AG-07).

---

## Acompanhar o negócio

### US-AD-11 · Ver como cada salão e o site estão indo
**Como** administrador, **quero** ver agendamentos, cancelamentos, funil, origem e mapa de calor, **para** saber onde as pessoas desistem.

- Situação: ⚠️ · Spec: `metricas-de-funil`
- 🟢 Conta **pessoas**, em dias de São Paulo, com comparação ao período anterior.
- 🟢 Falha: remarcar conta como cancelamento (ME-03); a ocupação não desconta almoço (ME-06).

### US-AD-12 · Ser alertado de salão parado, teste acabando e pedido com erro
**Como** administrador, **quero** alertas, **para** agir antes de perder um cliente.

- Situação: ⚠️ · Spec: `metricas-de-funil` (R-29 a R-35)
- 🟢 Alertas: salão parado (7 dias), teste a até 5 dias do fim ("hora de mandar o link de pagamento"), teste encerrado, pedido com erro ou aguardando, perda grande no cadastro e erro de envio. Cada um traz a ação, como cobrar pelo WhatsApp do dono.
- 🟢 Falha: **só na tela**; quem não a abre não fica sabendo (ME-02). Um salão que passou a pagar fica em "Teste encerrado" para sempre (D-04).

### US-AD-13 · Liberar ou tentar de novo um pedido
**Como** administrador, **quero** liberar um pedido acima do teto diário ou repetir um com erro, **para** que o cliente seja atendido.

- Situação: ⚠️ · Spec: `cadastro-automatico` (R-39), `metricas-de-funil` (R-41)
- 🟢 Recusa pedido `pronto`, mesmo com fase que falhou (CA-03).

---

## Operar o servidor

### US-AD-14 · Publicar uma mudança de código
**Como** administrador, **quero** comandos prontos para cada tipo de mudança, **para** não errar a ordem nem esquecer um salão.

- Situação: ✅ · Spec: `provisionamento-e-deploy` (R-23 a R-31)
- 🟢 Código do motor: reconstruir a imagem e recriar `app` e `cron` de **cada** salão (inclusive pausados) e o distribuidor. Só `.env`: `--force-recreate`. Só textos: `restart`.
- 🟢 O `CLAUDE.md` pede que o bloco de comandos venha pronto ao final de toda mudança que exija reconstruir.

### US-AD-15 · Trocar a chave do WhatsApp sem perder a sessão
**Como** administrador, **quero** trocar a chave do WAHA com segurança, **para** reagir a um vazamento.

- Situação: ✅ · Spec: `provisionamento-e-deploy` (R-35 a R-37)
- 🟢 Simula por padrão; nunca imprime a chave; confere que a sessão volta a funcionar. A chave antiga **já foi trocada**, segundo o dono do produto.

### US-AD-16 · Garantir a senha do webhook em todos os salões
**Como** administrador, **quero** que todo salão tenha senha no webhook, **para** ninguém forjar respostas.

- Situação: ✅ · Spec: `painel-de-clientes` (R-41, R-42), ADR 0013
- 🟢 O script cria só o que falta e nunca troca; salões novos já nascem com senha.

### US-AD-17 · Testar as agendas Google
**Como** administrador, **quero** criar e apagar uma agenda de teste, **para** validar o compartilhamento.

- Situação: ✅ · Spec: `provisionamento-e-deploy` (R-38)

### US-AD-18 · Criar e atualizar salões pelo terminal
**Como** administrador, **quero** scripts de criação e atualização, **para** operar sem o painel.

- Situação: ⚠️ · Spec: `provisionamento-e-deploy` (R-33, R-34, R-39, R-40)
- 🟢 Falha: **não funcionam de onde estão** (`scripts/`) e criam salão incompleto (IF-06, IF-07). 🔴 Não se sabe se há cópias na raiz do servidor.

---

## Desejos e lacunas de operação

| ID | Desejo | Situação | Origem |
|---|---|---|---|
| US-AD-19 | **Cópia de segurança** periódica de bancos, `.env`, fichas, fotos, pedidos, métricas e sessão do WhatsApp, com restauração testada | ❌ (IF-01) | `provisionamento-e-deploy` T-15 |
| US-AD-20 | **Ser avisado** quando a sessão do WhatsApp cair, o `cron` parar ou um pedido falhar | ❌ (IF-02, ME-02) | T-16 |
| US-AD-21 | **Marcar** que um salão pagou e ver isso nas métricas | ❌ (D-04) | pergunta 1 |
| US-AD-22 | **Trocar o número central** pelo de reserva, com roteiro | ❌ (só reconexão por QR) | pergunta 8 |
| US-AD-23 | **Restaurar** os campos que a tela apagou nos salões já salvos | ❌ 🔴 não se sabe quais salões foram afetados (PC-01, PC-02) | `painel-de-clientes` TM-02 |
| US-AD-24 | Que um dono com mais de um salão possa se cadastrar | 🔴 decisão pendente (pergunta 7) | `cadastro-automatico` |
| US-AD-25 | Que um salão excluído libere o endereço, o e-mail e o WhatsApp | ❌ (PC-03, PC-08) | `painel-de-clientes` T-08 |
