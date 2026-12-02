# ADR 0002 — Google Calendar decide o que está livre; SQLite apoia os lembretes

- **Situação:** em vigor
- **Data:** 2026-06-03 (`67fe09b`) · registro retroativo

## Contexto
🟢 O profissional já pode usar a agenda Google no dia a dia. Os lembretes precisam saber o que já foi enviado, e a agenda não guarda isso.

## Decisão
🟢 Os horários livres vêm do `freeBusy` da agenda do profissional. O SQLite guarda os agendamentos para lembretes e respostas.

## Motivo
🟢 `DOCUMENTACAO-SLOTME.md` §1.2 e §2.4: o Google é a fonte dos eventos, e o SQLite dá idempotência sem um servidor de banco.

## Consequências
- 🟢 Bloquear um horário é criar um evento no Google.
- 🟢 Há duas cópias da verdade, e a sincronização só vai do sistema para o Google.
- 🟢 Evento apagado ou movido à mão não atualiza o banco: os lembretes saem com o horário antigo (RN-26).
- 🟢 Sem o Google, não há horários nem marcação.
- 🟢 Não há restrição no banco contra dois agendamentos no mesmo horário (MA-03).
