# Perguntas para o dono do produto

> Gerado pelo Reversa Detetive. São decisões e fatos que o código não revela.
> Escreva sua resposta logo abaixo de cada **Resposta:** e avise quando terminar.
> Pode ser curto, e "ainda não decidi" ou "não sei" também valem.

---

## 1. Fim do teste (L-01)
Passados os 30 dias, nada é desligado e o código não tem plano nem cobrança. O que deve acontecer? Há planos com preços ou recursos diferentes?


**Resposta:Ainda não defini, no momento vai ser um conferência manual. Mas pretendo ligar com alguma API de pagamentos para ter isso funcionando no automático.**

## 2. Salões no ar (L-02)
As fontes divergem (C-02). Quais salões estão no ar hoje, e quais são reais, de teste ou pagantes? O `navalha_de_ouro` já consta como salão de teste.


**Resposta:O clientes reais são a Bya, Julia e Studio James e restante é teste.**

## 3. Evento apagado ou movido no Google (L-03)
Hoje o cliente final continua recebendo lembretes com o horário antigo (RN-26). Como o salão cancela na prática? Isso já aconteceu? O que o sistema deveria fazer?

**Resposta: No momento como é uma coisa inofenciva do meu ponto vista, só um lembrete, mas minha ideia era antes de fazer o envio do lembrente ocorrer uma consulta na agenda, achei isso já acontecia. Revise pra mim.**

## 4. Prazo para cancelar (L-04)
Hoje dá para cancelar até o fim do atendimento. Isso é desejado, ou deveria haver um prazo? Seria igual para todos os salões?

**Resposta: Não entendi**

## 5. Remarcar (L-05)
O `2` conta como cancelamento nas métricas, e a nova marcação conta como outro agendamento. Você quer separar remarcação de cancelamento?

**Resposta: Seria bom**

## 6. Resposta "1" (L-06)
Ela não é registrada e o salão não é avisado. O salão precisa saber quem confirmou presença?

**Resposta: Seria bom também**

## 7. Um dono com dois salões (L-07)
O cadastro bloqueia e-mail ou WhatsApp repetido, mesmo depois de excluir o salão. O bloqueio é proposital?

**Resposta: Não sei dizer no momento, podemos analisar**

## 8. Entrega das mensagens (L-08, C-01)
Hoje a confirmação chega a um cliente final que **nunca** escreveu para o número central? Se já testou, quando foi e o que aconteceu?

**Resposta: Não entendi**

## 9. Acesso do dono (L-09)
Toda alteração de serviço, preço ou horário passa por você. Isso faz parte do serviço, ou o dono deveria poder alterar sozinho no futuro?

**Resposta: Isso vai ser uma mudança para o futuro, por isso já tenho uma página de cadastro, falta só refinar ela. Mas ainda não vou adicionar isso**

---

# Retorno

## 3. Revisão pedida: o lembrete consulta a agenda?

**Não consulta, e nunca consultou.** O `cron-lembretes.js` lê só o banco do salão: não carrega o cliente do Google, nem nesta branch nem na `main`, e a busca no histórico do arquivo não encontrou nenhuma versão que o fizesse. A consulta à agenda (`freeBusy`) acontece só para mostrar horários e ao confirmar uma marcação.

O comportamento que você esperava ficou registrado como **desejado e ainda não implementado** (D-01, em `domain.md`).

Um ponto além do lembrete: se o salão **mover** o evento no Google e o cliente responder `3`, o sistema apaga o evento pelo identificador, ou seja, apaga o horário **novo**.

## 4. Prazo para cancelar, explicado de outro jeito

Exemplo: um corte marcado para as 15h. Hoje o cliente pode responder `3` às 14h55, ou até às 15h10, já atrasado. O sistema cancela, apaga da agenda e avisa o salão.

Você quer um limite? Por exemplo: "cancelar pelo WhatsApp só até 2 horas antes; depois disso, falar com o salão".

**Resposta: Seria bom, mas achei que isso já estava implementado junto com o delay para o cliente não marcar em cima da hora**

## 8. Entrega das mensagens, explicado de outro jeito

O WhatsApp pode barrar uma mensagem que o número do SlotMe envia a quem **nunca mandou mensagem para ele**. É o "erro 463". Se isso acontecer, um cliente novo marca um horário e não recebe a confirmação nem os lembretes.

Teste: no `navalha_de_ouro`, marque um horário com o telefone de uma pessoa que concorde em ajudar e que **nunca** conversou com o número central do WhatsApp. A confirmação chegou? O seu próprio número não serve se você já conversou com o número central.

**Resposta: o numero já é quente e funciona, quanto isso eu já tenho outros numeros de backup**


---

# Perguntas da revisão

> Geradas pelo Revisor em 2026-12-01. As respostas anteriores (1 a 9) já foram incorporadas às specs. Estas são as que sobraram e só você (ou o servidor) pode responder.
> Escreva abaixo de cada **Resposta:** e me avise com `reversa`. "Não sei" e "ainda não decidi" valem.
> As que pedem comando no Zima: rode cada comando em **uma linha só**.

## 10. Cópia de segurança (PD, MF)
Existe hoje alguma cópia de `clientes/*/banco_dados/` e de `metricas.db` (no Zima ou fora dele)? Já testou restaurar uma?
**Spec afetada:** `provisionamento-e-deploy`, `metricas-de-funil`
**Impacto:** se não existe, vira a primeira tarefa de `tasks.md`; os agendamentos de Bya, Julia e Studio James só existem nesses arquivos.

✅ Respondida em 2026-12-01: não há cópia e nenhuma restauração foi testada. Specs PD e MF atualizadas.

**Resposta:** <!-- Não e não testei recuperar -->

## 11. Número de reserva do WhatsApp (LR, PD)
Se o número central cair ou for bloqueado, qual é o plano? Os números de reserva já estão conectados a uma sessão do WAHA ou seria preciso conectar na hora?
**Spec afetada:** `lembretes-e-respostas-whatsapp`, `provisionamento-e-deploy`
**Impacto:** define se o roteiro de troca é "mudar uma variável" ou "refazer a conexão".

✅ Respondida em 2026-12-01: os números de reserva não estão conectados; a troca exige reconectar. Spec PD atualizada.

**Resposta:** <!-- Teria que reconectar -->

## 12. Telegram nos avisos (AG)
Os salões usam o aviso por Telegram, por WhatsApp ou pelos dois? O bot é um só ou cada salão tem o seu?
**Spec afetada:** `avisos-a-gestao`
**Impacto:** decide se o Telegram continua como canal principal e se o cadastro automático precisa preencher o chat.

✅ Respondida em 2026-12-01: só WhatsApp. Spec AG atualizada.

**Resposta:** <!-- No momento so whatsapp -->

## 13. Túnel e Docker no servidor (PD, PL, CA)
No Zima, o `cloudflared` roda como container ou como serviço? Qual a versão do Docker Compose? Existem endereços no `cloudflared_config.yml` que não têm pasta em `clientes/`?
Comandos sugeridos, um por vez: `sudo env DOCKER_CONFIG=/DATA/.docker docker compose version`
**Spec afetada:** `provisionamento-e-deploy`, `cadastro-automatico`
**Impacto:** fecha 4 lacunas do servidor e a CA-02 (salão antigo "recriado" por endereço diferente da pasta).

⏳ Em aberto ("não sei"): continua 🔴 em `gaps.md`. Dá para descobrir no Zima quando quiser.

**Resposta:** <!-- Não sei -->

## 14. Pedidos com fase que falhou (CA)
Algum pedido do cadastro automático ficou `pronto` mas com alguma fase em `falhou` (por exemplo, agendas do Google ou almoço)?
Comando sugerido: `grep -l falhou ~/Agendamento/painel/pedidos/*.json`
**Spec afetada:** `cadastro-automatico`, `almoco-por-profissional`
**Impacto:** se houver, o salão está no ar sem agenda ou sem almoço, e hoje não existe botão para refazer só essa fase.

⏳ Em aberto: a resposta descreve como o almoço funciona (série semanal na agenda, o que a spec `almoco-por-profissional` já diz), mas não diz se algum pedido ficou com fase `falhou`. Continua 🔴.

**Resposta:** <!-- O almoço é um evento permanente criado na agenda -->

## 15. Prazo para cancelar (LR)
Na pergunta 4 você disse que seria bom ter prazo. Sugestão: cancelar pelo WhatsApp só até **2 horas antes**, igual para todos os salões, e depois disso responder "fale com o salão". Serve? Ou outro prazo?
**Spec afetada:** `lembretes-e-respostas-whatsapp` (D-06)
**Impacto:** vira requisito 🟢 em vez de desejo; sem resposta, continua sem prazo.

✅ Respondida em 2026-12-01: prazo de 2 horas, igual para todos os salões. D-06 atualizada em `domain.md` e `lembretes-e-respostas-whatsapp`. Falta decidir se vale também para o `2`.

**Resposta:** <!-- Gostei da sugestão -->
