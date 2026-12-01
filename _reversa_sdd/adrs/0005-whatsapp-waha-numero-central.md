# ADR 0005 — WhatsApp auto-hospedado (WAHA) com número central

- **Situação:** em vigor; substituiu a Evolution API e o `wa-sender`
- **Datas:** distribuidor em 2026-06-17 (`67eaaec`); `wa-sender` em 06-24 (`23db4c8`); WAHA em 07-02 (`b189d85`, `5d0ed28`); troca de número em 11-03 (`e9158a0`) · registro retroativo

## Contexto
🟢 Segundo `b189d85`, a Evolution (Baileys) sofria o erro 463 mesmo com o número saudável, e o `wa-sender` não ficou estável.

## Decisão
🟢 WAHA com o motor WEBJS, uma sessão (`agendamento`) para todos os salões, e um distribuidor que repassa as respostas a cada salão.

## Motivo
- 🟢 Custo por mensagem perto de zero, contra a cobrança por conversa da API oficial (`DOCUMENTACAO-SLOTME.md` §2.5).
- 🟢 Salão novo não precisa parear número.

## Consequências
- 🟢 Um bloqueio ou uma queda de sessão atinge todos os salões; a reconexão é manual.
- 🟢 O prefixo é necessário para o cliente saber qual salão falou.
- 🟢 Uma resposta não diz de qual salão é, o que levou ao ADR 0013.
- 🟢 Cada salão recebe e registra no log as mensagens de todos (WA-03).
- 🟢 O código da Evolution e da Z-API continua no motor para o modo `proprio`.
- 🔴 O erro 463: `b189d85` diz que o WAHA entrega; a documentação §8.2 diz que ele também é afetado (C-01).
