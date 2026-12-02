# ADR 0004 — Dados de salões e segredos fora do Git

- **Situação:** em vigor
- **Data:** 2026-06-13 (`2a66a9f`), reforçada em 2026-11-27 (`e407ba7`) · registro retroativo

## Contexto
🟢 Fichas reais chegaram a ser versionadas. Depois, a chave do WAHA também estava no repositório.

## Decisão
🟢 `.env`, `credentials.json`, bancos, fotos e fichas reais ficam fora do Git; só o `_template` é versionado. As imagens excluem segredos pelo `.dockerignore`.

## Motivo
🟢 Privacidade e segurança, conforme as mensagens dos commits.

## Consequências
- 🟢 O repositório não reconstrói o servidor: configuração e dados existem só lá, sem cópia automática (IF-01).
- 🟢 O repositório tem menos salões que o servidor.
- 🟢 `e407ba7` registra que a chave antiga segue no histórico e deve ser trocada. 🟢 Segundo o dono do produto (2026-11-29), a chave já foi trocada. Isso não foi conferido no servidor.
