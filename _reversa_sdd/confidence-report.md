# Relatório de Confiança — SlotMe (Agenda_de_Servicos)

> Gerado pelo Revisor em 2026-12-01 (atualizado após as respostas 10 a 15) · nível de documentação: **completo**
> Base das specs: `origin/main` (`9bff85b`). Revisão cruzada com outra engine (Codex): **não realizada** (plugin indisponível nesta sessão).

---

## Resumo Geral

Contagem dos marcadores 🟢/🟡/🔴 nas pastas das 10 funcionalidades (`requirements`, `design`, `contracts`, `tasks`).

| Nível | Quantidade | Percentual |
|-------|-----------|------------|
| 🟢 CONFIRMADO | 1298 | 86,8% |
| 🟡 INFERIDO   | 104 | 7,0% |
| 🔴 LACUNA     | 93 | 6,2% |
| **Total**     | **1495** | 100% |

**Confiança geral: 90,3%** (🟢 + metade dos 🟡).

> O número é aproximado: a contagem inclui as linhas de legenda do cabeçalho de cada arquivo e os 🟢/🔴 que aparecem em tabelas de falhas conhecidas. Serve para comparar as specs entre si, e não como medida exata.

---

## Por Spec

| Spec | 🟢 | 🟡 | 🔴 | Confiança |
|------|----|----|-----|-----------|
| `agendamento-online` | 121 | 16 | 9 | 88% |
| `lembretes-e-respostas-whatsapp` | 157 | 9 | 15 | 89% |
| `avisos-a-gestao` | 80 | 9 | 6 | 89% |
| `agenda-por-assinatura` | 118 | 8 | 9 | 90% |
| `personalizacao-por-cliente` | 107 | 10 | 8 | 90% |
| `cadastro-automatico` | 161 | 11 | 11 | 91% |
| `painel-de-clientes` | 169 | 10 | 10 | 92% |
| `almoco-por-profissional` | 104 | 8 | 7 | 91% |
| `metricas-de-funil` | 139 | 9 | 8 | 92% |
| `provisionamento-e-deploy` | 142 | 14 | 10 | 90% |

---

## Como a revisão foi feita

1. **Conferência contra o código**, por amostragem dirigida às regras de maior risco (cerca de 90 afirmações 🟢 conferidas contra o código):
   - `agendamento-online`: limites de taxa, limite do corpo, `trust proxy`, mensagens 400/409, `permitir_dois_servicos`.
   - `lembretes-e-respostas-whatsapp`: `cron-lembretes.js` inteiro (R-09 a R-16), `pendentes.js`, pausas e lotes de `whatsapp.js` (R-03, R-04, R-14), tempos do distribuidor (R-43), o webhook inteiro de `app/server.js` (R-24 a R-36) e a detecção da mensagem do dono (R-27).
   - `cadastro-automatico`: `pedido.js` inteiro (R-02 a R-14, R-20 a R-28) e `provisionar.js` inteiro (R-31 a R-37, R-47, R-48), lidos na `origin/main`.
   - `metricas-de-funil`: coletor e lista de tipos (R-01 a R-11, 15 tipos, limite de 300/min).
   - `almoco-por-profissional`: `pausas.js` inteiro (R-01 a R-25).
2. **Revisão cruzada entre unidades:** respostas do dono do produto (D-01 a D-06, L-01 a L-09) já estão refletidas em `domain.md` e nos `requirements.md` de LR, AO e CA; as correções CA-01 e CA-05 aparecem como "corrigidas na `origin/main`" em 6 arquivos, sem nenhum que ainda as dê como abertas. As user stories não foram relidas nesta passada.
3. **Matrizes:** `code-spec-matrix.md`: todo arquivo versionado na `origin/main` (exceto os `package-lock.json`) aparece nela. O total declarado (99) difere em 1 do que o Git lista (98); é só de contagem. `spec-impact-matrix.md` não foi conferida nesta passada.

**Resultado:** nenhuma regra 🟢 estava errada. Foram encontradas 3 imprecisões, todas corrigidas, e 1 divergência interna já resolvida.

---

## Reclassificações e correções

| De | Para | Afirmação | Evidência |
|----|------|-----------|-----------|
| 🟢 | 🟢 (corrigida) | CA R-12: "textos de até 80 caracteres" — o campo "horário diferente" do profissional aceita até 200 | `painel/lib/pedido.js`, `texto(pr.horario_diferente, ..., { max: 200 })` |
| 🟢 | 🟢 cor própria · 🟡 avisos | CA R-02: "a versão 2 acrescenta ... avisos por WhatsApp" — o servidor só exige a versão 2 para a cor própria; `avisos_whatsapp` numa versão 1 passa | `painel/lib/pedido.js`, bloco `vis.tema === 'custom'` e bloco `avisos_whatsapp` |
| 🟢 | 🟢 (completada) | LR R-33: faltava o caso do agendamento sem `google_event_id`, cancelado só no banco | `app/server.js:846-854` (`liberarAgenda`) |
| 🔴 | 🟢 | PD e MF: não há cópia de segurança, e nenhuma restauração foi testada | resposta do dono (pergunta 10), 2026-12-01 |
| 🔴 | 🟡 | PD: números de reserva do WhatsApp não estão conectados; troca = reconectar sessão do WAHA | resposta do dono (pergunta 11) |
| 🔴 | 🟢 | AG: os salões usam só WhatsApp nos avisos; o Telegram está sem uso | resposta do dono (pergunta 12) |
| 🟡 | 🟢 | LR: prazo para cancelar de 2 horas, igual para todos (D-06, decidido, ainda não implementado) | resposta do dono (pergunta 15) |
| 🟡 | ✅ resolvida | AL: divergência com `code-analysis.md` §7.6 sobre "recria a série" | já corrigido em `code-analysis.md:911` |

Origem das correções: `[Revisão Reversa]`.

---

## Lacunas Pendentes 🔴

Nenhuma é falha de leitura do código: todas dependem de **fatos do servidor** (Zima), de **outro repositório** (o site) ou de **decisão do dono**. Lista completa em `gaps.md`. Das 6 perguntas da revisão, 4 foram respondidas (10, 11, 12, 15); a 13 ("não sei") e a 14 (a resposta não tratava de pedidos com fase `falhou`) seguem abertas.

- **Servidor:** versão do Compose (PD), `cloudflared` em container ou serviço (PD, PL), endereços do túnel (CA-02), cópias dos scripts na raiz (PD), fuso dos containers (LR). _(O backup deixou de ser dúvida: confirmado que não existe.)_
- **Uso real:** eventos de landing page nos salões (MF), salões com ficha salva pela tela que perdeu campos (PL, PC), pedidos `pronto` com fase `falhou` (CA).
- **Decisão do dono:** um dono com dois salões (L-07), o que fazer com evento apagado ou movido (D-01), se o prazo de 2 horas vale também para o `2` (D-06).
- **Comportamento do Google:** primeira ocorrência da série de almoço num dia fechado; efeito do `patch` em ocorrências passadas (AL); resposta do `freeBusy` sem acesso (AO).

---

## Recomendações

- [ ] **Alinhar a branch com a `main`.** Os arquivos de produto da `instala-reversa` ainda não trazem CA-01 e CA-05 (12 arquivos de diferença). As specs descrevem a `main`; antes de usar as specs como base de reconstrução, fazer o merge de `origin/main`.
- [ ] **Prioridade de teste:** `avisos-a-gestao` e `provisionamento-e-deploy` não têm teste nenhum; `painel-de-clientes` e `cadastro-automatico` não testam as partes que tocam Docker, Cloudflare e agendas. É o maior risco de regressão.
- [ ] **Backups (agora confirmado: não existem):** nenhuma cópia de `banco_dados/` nem de `metricas.db`, e nenhuma restauração testada. É o risco operacional mais caro e a primeira tarefa a fazer (T-15 em `provisionamento-e-deploy`).
- [ ] **Telas (HTML/CSS):** 8 arquivos estão descritos pelo comportamento, e não pelo visual. Para reconstruir o visual, rodar o `reversa-visor` com as páginas abertas.
- [ ] **Implementar D-06 (prazo de 2 horas para cancelar):** decidido, mas não implementado. O dono achava que já existia; hoje o cliente cancela até o fim do atendimento.

---

## Revisão Cruzada

- Engine externa consultada: nenhuma (plugin do Codex indisponível)
- Apontamentos recebidos: 0
- Aceitos: 0 | Rejeitados: 0 | Pendentes: 0

---

## Limites desta revisão

- Foi conferida uma **amostra dirigida** (as regras mais arriscadas), e não todas as 1294 afirmações 🟢. Os arquivos não conferidos nesta passada são principalmente `painel-de-clientes` (`clientes.js`, `aplicar.js`, `pausar.js`, `deletar.js`, `cloudflare.js`), `agenda-por-assinatura` (`agenda-ics.js`), `personalizacao-por-cliente` (`temas.js`) e `avisos-a-gestao` (`telegram.js`). Eles seguem com a confiança que o Redator atribuiu.
- Análise estática: nada foi executado, e nada do servidor foi consultado.
