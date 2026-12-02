# ADR 0009 — Painel só na rede local, com três rotas públicas

- **Situação:** em vigor
- **Datas:** painel em 2026-06-15 (`781cb05`); assistente pelo túnel em 06-20 (`1519658`); ajustes de HTTP em 11-03 (`8cf3e43`, `9b5737f`, `8318ba1`); restrição em 11-27 (`e407ba7`) · registro retroativo

## Contexto
🟢 O painel tem acesso ao Docker do servidor. Ele nasceu restrito à rede local; depois o endereço `cadastro.*` passou a ser publicado, primeiro para o assistente e depois para o cadastro do site.

## Decisão
🟢 Pela internet passam só o envio de pedido, a consulta de situação e o coletor de métricas. A regra é fechada por padrão e não confia no `X-Forwarded-Host`.

## Motivo
🟢 `e407ba7` e documentação §15.1.

## Consequências
- 🟢 O assistente de cadastro deixou de funcionar pela internet.
- 🟢 Rota pública nova precisa entrar em `ROTAS_PUBLICAS`.
- 🟢 O painel roda em HTTP: cookie sem `secure`, sem HSTS.
- 🟢 As rotas públicas seguem no mesmo processo que controla o servidor (IF-04).
- 🟢 O dono não tem como alterar o próprio salão.
