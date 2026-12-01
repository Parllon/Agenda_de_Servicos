# ADR 0011 — Cadastro automático em fila, por fases e com teto

- **Situação:** em vigor
- **Data:** 2026-11-05 (`bcf7813`) · registro retroativo

## Contexto
🟢 O site passou a criar salões sem a administração.

## Decisão
🟢 Rota pública que valida e registra um arquivo JSON por pedido; fila em série em memória; fases marcadas, críticas ou não; teto de 5 criações em 24 horas. O assistente do painel continua separado.

## Motivo (nos comentários do código)
- 🟢 Fila em série: dois pedidos ao mesmo tempo pegariam a mesma porta e disputariam o arquivo do túnel.
- 🟢 Fases: reprocessar continua de onde parou.
- 🟢 Conversão refeita no servidor: a rota é pública.
- 🟢 Teto e limite por IP: o painel tem acesso ao Docker.

## Consequências
- 🟢 Sem aprovação humana, texto de desconhecidos chega à configuração e à página (ADR 0014).
- 🟢 Falha não crítica deixa o pedido `pronto` e sem como reprocessar (CA-03).
- 🟢 O endereço escolhido não considera as rotas que já existem no túnel (CA-02).
- 🟢 O assistente não usa a fila.
