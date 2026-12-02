# Plano de Exploração — Agenda_de_Servicos

> Criado pelo Reversa em 2026-11-27
> Marque cada tarefa com ✅ quando concluída.
> Você pode editar este plano antes de iniciar: adicione, remova ou reordene tarefas conforme necessário.

---

## Fase 1: Reconhecimento 🔍

- [x] ✅ **Scout** — Mapeamento de estrutura de pastas e tecnologias
- [x] ✅ **Scout** — Análise de dependências e gerenciadores de pacotes
- [x] ✅ **Scout** — Identificação de entry points, CI/CD e configurações

## Decisão de organização das specs 🗂️

> Entre o Scout e o Arqueólogo, o Reversa pergunta como você quer organizar as specs (por módulo, caso de uso, endpoint, híbrida, por features ou customizada). A escolha fica persistida em `.reversa/config.toml` na seção `[specs]` e não será reperguntada em execuções futuras. Para reapresentar o menu, remova manualmente a seção.

## Fase 2: Escavação 🏗️

> O Reversa preenche esta seção com os módulos reais após o Scout concluir o reconhecimento.

- [x] ✅ **Arqueólogo** — Análise do módulo `motor-agendamento`
- [x] ✅ **Arqueólogo** — Análise do módulo `motor-whatsapp`
- [x] ✅ **Arqueólogo** — Análise do módulo `motor-notificacoes`
- [x] ✅ **Arqueólogo** — Análise do módulo `motor-agenda-ics`
- [x] ✅ **Arqueólogo** — Análise do módulo `motor-interface`
- [x] ✅ **Arqueólogo** — Análise do módulo `painel-clientes`
- [x] ✅ **Arqueólogo** — Análise do módulo `painel-cadastro-automatico`
- [x] ✅ **Arqueólogo** — Análise do módulo `painel-metricas`
- [x] ✅ **Arqueólogo** — Análise do módulo `infra-deploy`

## Fase 3: Interpretação 🧠

- [x] ✅ **Detetive** — Arqueologia Git e ADRs retroativos
- [x] ✅ **Detetive** — Regras de negócio implícitas e máquinas de estado
- [x] ✅ **Detetive** — Matriz de permissões (RBAC/ACL)
- [x] ✅ **Arquiteto** — Diagramas C4 (Contexto, Containers, Componentes)
- [x] ✅ **Arquiteto** — ERD completo e integrações externas
- [x] ✅ **Arquiteto** — Spec Impact Matrix

## Fase 4: Geração 📝

- [x] ✅ **Redator** — Specs SDD por componente
- [x] ✅ **Redator** — OpenAPI (se aplicável)
- [x] ✅ **Redator** — User Stories (se aplicável)
- [x] ✅ **Redator** — Code/Spec Matrix

## Fase 5: Revisão ✅

- [x] ✅ **Revisor** — Revisão cruzada de specs (por amostragem contra o código; 3 correções; ver `_reversa_sdd/confidence-report.md`)
- [x] ✅ **Revisor** — Resolução de lacunas com o usuário (respostas 10, 11, 12 e 15 aplicadas; 13 e 14 em aberto, ver `gaps.md`)
- [x] ✅ **Revisor** — Relatório de confiança final (`_reversa_sdd/confidence-report.md`, 90,3%)

---

## Agentes Independentes

> Execute estes agentes quando os recursos estiverem disponíveis — podem rodar em qualquer fase.

- [ ] **Visor** — Análise de interface via screenshots
- [ ] **Data Master** — Análise completa do banco de dados
- [ ] **Design System** — Extração de tokens de design
- [ ] **Tracer** — Análise dinâmica (requer sistema acessível)

---

## Próximo passo

Após o Time de Descoberta concluir e o `_reversa_sdd/` estar populado, você pode disparar um dos fluxos seguintes:

- `/reversa-migrate`: orquestrador do **Time de Migração** (Paradigm Advisor → Curator → Strategist → Designer → Screen Translator → Inspector). Gera as specs do sistema novo. Saída em `_reversa_sdd/migration/` e `_reversa_sdd/screens/`.
- `/reversa-reconstructor`: gera plano bottom-up para reimplementar o software a partir das specs do legado (uma tarefa por sessão).
