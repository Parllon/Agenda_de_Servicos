# Lacunas pendentes — SlotMe

> Gerado pelo Revisor em 2026-12-01, atualizado após as respostas 10 a 15. Reúne os 🔴 que continuam abertos nas 10 funcionalidades.
> Nenhuma é um trecho de código que não deu para ler: são fatos que só o servidor, o Google, o site (outro repositório) ou o dono do produto podem dar.
> Severidade: **crítico** = pode causar perda de dado ou serviço fora do ar · **moderado** = muda uma decisão de projeto · **cosmético** = só completa a documentação.

## Crítico

| Unidade | Lacuna | Por que importa | Quem resolve |
|---|---|---|---|
| PD, MF | **Confirmado: não há cópia de segurança** de `clientes/*/banco_dados/` nem de `metricas.db`, e nenhuma restauração foi testada | Os agendamentos dos salões reais (Bya, Julia, Studio James) só existem nesses arquivos. Deixou de ser dúvida e virou tarefa (T-15) | Parllon, com o Reversa (script de cópia) |
| LR, PD | Roteiro para trocar o número central do WhatsApp. Os números de reserva **não estão conectados**: é preciso reconectar uma sessão do WAHA na hora | Se o número cair, todos os salões perdem confirmação e lembrete até a reconexão | Reversa (roteiro, T-17), testado no `navalha_de_ouro` |
| PL, PC | Quais salões já foram salvos pela tela do painel e perderam campos ou mensagens (PC-01, PC-02) | Perda silenciosa de configuração de salão real | Parllon, comparando `dados.json` |

## Moderado

| Unidade | Lacuna | Quem resolve |
|---|---|---|
| CA | Um dono com mais de um salão: o bloqueio de e-mail e WhatsApp repetidos é proposital? (L-07) | Parllon (decisão) |
| LR | O que fazer com evento apagado ou movido no Google antes de enviar o lembrete (D-01) | Parllon (decisão) |
| LR | O prazo de 2 horas para cancelar (D-06, decidido) vale também para o `2` (remarcar)? | Parllon (decisão) |
| CA | Existem pedidos `pronto` com fases `falhou` (CA-03)? (a resposta 14 não tratou disso) | Parllon, nos arquivos de `painel/pedidos/` |
| CA, PL | Quais endereços existem no túnel do servidor, que tem mais salões que o repositório (CA-02, PC-03) | Parllon, no `cloudflared_config.yml` do Zima |
| PD, PL | O `cloudflared` roda como container ou como serviço do sistema? | Parllon, no Zima |
| PD | Versão do Docker Compose no servidor (resposta 13: "não sei") | Parllon, no Zima |
| AS | Algum salão removeu ou reordenou profissionais depois de entregar links individuais (AG-01)? Quais agendas antigas são pessoais (AG-04)? | Parllon |
| LR | Fuso real dos containers (afeta a janela de 8h a 21h do cron de lembretes) e `WHATSAPP_PROVIDER` nos salões (WA-06) | Parllon, no Zima |
| AL | Como o Google trata a primeira ocorrência quando "hoje" é dia fechado, e se `patch` no início da série apaga ocorrências passadas | Teste real numa agenda de teste (navalha_de_ouro) |
| AO | O que o Google devolve no `freeBusy` de agenda sem acesso (MA-04) | Teste real |
| LR | O WAHA reenvia o evento se o distribuidor estiver fora do ar? | Teste real ou documentação do WAHA |

## Cosmético

| Unidade | Lacuna |
|---|---|
| AO | A página do cliente final precisa de aviso de privacidade? |
| MF | Os sites dos salões enviam eventos de landing page, ou só o `slotme_lp`? Quais números a administração usa hoje para decidir? |
| PC | Combinações de tema e perfil usadas nos salões reais; se alguma cor própria já foi conferida em navegador; quais salões personalizam mensagens |
| AS | Quantos donos e profissionais assinam de fato o calendário |
| LR | Volume diário de lembretes por salão (define o peso de NO-06) |
| CA | Como o site gera o protocolo (código em outro repositório) |
| PD | Cópias dos scripts na raiz do servidor; reação a queda de energia |
| PL | Quem, além da administração, acessa a rede local e o servidor |
| AL | Pedidos em que a fase `almoco` falhou e ficaram `pronto`: não há como reprocessar (é comportamento, e não dúvida; decidir se vira melhoria) |

## Já resolvidas nesta revisão

- ✅ Backup: confirmado que **não existe** (pergunta 10).
- ✅ Avisos: hoje só por WhatsApp; o Telegram está sem uso (pergunta 12). Fica 🟡 só a dúvida sobre bot único ou um por salão, sem urgência.
- ✅ Prazo para cancelar: 2 horas, igual para todos (pergunta 15).
- ✅ Entrega a quem nunca escreveu ao número central (L-08, C-01): o dono respondeu que o número "já é quente e funciona". Fica 🟡 nas specs, por falta de teste registrado.
- ✅ Divergência de `code-analysis.md` §7.6 sobre recriar a série de almoço: já estava corrigida.
