# ADR 0003 — Serviço pertence ao profissional; horários em passo fixo

- **Situação:** em vigor
- **Data:** 2026-06-10 (`d3c1823`) · registro retroativo

## Contexto
🟢 A lista de serviços era única, e os horários avançavam pela duração do serviço, o que fazia serviços longos sumirem.

## Decisão
🟢 Cada serviço tem um `profissional_id` (o commit a chama de "Opção B"). Os inícios possíveis avançam de `SLOT_STEP_MIN` em `SLOT_STEP_MIN`.

## Motivo
🟢 Descrito no próprio commit. 🟡 Preço e duração podem variar entre profissionais.

## Consequências
- 🟢 O fluxo passou a ser profissional → serviço.
- 🟢 Serviço repetido é cadastrado em cada profissional.
- 🟢 Os IDs dos serviços mudam a cada seed, e o agendamento guarda só o nome.
- 🟢 O servidor não confere se o serviço enviado é daquele profissional (MA-02).
