# ADR 0007 — Aparência e vocabulário separados

- **Situação:** em vigor
- **Datas:** 2026-06-13 (`6e55cfd`); cor própria em 11-04 (`a6fcb11`, `e0474af`) · registro retroativo

## Contexto
🟢 Os temas se chamavam `manicure` e `barbearia`, misturando visual e ramo.

## Decisão
🟢 Temas numerados (hoje 8) só para o visual, e perfis (7) para o vocabulário. Depois, `TEMA=custom` calcula a paleta a partir de uma cor.

## Motivo
🟢 O commit fala em desacoplar o perfil do tema. 🟡 Atender novos ramos sem criar um tema para cada um.

## Consequências
- 🟢 Cada tema ainda tem rótulos próprios, usados na falta de perfil e no resumo do passo 5 (IN-01).
- 🟢 A cor própria não confere contraste (IN-09).
- 🟢 Mudar a aparência exige recriar o container.
