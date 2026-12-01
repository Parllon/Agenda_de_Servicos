# ADR 0001 — Um motor, uma instância por salão

- **Situação:** em vigor
- **Data:** 2026-06-11 (`4f2f3b1`, `db38242`) · registro retroativo

## Contexto
🟢 O sistema começou para um salão só, com dados no código e no `.env`. O objetivo passou a ser revendê-lo.

## Decisão
🟢 O código fica em `/app` e vira uma imagem única. Cada salão é só configuração em `clientes/<slug>/`, com containers, banco e porta próprios.

## Motivo
🟢 Corrigir uma vez e atender todos, com dados isolados (`DOCUMENTACAO-SLOTME.md` §1.2 e §2.1).

## Consequências
- 🟢 Não existe `salao_id` no banco: o isolamento é físico.
- 🟢 Cada salão gasta uma porta, um subdomínio e dois containers.
- 🟢 O que enxerga todos os salões precisa ficar fora do motor: painel e distribuidor.
- 🟢 Publicar código exige recriar cada salão, um por um.
- 🟡 O isolamento não alcança o que é compartilhado: número de WhatsApp, conta do Google e logs (`permissions.md` §5).
