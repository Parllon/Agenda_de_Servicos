# ADR 0006 — Enviar com ritmo e texto de gente

- **Situação:** em vigor
- **Datas:** 2026-06-06 (`cd416bc`), 06-13 (`6e55cfd`), 06-24 (`23db4c8`) · registro retroativo

## Contexto
🟢 O sistema usa WhatsApp não oficial.

## Decisão
🟢 Pausa aleatória antes de cada envio, 30 a 120 s entre itens de lote, fila em série e 10 variações de texto por tipo. A tela não espera o envio.

## Motivo
🟢 A documentação chama os valores de "anti-ban" e manda não reduzi-los.

## Consequências
- 🟢 Um lote de 20 lembretes leva perto de 27 minutos (estimativa da escavação, NO-06).
- 🟢 A fila fica em memória e se perde ao recriar o container (WA-04).
- 🟢 Cada processo tem a sua fila; salões diferentes podem enviar ao mesmo tempo pelo mesmo número (WA-05).
- 🟢 O envio sem espera permite que a página prometa uma mensagem que não saiu (IN-05).
