# Agendamento online — Tarefas de implementação

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Sequência para **reconstruir** a unit a partir do legado (`origin/main`). Não é a lista de correções.

## Pré-requisitos

- [ ] Node.js 22, Express e `better-sqlite3`
- [ ] Credencial de conta de serviço do Google e ao menos uma agenda compartilhada com ela
- [ ] Ficha `dados.json` e as variáveis da seção Configuração de `design.md`
- [ ] Pontos de integração das units de WhatsApp, avisos e personalização, ainda que simulados

## Tarefas

- [ ] T-01, Criar as tabelas `profissionais`, `servicos`, `agendamentos` e `eventos`, em modo WAL, com os índices e as migrações que acrescentam colunas sem apagar dados
  - Origem no legado: `app/db.js`
  - Critério de pronto: um banco antigo e um vazio terminam com o mesmo esquema
  - Confiança: 🟢

- [ ] T-02, Carga da ficha: validar o arquivo, substituir profissionais e serviços e preservar agendamentos e eventos
  - Origem no legado: `app/seed.js`
  - Critério de pronto: rodar duas vezes dá o mesmo resultado; ficha sem profissionais encerra com erro
  - Confiança: 🟢. Decidir antes: transação (MA-06) e ID estável (MA-07)

- [ ] T-03, Função pura de geração de horários
  - Origem no legado: `app/utils.js`, `gerarSlotsDoDia`
  - Critério de pronto: os cenários de `slots.test.js` passam
  - Confiança: 🟢. Decidir antes: recusar passo menor que 1 (MA-10)

- [ ] T-04, Cliente do Google com credencial de conta de serviço, reaproveitado
  - Origem no legado: `app/google.js`
  - Critério de pronto: uma consulta `freeBusy` real responde para a agenda de teste
  - Confiança: 🟢

- [ ] T-05, Configuração por ambiente e ficha, com os padrões e a precedência da ficha sobre o `.env`
  - Origem no legado: `app/server.js`, início do arquivo
  - Critério de pronto: cada variável muda o comportamento descrito em `design.md`
  - Confiança: 🟢

- [ ] T-06, Rotas `/profissionais` e `/servicos`
  - Origem no legado: `app/server.js`
  - Critério de pronto: `calendar_id` e `telegram_chat_id` nunca aparecem nas respostas
  - Confiança: 🟢

- [ ] T-07, Rota `/horarios-disponiveis`, com as verificações na ordem de `design.md`
  - Origem no legado: `app/server.js`
  - Critério de pronto: janela, folga e bloqueio devolvem 200 com os três motivos
  - Confiança: 🟢. Decidir antes: usar o deslocamento no intervalo da consulta (MA-05) e ler `errors` do `freeBusy` (MA-04)

- [ ] T-08, Rota `/dias-disponiveis`, com uma única consulta para o período
  - Origem no legado: `app/server.js`
  - Critério de pronto: o resultado coincide com o da T-07 aplicada dia a dia
  - Confiança: 🟢 código / 🟡 a coincidência não tem teste e pode falhar com MA-05

- [ ] T-09, `POST /agendamento`: validações na ordem de `design.md`
  - Origem no legado: `app/server.js`
  - Critério de pronto: cada falha devolve o status e a mensagem do `contracts.md`
  - Confiança: 🟢. **Decisão obrigatória:** MA-02 (conferir serviço, preço, fim, expediente, folga e grade no servidor)

- [ ] T-10, `POST /agendamento`: efeitos, com cópia central tolerante a falha e envios sem espera
  - Origem no legado: `app/server.js`
  - Critério de pronto: falha na cópia, no WhatsApp ou no aviso mantém o 201
  - Confiança: 🟢. Decidir antes: concorrência (MA-03) e evento órfão (MA-08)

- [ ] T-11, Limites por IP, limite de corpo, cabeçalhos e CORS
  - Origem no legado: `app/server.js`
  - Critério de pronto: a 6ª marcação em 15 minutos recebe 429
  - Confiança: 🟢. Decidir antes: se CORS vazio deve continuar liberando tudo

- [ ] T-12, `POST /evento` com lista fechada de tipos
  - Origem no legado: `app/server.js`
  - Critério de pronto: tipo desconhecido recebe 400; falha de banco recebe 200
  - Confiança: 🟢

- [ ] T-13, Página: estado, 5 passos, navegação e funil
  - Origem no legado: `app/public/index.html`, `app.js`
  - Critério de pronto: não se avança com passo incompleto; as abas só voltam
  - Confiança: 🟢 `app.js` / 🟡 `index.html`

- [ ] T-14, Página: calendário e lista de horários
  - Origem no legado: `app/public/app.js`, `carregarDiasDisponiveis`, `renderCalendario`, `carregarHorarios`
  - Critério de pronto: dia sem vaga não é clicável
  - Confiança: 🟢. Decidir antes: tratar resposta de erro (IN-02, IN-03), descartar resposta atrasada (IN-04) e usar a janela do servidor (MA-09)

- [ ] T-15, Página: validações, resumo, confirmação e sucesso, com todo texto variável escapado
  - Origem no legado: `app/public/app.js`, funções de validação, `montarResumo`, `confirmar`, `esc`
  - Critério de pronto: um serviço chamado `<img src=x onerror=...>` aparece como texto
  - Confiança: 🟢 na `origin/main`. Decidir antes: o texto de sucesso (IN-05)

- [ ] T-16, Modo de até dois serviços
  - Origem no legado: `app/public/app.js`, `servicoEfetivo`, `alternarServico`
  - Critério de pronto: nome, duração e preço enviados são a combinação dos dois
  - Confiança: 🟢. Se a T-09 passar a conferir o serviço, o servidor precisa receber os **dois** serviços separados 🟡

## Tarefas de Teste

Já existem no legado 🟢:

- [ ] TT-01, grade: quantidade de horários, fim do expediente, formato, fim = início + duração
- [ ] TT-02, colisão com um e com dois eventos
- [ ] TT-03, antecedência, dia já encerrado e antecedência zero
- [ ] TT-04, listagens e validações básicas
- [ ] TT-05, marcação com sucesso: 201, linha no banco e agenda correta
- [ ] TT-06, conflito 409

Não existem no legado 🟢:

- [ ] TT-07, folga, bloqueio do dia atual e fim da janela
- [ ] TT-08, `/dias-disponiveis`
- [ ] TT-09, agenda central, inclusive a falha da cópia
- [ ] TT-10, seed e `/evento`
- [ ] TT-11, limites por IP (os testes atuais os desligam)
- [ ] TT-12, fluxo da página num navegador

🟢 Há ainda os testes de escape da `origin/main` (`xss-pagina.test.js`, `xss-navegador.test.js`), ligados também a `personalizacao-por-cliente`.

## Tarefas de Migração de Dados

- [ ] TM-01, Manter os `id` dos profissionais: `agendamentos.profissional_id` e os links `.ics` dependem deles
- [ ] TM-02, Preservar `google_event_id` e `google_event_id_central`, usados no cancelamento
- [ ] TM-03, Preservar `lembrete_enviado` e `lembrete_vespera_enviado`, para não reenviar

## Ordem Sugerida

1. T-01 a T-05: base sem rede, com testes da função pura.
2. T-06 a T-08: consultas; já dá para ver horários.
3. T-09 a T-12: marcação. As decisões de MA-02 e MA-03 vêm **antes**.
4. T-13 a T-16: página. T-16 depende da decisão da T-09.

## Lacunas Pendentes (🔴)

- Como o servidor real responde ao `freeBusy` sem acesso (afeta a T-07).
- Se a página precisa de aviso de privacidade (afeta a T-13).
