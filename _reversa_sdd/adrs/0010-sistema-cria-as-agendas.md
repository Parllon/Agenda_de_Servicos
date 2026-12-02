# ADR 0010 — O sistema cria as agendas e convida o dono

- **Situação:** em vigor para salões novos; os antigos seguem no modelo manual
- **Data:** 2026-11-03 (`10fe4f2`) · registro retroativo

## Contexto
🟢 O salão precisava compartilhar a própria agenda e copiar o ID, um passo manual que travava a entrada.

## Decisão
🟢 A conta de serviço cria uma agenda por profissional e convida o dono. O motor não muda: ele só lê o `calendar_id`.

## Motivo
🟡 Reduzir o trabalho manual e os IDs errados. O commit descreve a inversão do modelo sem declarar o motivo.

## Consequências
- 🟢 A agenda pertence à conta de serviço; os demais recebem edição, nunca propriedade.
- 🟢 Se a credencial se perder, as agendas criadas dependem dela.
- 🟢 Excluir o salão deixa agendas órfãs, só registradas no log.
- 🟢 Dois modelos convivem; ferramentas como `compartilhar-admin.js` precisam distingui-los.
