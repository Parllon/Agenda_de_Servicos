# ADR 0012 — Agenda por assinatura para quem usa iCloud; só Gmail ou iCloud

- **Situação:** em vigor
- **Data:** 2026-11-05 (`bcf7813`) · registro retroativo

## Contexto
🟢 E-mail iCloud não abre o convite da agenda Google.

## Decisão
🟢 Publicar um `.ics` somente leitura, com link secreto derivado de um segredo do salão, para o dono e cada profissional. Aceitar no cadastro apenas Gmail, iCloud, me.com e mac.com, e entregar o link como resposta ao "oi" do dono.

## Motivo (nos comentários do código)
- 🟢 Outros provedores davam suporte manual.
- 🟢 Responder a uma mensagem não esbarra no erro 463.
- 🟢 Ler o Google mostra também os bloqueios manuais.

## Consequências
- 🟢 Quem usa iCloud vê a agenda, mas não altera: para bloquear horário, depende de acesso ao Google ou da administração.
- 🟢 Quem tem o link vê nomes e telefones; não há revogação individual (AG-03).
- 🟢 O link por profissional depende de um ID que o painel renumera (AG-01).
