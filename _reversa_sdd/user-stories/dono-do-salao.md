# Histórias de usuário — Dono do salão

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o que o sistema faz **hoje** (`origin/main`, `9bff85b`) para quem assina o SlotMe: o dono ou a dona do salão.
> Situação: ✅ funciona · ⚠️ funciona com falha conhecida · ❌ não existe hoje.

**Quem é:** responsável por um salão, estúdio ou barbearia. **Não tem login no sistema.** Conta com o convite da agenda no e-mail, links secretos, o WhatsApp e, se configurado, o Telegram. Toda alteração de serviço, preço ou horário hoje passa pela administração. 🟢

---

## Entrar no SlotMe

### US-DS-01 · Cadastrar meu salão pelo site
**Como** dono, **quero** preencher um cadastro no site e receber meu salão pronto, **para** começar a receber agendamentos sem esperar ninguém.

- Situação: ⚠️ · Spec: `cadastro-automatico` (RF-01 a RF-10)
- 🟢 Informo contato, negócio, serviços, profissionais, horários, visual e se quero avisos por WhatsApp. Aceito o termo do teste e a LGPD.
- 🟢 Recebo um endereço próprio (`<nome>.agendamentos.app.br`) e o teste dura 30 dias.
- 🟢 Falha: se a criação das agendas falhar, o salão aparece como pronto e **sem horários** (CA-03).
- 🟢 Falha: horários diferentes por dia viram um só, o mais amplo (CA-04).

```gherkin
Dado um cadastro completo e válido
Quando envio no site
Então recebo o endereço do meu salão e a situação "recebido"
E, em alguns minutos, "pronto"
```

### US-DS-02 · Usar só e-mail Gmail ou iCloud
**Como** dono, **quero** saber desde o início quais e-mails servem, **para** não ter o cadastro recusado no fim.

- Situação: ✅ · Spec: `cadastro-automatico` (R-06), ADR 0012
- 🟢 Outros provedores recebem "Use um e-mail do Gmail ou do iCloud".

### US-DS-03 · Aceitar o convite da agenda
**Como** dono com Gmail, **quero** receber o convite da agenda de cada profissional, **para** ver e editar os horários no Google Agenda.

- Situação: ✅ · Spec: `cadastro-automatico` (R-40, R-41), ADR 0010
- 🟢 O sistema cria uma agenda por profissional e me convida com permissão de **edição**, nunca de propriedade.
- 🟢 Sem aceitar o convite, os agendamentos não aparecem no meu Google Agenda.

### US-DS-04 · Receber os links ao mandar um "oi"
**Como** dono, **quero** mandar uma mensagem ao número do SlotMe e receber o link da minha página e da minha agenda, **para** divulgar e acompanhar.

- Situação: ⚠️ · Spec: `agenda-por-assinatura` (R-19, R-20), `lembretes-e-respostas-whatsapp` (R-27)
- 🟢 Reconhecido pelo protocolo do cadastro, ou pelo número do salão com "ativar" ou "agenda".
- 🟢 Dono com iCloud recebe o texto do iPhone; os demais, o do Google.
- 🟢 Falha: as boas-vindas dizem "Avisos ativados" sem ativar nada (NO-09). O protocolo, de qualquer número, dá acesso à agenda (AG-02).

---

## Acompanhar a agenda

### US-DS-05 · Ver os agendamentos no meu celular
**Como** dono, **quero** ver os agendamentos no calendário do meu celular, **para** me organizar.

- Situação: ⚠️ · Spec: `agenda-por-assinatura`, `agendamento-online`
- 🟢 Com Gmail: pelo Google Agenda, depois de aceitar o convite.
- 🟢 Com iCloud: pelo link de assinatura. É **somente leitura**.
- 🟢 Falha: quem tem o link vê nome, telefone, serviço e valor dos clientes, sem validade (AG-02, AG-03).

```gherkin
Dado meu link de assinatura
Quando o iPhone assina o calendário
Então vejo os agendamentos, os bloqueios e o almoço das minhas profissionais
E as mudanças aparecem em até cerca de 10 minutos
```

### US-DS-06 · Dar a cada profissional o link dela
**Como** dono, **quero** que cada profissional veja só a própria agenda, **para** não expor as demais.

- Situação: ⚠️ · Spec: `agenda-por-assinatura` (R-05), `painel-de-clientes`
- 🟢 O link individual não leva ao do dono.
- 🟢 Falha (AG-01): se a administração remover ou reordenar profissionais pelo painel, o link de uma pessoa pode passar a mostrar a agenda de outra.

### US-DS-07 · Ser avisado a cada marcação, remarcação e cancelamento
**Como** dono, **quero** receber um aviso a cada mudança, **para** saber sem precisar abrir a agenda.

- Situação: ⚠️ · Spec: `avisos-a-gestao`
- 🟢 Por Telegram e/ou pelo WhatsApp da dona. Cada profissional pode receber os seus pelo Telegram.
- 🟢 Falha: salões criados pelo site **não** vêm com Telegram configurado; sem número de WhatsApp de aviso, o salão nasce **sem nenhum aviso**.
- 🟢 Falha: um nome com `<` pode fazer o Telegram recusar o aviso inteiro (NO-08). Falha no WhatsApp só aparece no log.
- 🔴 Se os salões reais usam Telegram, WhatsApp ou os dois, e se existe um bot único.

---

## Controlar meus horários

### US-DS-08 · Bloquear um horário
**Como** dono, **quero** bloquear um horário, **para** ninguém marcar nele.

- Situação: ✅ · Spec: `agendamento-online` (R-01)
- 🟢 Criando um evento na agenda do profissional no Google (só com acesso de edição; quem usa iCloud depende da administração).

### US-DS-09 · Ter o almoço bloqueado automaticamente
**Como** dono, **quero** que o horário de almoço de cada profissional não apareça para marcação, **para** não ser interrompido.

- Situação: ⚠️ · Spec: `almoco-por-profissional`
- 🟢 Cada profissional tem uma série semanal "Almoço" na própria agenda, só nos dias abertos.
- 🟢 Posso liberar um dia apagando só a ocorrência daquele dia.
- 🟢 Falha: se eu apagar a série inteira e nada mudar na ficha, o sistema não percebe (R-20 da spec). Para mudar o horário, preciso falar com o SlotMe.

### US-DS-10 · Cancelar um horário de um cliente
**Como** dono, **quero** cancelar o horário de um cliente, **para** liberar a agenda.

- Situação: ⚠️ · Spec: `lembretes-e-respostas-whatsapp`, `../domain.md` (RN-26, RN-27)
- 🟢 Não existe função no sistema. Apagar o evento no Google libera o horário, **mas o cliente continua recebendo lembretes com o horário antigo**, porque o sistema não consulta a agenda antes de enviar (D-01).
- 🟢 Se eu **mover** o evento e o cliente responder `3`, o sistema apaga o horário **novo**.

---

## Deixar o salão com a minha cara

### US-DS-11 · Escolher cores e vocabulário
**Como** dono, **quero** escolher um dos 8 temas ou uma cor minha, e como a página chama meus profissionais, **para** combinar com minha marca.

- Situação: ⚠️ · Spec: `personalizacao-por-cliente`
- 🟢 Escolho no cadastro; mudar depois passa pela administração.
- 🟢 Falha: a cor própria não confere contraste (IN-09).

### US-DS-12 · Usar meus próprios textos nas mensagens
**Como** dono, **quero** trocar o texto das mensagens, **para** falarem do meu jeito.

- Situação: ⚠️ · Spec: `personalizacao-por-cliente` (R-24 a R-27)
- 🟢 Pelo painel, na ficha. Falha: o painel quebra mensagens de várias linhas ao salvar (PC-02), e um marcador fora da tabela chega literal (NO-04).

### US-DS-13 · Mostrar contato e preview do meu salão
**Como** dono, **quero** que as mensagens tragam o meu contato e o link `/link` mostre minha imagem, **para** o cliente falar comigo.

- Situação: ✅ · Spec: `lembretes-e-respostas-whatsapp` (R-21), `personalizacao-por-cliente` (R-19)
- 🟢 O rodapé aparece só no modo central e com número cadastrado.

---

## Pagar

### US-DS-14 · Saber quando meu teste termina
**Como** dono, **quero** saber quando os 30 dias terminam e como pagar, **para** continuar usando.

- Situação: ❌ · Spec: `metricas-de-funil`, `cadastro-automatico`
- 🟢 Hoje **ninguém me avisa pelo sistema**. A administração vê um alerta e me cobra à mão, pelo WhatsApp, com um link de pagamento.
- 🟢 Nada é desligado no fim do teste.
- 🟡 Planos e preços ainda não foram definidos (D-04).

---

## Desejos do dono do produto

| ID | Desejo | Situação | Origem |
|---|---|---|---|
| US-DS-15 | **Alterar eu mesmo** serviços, preços, horários e textos | ❌ futuro, **fora do escopo agora** (D-05) | pergunta 9 |
| US-DS-16 | Saber **quem confirmou presença** (resposta `1`) | ❌ (D-03) | pergunta 6 |
| US-DS-17 | Ver remarcações separadas de cancelamentos | ❌ (D-02) | pergunta 5 |
| US-DS-18 | Que o lembrete **consulte a agenda** antes de sair | ❌ (D-01) | pergunta 3 |
| US-DS-19 | Pagar automaticamente, por uma API de pagamentos | ❌ (D-04) | pergunta 1 |
| US-DS-20 | Ter **mais de um salão** com o mesmo e-mail | 🔴 em análise: hoje o cadastro bloqueia e-mail e WhatsApp repetidos, mesmo depois de excluir o salão | pergunta 7 |
