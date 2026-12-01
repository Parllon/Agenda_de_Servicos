# ADR 0014 — Texto vindo do público não é confiável

- **Situação:** parcialmente aplicada
- **Datas:** 2026-11-05 (`bcf7813`); 11-29 (`3dde4c7`, `4ef9cba`; PRs #3 e #4, na `main`) · registro retroativo

## Contexto
🟢 O texto do cadastro público vai para o `.env`, para o Docker Compose e para o HTML da página do salão.

## Decisão
- 🟢 Recusar caracteres de controle e remover quebras de linha ao gravar o `.env`.
- 🟢 Recusar `$` no nome do negócio, removê-lo antes de gravar e chamar o Docker com uma lista fechada de variáveis.
- 🟢 Escapar nome, subtítulo, cidade e serviços ao montar a página.

## Motivo
🟢 O Compose expande `$VAR` nos valores do `env_file`, e a página inseria o texto como HTML.

## Consequências
- 🟢 Os comandos de Docker passaram a receber um ambiente reduzido.
- 🟢 Falta aplicar o mesmo cuidado à marcação pública: `POST /agendamento` aceita serviço, valor e fim do navegador (MA-02, NO-02), e o aviso do Telegram não escapa os dados (NO-08).
- 🟢 A branch `instala-reversa` não tem as correções de 11-29.
