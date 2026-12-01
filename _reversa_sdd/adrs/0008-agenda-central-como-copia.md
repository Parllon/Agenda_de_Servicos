# ADR 0008 — Agenda central como cópia opcional

- **Situação:** em vigor; não usada pelo cadastro automático
- **Data:** 2026-06-15 (`8ef0424`) · registro retroativo

## Contexto
🟢 Quando cada profissional usa a própria conta Google, o salão não tem uma visão única.

## Decisão
🟢 Gravar uma segunda cópia do evento numa agenda do salão e guardar o ID dela. A disponibilidade continua vindo só da agenda do profissional.

## Motivo
🟢 Dar a visão do todo sem que a cópia possa derrubar uma marcação (commit e documentação §9.5).

## Consequências
- 🟢 Três arranjos de agenda possíveis; usar a central no arranjo 3 duplica a visão do dono.
- 🟢 A cópia pode ficar sem ser apagada se o evento principal já não existir (WA-08).
- 🟢 O cadastro automático não cria agenda central (`10fe4f2`).
