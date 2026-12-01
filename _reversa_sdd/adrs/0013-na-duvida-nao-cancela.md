# ADR 0013 — Webhook fechado por padrão; na dúvida, não cancela

- **Situação:** em vigor
- **Data:** 2026-11-27 (`3f67926`, `77676e7`, `f403f4d`, `713ed78`; PRs #1 e #2), publicada em 11-29
- **Fonte:** `docs/superpowers/specs/2026-11-27-webhook-protegido-e-resposta-ambigua-design.md`

## Contexto
🟢 A busca podia pegar um horário passado; o webhook aceitava qualquer chamada se não houvesse senha; e, com dois horários, `2` ou `3` não dizia qual.

## Decisão
🟢 Só pendentes contam. Sem senha configurada, o salão recusa tudo. Com dois ou mais pendentes, somados os salões, nada é cancelado e o cliente recebe a lista. O salão repete a trava com o próprio banco.

## Alternativas registradas no desenho
- 🟢 O mais próximo vence: descartada, ainda podia cancelar o errado.
- 🟢 Perguntar "A ou B": adiada, exige lembrar a conversa.

## Consequências
- 🟢 Quem tem dois horários não cancela sozinho, mesmo no mesmo dia e salão.
- 🟢 Salão que não responde à consulta fica fora da contagem, para não travar os demais (WA-02).
- 🟢 Salão sem senha recusa as respostas sem avisar o remetente.
- 🟢 Voltar atrás exige cuidado: só trocar a imagem não basta (documentação §8.4).
