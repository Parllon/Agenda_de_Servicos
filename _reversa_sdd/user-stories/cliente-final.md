# Histórias de usuário — Cliente final

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o que o sistema faz **hoje** (`origin/main`, `9bff85b`) para quem marca horário num salão.
> Situação: ✅ funciona · ⚠️ funciona com falha conhecida · ❌ não existe hoje.
> Cada história aponta a spec em que o comportamento está detalhado.

**Quem é:** a pessoa que agenda um serviço. Não tem conta nem senha. É reconhecida só pelo nome e pelo telefone. 🟢

---

## Marcar um horário

### US-CF-01 · Escolher quem me atende
**Como** cliente, **quero** ver os profissionais do salão com foto e nome, **para** escolher com quem marcar.

- Situação: ✅ · Spec: `agendamento-online` (RF-01, RF-08)
- 🟢 Com um só profissional, ele já vem escolhido; a página não avança sozinha.
- 🟢 Sem foto, aparece a inicial do nome num círculo.

```gherkin
Dado um salão com duas profissionais
Quando abro a página
Então vejo as duas, com foto ou inicial
E só posso avançar depois de escolher uma
```

### US-CF-02 · Escolher o serviço
**Como** cliente, **quero** ver só os serviços de quem escolhi, com duração e preço, **para** saber o que vou pagar e quanto tempo leva.

- Situação: ✅ · Spec: `agendamento-online` (RF-02, RF-10)
- 🟢 Se o salão só permite um serviço, a página avança sozinha em cerca de 200 ms.

### US-CF-03 · Escolher dois serviços na mesma marcação
**Como** cliente, **quero** juntar até dois serviços da mesma profissional, **para** resolver tudo numa visita.

- Situação: ⚠️ · Spec: `agendamento-online`, `personalizacao-por-cliente` (R-22)
- 🟢 Só quando o salão liga a opção. Nome, duração e preço são somados.
- 🟢 Falha: o servidor não confere o que a página envia (MA-02).

### US-CF-04 · Ver só os dias e horários livres
**Como** cliente, **quero** que o calendário apague os dias sem vaga e mostre só horários livres, **para** não perder tempo tentando.

- Situação: ⚠️ · Spec: `agendamento-online` (RF-03, RF-04, RF-11)
- 🟢 Respeita expediente, folga, antecedência de 2 horas, janela de 30 dias e o almoço do profissional (`almoco-por-profissional`).
- 🟢 Falha: um erro na consulta aparece como "nenhum horário livre" (IN-02, IN-03), e uma resposta atrasada pode trocar a lista (IN-04).

```gherkin
Dado um compromisso das 10:00 às 11:00 na agenda da profissional
Quando escolho um serviço de 60 minutos
Então 09:30, 10:00 e 10:30 não aparecem
E 09:00 e 11:00 aparecem
```

### US-CF-05 · Informar meus dados
**Como** cliente, **quero** informar nome e WhatsApp, **para** o salão me reconhecer e eu receber as mensagens.

- Situação: ✅ · Spec: `agendamento-online` (R-11, R-12)
- 🟢 Nome com sobrenome. Celular com DDD válido e 9 depois do DDD.
- 🟢 O telefone **não** é confirmado: qualquer número vale (CA-07 trata do cadastro do salão; no cliente final isso é a NO-02).

### US-CF-06 · Confirmar e ver o resumo
**Como** cliente, **quero** ver o resumo antes de confirmar, **para** não marcar errado.

- Situação: ⚠️ · Spec: `agendamento-online` (RF-12)
- 🟢 O resumo mostra profissional, serviço, data, horário, nome e preço.
- 🟢 Falha: a tela de sucesso diz "Enviamos a confirmação no seu WhatsApp" mesmo se a mensagem não saiu (IN-05).
- 🟢 Se alguém ocupar o horário antes, recebo "Esse horário acabou de ser ocupado" e volto a escolher.

```gherkin
Dado que escolhi um horário livre e preenchi meus dados
Quando confirmo
Então recebo a tela de sucesso
E o horário entra na agenda da profissional
```

### US-CF-07 · Voltar e corrigir
**Como** cliente, **quero** voltar a um passo anterior, **para** mudar uma escolha.

- Situação: ✅ · Spec: `agendamento-online` (RF-08)
- 🟢 As abas só voltam; avançar exige o passo completo. Trocar profissional ou serviço limpa o horário.

---

## Receber mensagens

### US-CF-08 · Receber a confirmação
**Como** cliente, **quero** receber a confirmação por WhatsApp com os dados da marcação, **para** ter certeza de que deu certo.

- Situação: ⚠️ · Spec: `lembretes-e-respostas-whatsapp` (R-18 a R-21)
- 🟢 A mensagem traz serviço, profissional, data, hora e as opções `2` (reagendar) e `3` (cancelar), e o prefixo `[nome do salão]`.
- 🔴 Quem **nunca** escreveu ao número do SlotMe pode não receber (erro 463). Segundo o dono do produto, o número "já é quente e funciona"; não há teste registrado com quem nunca escreveu.
- 🟢 A confirmação sai em segundo plano, sem espera; falha não é avisada ao cliente.

### US-CF-09 · Receber lembretes
**Como** cliente, **quero** ser lembrado na véspera e perto do horário, **para** não esquecer.

- Situação: ⚠️ · Spec: `lembretes-e-respostas-whatsapp` (R-10, R-11)
- 🟢 Véspera às 21h e lembrete entre 45 e 75 minutos antes (padrões).
- 🟢 Falha: se o envio falhar, **não há nova tentativa** (NO-01); quem marca depois das 21h para o dia seguinte não recebe a véspera (NO-07).
- 🟢 Falha: se o salão apagar ou mover o evento no Google, o lembrete sai com o horário antigo (RN-26).

---

## Mudar ou cancelar

### US-CF-10 · Cancelar pelo WhatsApp
**Como** cliente, **quero** cancelar respondendo `3`, **para** liberar o horário sem ligar.

- Situação: ⚠️ · Spec: `lembretes-e-respostas-whatsapp` (R-33 a R-36)
- 🟢 O sistema apaga o evento da agenda, marca como cancelado, avisa o salão e me responde.
- 🟢 Sem prazo: vale até o fim do atendimento (RN-19). **Não** há confirmação antes de cancelar.
- 🟢 Falha: se meu número chegar sem o nono dígito, a resposta pode ser ignorada (WA-01).

```gherkin
Dado um único horário futuro meu neste salão
Quando respondo "3" à mensagem
Então o horário é cancelado e recebo a confirmação do cancelamento
```

### US-CF-11 · Reagendar pelo WhatsApp
**Como** cliente, **quero** responder `2` e receber o link para marcar de novo, **para** trocar de horário.

- Situação: ⚠️ · Spec: `lembretes-e-respostas-whatsapp`
- 🟢 O horário antigo é **cancelado** e eu marco um novo; não há ligação entre os dois (RN-21, D-02).

### US-CF-12 · Não cancelar o horário errado
**Como** cliente com mais de um horário, **quero** que o sistema não escolha por mim, **para** não perder o que quero manter.

- Situação: ✅ · Spec: `lembretes-e-respostas-whatsapp` (R-31, R-40), ADR 0013
- 🟢 Com dois ou mais horários pendentes, `2` e `3` **não cancelam nada**: recebo uma lista com data, hora, serviço e o contato de cada salão.
- 🟢 Vale para dois salões diferentes e para dois horários no mesmo salão.

```gherkin
Dado dois horários futuros meus, em salões diferentes
Quando respondo "3"
Então nada é cancelado
E recebo uma única mensagem com os dois horários e como falar com cada salão
```

### US-CF-13 · Confirmar presença
**Como** cliente, **quero** responder `1` à véspera, **para** avisar que vou.

- Situação: ⚠️ · Spec: `lembretes-e-respostas-whatsapp` (R-32)
- 🟢 Recebo "confirmado", mas o sistema **não registra** a resposta e **não avisa** o salão (WA-09, D-03).

---

## Conhecer o salão

### US-CF-14 · Abrir o link do salão com uma prévia bonita
**Como** cliente, **quero** que o link do salão mostre nome e imagem quando compartilhado, **para** reconhecer onde vou clicar.

- Situação: ✅ · Spec: `personalizacao-por-cliente` (R-19, R-20)
- 🟢 `/link` mostra a prévia e leva ao WhatsApp do salão, ou à página, se não houver contato.

### US-CF-15 · Ver a página com a cara do salão
**Como** cliente, **quero** ver nome, cores e vocabulário do salão (por exemplo "Barbeiro" em vez de "Profissional"), **para** sentir que é o lugar certo.

- Situação: ⚠️ · Spec: `personalizacao-por-cliente`
- 🟢 Falha: o rótulo do resumo segue o tema, não o perfil (IN-01); a página depende de um CDN externo (IN-07).

---

## Desejos que o sistema ainda não atende

| ID | Desejo | Situação | Origem |
|---|---|---|---|
| US-CF-16 | Ter um **prazo mínimo** para cancelar, e saber disso | ❌ (D-06, valor indefinido) | `../questions.md`, pergunta 4 |
| US-CF-17 | Que remarcar não conte como cancelar e ligue o horário novo ao antigo | ❌ (D-02) | pergunta 5 |
| US-CF-18 | Receber um aviso quando o salão mudar ou cancelar o meu horário | ❌ (hoje o banco não percebe mudanças feitas no Google, RN-26) | 🟡 inferido |
| US-CF-19 | Saber como meus dados são usados, antes de informar nome e telefone | ❌ (a página não tem aviso de privacidade) | `../permissions.md` §6 |
| US-CF-20 | Pedir que meus dados sejam apagados | ❌ (não há função para exportar ou apagar) | `../permissions.md` §6 |

🟡 US-CF-18, US-CF-19 e US-CF-20 não foram pedidas pelo dono do produto; são lacunas apontadas pela análise.
