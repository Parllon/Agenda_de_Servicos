# Cadastro automático

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: nenhum pedido foi enviado.
> Códigos `RN` e `D`: `../domain.md`. Códigos `CA`, `PC`, `ME`, `AG`: `../code-analysis.md`. Máquinas de estado: `../state-machines.md` §3 e §4.

## Visão Geral

🟢 Quem preenche o cadastro no site do SlotMe (`slotme.agendamentos.app.br/cadastro`) recebe um salão pronto, sem que a administração faça nada: configuração, agendas Google, almoço, fotos, containers e endereço. O painel valida o pedido, registra-o num arquivo e cria tudo numa fila, uma fase por vez. Existe também um **assistente** para a administração criar um salão pelo navegador, na rede local.

## Responsabilidades

- 🟢 Receber o pedido do site por uma rota pública e validá-lo com rigor.
- 🟢 Registrar o pedido, impedir duplicidades e limitar o ritmo.
- 🟢 Converter o pedido em ficha e `.env`.
- 🟢 Escolher o endereço (slug) e a porta.
- 🟢 Criar o salão em fases, retomando de onde parou.
- 🟢 Criar as agendas Google e compartilhá-las com o dono, o profissional e a administração.
- 🟢 Informar a situação do pedido ao site.
- 🟢 Dar à administração o assistente de cadastro e a liberação de pedidos.

**Fora desta unit:** o ciclo de vida do salão depois de criado, o Docker e o endereço público (`painel-de-clientes`, `provisionamento-e-deploy`), a série de almoço (`almoco-por-profissional`) e o link `.ics` (`agenda-por-assinatura`).

## Regras de Negócio

### Entrada

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | O pedido chega por `POST /api/pedidos`, rota pública. Corpo de até 4 MB (fotos em base64), 3 pedidos por hora por IP, CORS só do site | RN-45 | 🟢 |
| R-02 | Versões aceitas: 1 e 2. A versão 2 acrescenta cor própria e avisos por WhatsApp. O servidor só **exige** a versão 2 para a cor própria; `avisos_whatsapp` numa versão 1 também é aceito _[Revisão: corrigido]_ | — | 🟢 cor própria · 🟡 intenção sobre os avisos |
| R-03 | Protocolo `SLT-` mais 6 letras maiúsculas ou números, **gerado pelo site** | — | 🟢 |
| R-04 | Exige o aceite do termo do teste e da LGPD | RN-46 | 🟢 |
| R-05 | WhatsApp do dono: `55` + DDD + 9 + 8 dígitos | — | 🟢 |
| R-06 | E-mail do dono e dos profissionais: só Gmail, iCloud, me.com e mac.com, até 120 caracteres | RN-47 | 🟢 |
| R-07 | De 1 a 30 serviços, sem nome repetido; duração de 5 a 600 minutos; preço maior que zero e menor que 100.000 | RN-49 | 🟢 |
| R-08 | De 1 a 10 profissionais, cada um com ao menos um serviço da lista | RN-49 | 🟢 |
| R-09 | A semana tem 7 dias e ao menos um aberto; o fechamento é depois da abertura | — | 🟢 |
| R-10 | O almoço (geral ou por profissional) fica dentro do horário de funcionamento e termina depois de começar | — | 🟢 |
| R-11 | Tema: um dos 8, `auto` ou `custom` (só na versão 2, com cor `#RRGGBB`); perfil entre os 7 | — | 🟢 |
| R-12 | Textos de até 80 caracteres (exceção: "horário diferente" do profissional, até 200), sem caracteres de controle. Observações: até 1000, só com quebra de linha _[Revisão: corrigido]_ | RN-55 | 🟢 |
| R-13 | O nome do negócio **não pode ter `$`**; nos demais campos, "R$ 50" é aceito | RN-55 | 🟢 na `origin/main` (CA-01) |
| R-14 | A conversão é refeita no servidor: nada que o navegador "já converteu" é confiável | — | 🟢 |

### Duplicidade, ritmo e registro

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-15 | Reenviar o mesmo protocolo devolve o que já existe: protocolo, endereço, situação **e a chave de status** | — | 🟢 (CA-06) |
| R-16 | Um pedido por e-mail e por WhatsApp. Só um pedido em `erro` libera os dois | RN-48 | 🟢 |
| R-17 | Até `PEDIDOS_MAX_DIA` (padrão 5) criações em 24 horas; acima disso o pedido fica `aguardando` até a administração liberar | RN-45 | 🟢 |
| R-18 | O registro guarda contato, consentimentos, o pedido sem as fotos, as fases, os avisos, o erro, a chave de status, o fim do teste (30 dias) e o fim do log do Docker | RN-54 | 🟢 |
| R-19 | A resposta é 202 antes do trabalho terminar | — | 🟢 |

### Configuração gerada

| ID | Regra | Conf. |
|---|---|---|
| R-20 | Expediente único: da menor abertura à maior saída entre os dias abertos, em horas cheias (arredonda a abertura para baixo e o fechamento para cima) | 🟢 (CA-04) |
| R-21 | `FOLGAS` são os dias fechados; passo de 30 minutos; janela de 30 dias | 🟢 |
| R-22 | WhatsApp no modo central, com prefixo: o nome do negócio sem `#`, aspas, `\` e `$`, cortado em 25 caracteres | 🟢 |
| R-23 | O telefone do dono vira `telefone` e `whatsapp_contato`; o número de avisos só existe se o site o ativou | 🟢 |
| R-24 | Tema `auto` usa o sugerido pelo site ou `tema_8`; perfil padrão `profissional` | 🟢 |
| R-25 | Horários diferentes por dia, meia hora e "horário diferente" de um profissional **não cabem** no modelo e viram aviso no registro | 🟢 |
| R-26 | O salão nasce com `WEBHOOK_TOKEN`, `AGENDA_ICS_SEGREDO` e `CADASTRO_PROTOCOLO` próprios e com a chave do WAHA do painel | 🟢 |

### Endereço e porta

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-27 | O slug é o nome do negócio sem acentos, só letras e números, até 30 caracteres. Se for curto, junta a cidade; se ainda for curto, `salao` | RN-52 | 🟢 |
| R-28 | É recusado se estiver na lista de reservados (`cadastro`, `slotme`, `www`, `painel`, `api`, `crm`, `admin`, `app`, `waha`, `agendamento`, `mail`…) ou se já existir **pasta** de cliente com esse nome; então recebe um número de 2 a 99 | RN-52 | 🟢 |
| R-29 | ⚠️ **Falha conhecida (CA-02):** só se comparam pastas, e não os endereços do túnel. Um salão antigo cujo endereço é diferente do nome da pasta (como `studiobeleza`) pode ser "recriado" | — | 🟢 |
| R-30 | A porta é a maior em uso mais um, pulando as reservadas do servidor | — | 🟢 |

### Fases

| ID | Regra | Conf. |
|---|---|---|
| R-31 | Ordem: `config`\*, `google`, `almoco`, `fotos`, `docker`\*, `dns`\* (\* crítica) | 🟢 |
| R-32 | A fila é em série e em memória: um pedido por vez, para não repetir porta nem disputar o arquivo do túnel | 🟢 |
| R-33 | Fase concluída fica marcada e é pulada numa nova execução | 🟢 |
| R-34 | Falha crítica interrompe; a não crítica é anotada e a sequência segue | 🟢 |
| R-35 | `pronto` se as três críticas deram certo, **mesmo com falha nas demais** (CA-03); senão `erro` | 🟢 |
| R-36 | Se `google` ou `fotos` dão certo depois de o Docker já ter rodado, a marca do Docker é apagada para o seed rodar de novo | 🟢 |
| R-37 | O reinício do túnel é a última coisa e não espera resposta | 🟢 |
| R-38 | Ao subir, o painel retoma pedidos `recebido` e `provisionando` | 🟢 |
| R-39 | A administração libera ou reprocessa um pedido; a rota recusa `provisionando` e `pronto` | 🟢 |

### Agendas Google

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-40 | Exige `email_dono`. Cria uma agenda por profissional sem `calendar_id`, chamada `<negócio> — <profissional>`, no fuso de São Paulo | RN-39 | 🟢 |
| R-41 | Compartilha com o dono, com o profissional (se informou e-mail) e com `AGENDAS_ADMIN_EMAIL`, sempre com permissão de **edição**, nunca de propriedade | RN-40 | 🟢 |
| R-42 | Para no primeiro erro e informa o que foi criado, o que já existia e o que não foi tentado. Repete até 3 vezes em 403 e 429 | — | 🟢 |
| R-43 | Falha ao compartilhar com a administração só vai para o log e não impede a criação | — | 🟢 |
| R-44 | O script `compartilhar-admin.js` dá edição à administração em agendas já existentes, **menos** nas principais de alguém e nas que têm outro dono. Aceita `--simular` | — | 🟢 |
| R-45 | Excluir o salão não apaga as agendas | RN-41 | 🟢 |

### Status e fotos

| ID | Regra | Conf. |
|---|---|---|
| R-46 | O status público devolve situação e endereço; com a chave certa **e** pedido `pronto`, também o link da agenda do dono | 🟢 |
| R-47 | Só JPEG em `data:`, com assinatura conferida, de 100 bytes a 600 KB. Foto inválida vira aviso, não erro | 🟢 |
| R-48 | As fotos esperam em `painel/pedidos/fotos/` até o salão existir e são apagadas depois de copiadas | 🟢 |

### Assistente de cadastro (rede local)

| ID | Regra | Conf. |
|---|---|---|
| R-49 | Segue seis passos (negócio, visual, profissionais, WhatsApp, horários, revisão) e chama, em sequência: criar, gravar, agendas, aplicar e Cloudflare | 🟢 |
| R-50 | **Não** usa a fila do cadastro automático | 🟢 |
| R-51 | Mostra sucesso sem saber: o `aplicar` responde antes de terminar, a rota do Cloudflare devolve `reload: true` fixo e há uma espera fixa de 15 segundos (CA-08) | 🟢 |
| R-52 | Grava fichas incompletas: sem `telefone`, com `whatsapp_contato` vazio e `subject_email` igual ao ID da agenda (CA-09) | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Validar o pedido | Must | R-02 a R-13 | 🟢 |
| RF-02 | Registrar o pedido e responder 202 | Must | arquivo criado com a chave de status | 🟢 |
| RF-03 | Impedir duplicidade e reenvio | Must | R-15, R-16 | 🟢 |
| RF-04 | Limitar o ritmo | Must | R-01, R-17 | 🟢 |
| RF-05 | Converter em ficha e `.env` | Must | R-20 a R-26 | 🟢 |
| RF-06 | Escolher slug e porta | Must | R-27 a R-30 | 🟢 |
| RF-07 | Criar o salão em fases e retomar | Must | R-31 a R-38 | 🟢 |
| RF-08 | Criar e compartilhar agendas | Must | R-40 a R-43 | 🟢 |
| RF-09 | Guardar fotos e copiá-las | Could | R-47, R-48 | 🟢 |
| RF-10 | Informar a situação ao site | Must | R-46 | 🟢 |
| RF-11 | Listar, liberar e reprocessar pedidos | Should | R-39 | 🟢 |
| RF-12 | Dar acesso à administração nas agendas existentes | Could | R-44 | 🟢 |
| RF-13 | Assistente de cadastro na rede local | Should | R-49 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | é a única rota pública que escreve num painel com acesso ao Docker: validação estrita, limites e teto diário | `painel/server.js`, comentário da rota; `painel/lib/pedido.js` | 🟢 |
| Segurança | caracteres de controle recusados; `\r` e `\n` e `$` removidos ao gravar o `.env` | `pedido.js`, `env.js` | 🟢 |
| Segurança | chave de status comparada em tempo constante | `mesmaChave` | 🟢 |
| Disponibilidade | gravação do pedido em arquivo temporário e renomeação | `pedidos-store.js`, `gravar` | 🟢 |
| Disponibilidade | retomada ao reiniciar | `painel/server.js`, `listen` | 🟢 |
| Disponibilidade | até 3 tentativas com espera de 2 s e 4 s nas agendas | `agendas.js`, `comRetry` | 🟢 |
| Escalabilidade | um pedido por vez; sem limite para pedidos `aguardando` | `provisionar.js` | 🟢 |
| Privacidade | o registro guarda nome, e-mail e WhatsApp sem prazo de descarte (CA-13) | `pedidos-store.js` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: cadastro completo
  Dado um pedido válido da versão 2, com um profissional e um serviço
  Quando o site envia POST /api/pedidos
  Então recebe 202 com protocolo, endereço, situação "recebido" e a chave
  E um arquivo de pedido é criado
  E, ao fim das fases, a situação passa a "pronto"

Cenário: nome do negócio com cifrão
  Quando o pedido tem "R$ Studio" como nome do negócio
  Então recebe 400 "O nome do negócio não pode ter o símbolo $."

Cenário: e-mail de outro provedor
  Quando o e-mail do dono é de "@outlook.com"
  Então recebe 400 "Use um e-mail do Gmail ou do iCloud."

Cenário: texto com quebra de linha
  Quando o nome do negócio tem uma quebra de linha
  Então recebe 400 "Caracteres inválidos em: nome do negócio."

Cenário: reenvio do mesmo protocolo
  Dado um protocolo já registrado
  Quando o site reenvia o pedido
  Então recebe 200 com os dados existentes

Cenário: e-mail já cadastrado
  Dado um pedido ativo com o mesmo e-mail
  Quando chega outro pedido, com outro protocolo
  Então recebe 409 com o código "duplicado"

Cenário: teto diário
  Dado 5 pedidos criados nas últimas 24 horas
  Quando chega o sexto
  Então ele é registrado como "aguardando" e não entra na fila

Cenário: liberar pedido
  Dado um pedido "aguardando"
  Quando a administração chama reprocessar
  Então ele passa a "recebido" e entra na fila

Cenário: falha em fase não crítica
  Dado que a criação de agendas falha
  Quando o pedido termina
  Então a situação é "pronto" e a fase "google" fica "falhou"
  E reprocessar é recusado com "pedido já concluído"

Cenário: falha em fase crítica
  Dado que o Docker falha
  Então a situação é "erro" e o DNS não é tentado

Cenário: endereço já usado
  Dado uma pasta "studio" existente
  Quando chega um negócio chamado "Studio"
  Então o endereço é "studio2"

Cenário: painel reiniciado no meio
  Dado um pedido "provisionando"
  Quando o painel sobe
  Então o pedido volta à fila e pula as fases concluídas

Cenário: link da agenda no status
  Dado um pedido "pronto"
  Quando o site consulta o status com a chave certa
  Então a resposta inclui o link da agenda do dono
  E sem a chave, não inclui
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-08, RF-10 | Must | é o caminho de entrada de salões novos |
| RF-11, RF-13 | Should | a administração precisa deles para resolver exceções |
| RF-09, RF-12 | Could | opcionais |

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| CA-01 | `$` no nome expandido pelo Docker Compose | Crítica, **corrigida** na `origin/main` |
| CA-05 | texto do cadastro sem escape na página | Alta, **corrigida** na `origin/main` |
| CA-02 | endereço de um salão existente pode ser reaproveitado | Alta |
| CA-03 | `pronto` com fase falha não pode ser reprocessado | Alta |
| CA-04 | horários por dia abrem o salão quando está fechado | Alta |
| CA-06 | repetir o protocolo devolve a chave do link da agenda | Média |
| CA-07 | não se confirma a posse do e-mail nem do WhatsApp | Média |
| CA-08, CA-09 | o assistente mostra sucesso sem saber e cria fichas incompletas | Média |
| CA-10 | `pronto` é declarado antes de o túnel reiniciar | Média |
| CA-11 a CA-14 | sobras ao repetir; série de almoço órfã; teste sem aplicação, sem descarte; resposta 409 revela cadastro | Baixa |
| ME-01, ME-02 | avisos do pedido e pedidos com erro não aparecem em tela nem em alerta | Média |
| PC-03, PC-08 | excluir salão deixa endereço e registro | Alta e Média |
| AG-02 | o protocolo dá acesso à agenda | Média |

## Desejado, ainda não implementado

| ID | Efeito nesta unit |
|---|---|
| D-04 | a cobrança automática exige guardar plano e situação de pagamento no pedido; hoje só existe `trial_ate` |
| D-05 | o dono alterar o próprio salão pediria identidade além do protocolo e da chave de status |

## Lacunas

- 🔴 Se há pedidos `pronto` com fases `falhou` (CA-03).
- 🔴 Quais endereços existem no túnel do servidor, que tem mais salões que o repositório (CA-02).
- 🔴 Como o site gera o protocolo (código em outro repositório).
- 🔴 **Um dono com mais de um salão (L-07):** o bloqueio de e-mail e WhatsApp repetidos é proposital? Sugestão do Reversa: manter o bloqueio enquanto o salão existir, liberar ao excluí-lo, e criar o segundo salão pelo painel (o assistente não faz essa checagem). Depende da sua decisão.

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `painel/lib/pedido.js` | `validarPedido`, `escolherSlug`, `paraConfig`, `slugBase` | 🟢 |
| `painel/lib/pedidos-store.js` | `ler`, `gravar`, `listar`, `novo`, `duplicado`, `provisionadosUltimas24h` | 🟢; sem teste |
| `painel/lib/provisionar.js` | `guardarFotos`, `enfileirar`, fases | 🟢; sem teste |
| `painel/lib/agendas.js` | `criarAgendasDoCliente`, `compartilhar`, `comRetry`, `emailAdmin` | 🟢; sem teste |
| `painel/compartilhar-admin.js` | script | 🟢 |
| `painel/server.js` | `POST /api/pedidos`, `GET /api/pedidos/:protocolo/status`, `GET /api/pedidos`, `POST …/reprocessar`, retomada ao subir | 🟢 |
| `painel/lib/criar.js`, `clientes.js`, `env.js`, `cloudflare.js`, `aplicar.js` | usados pelas fases | 🟢 |
| `painel/public/cadastro.html`, `cadastro.js`, `cadastro.css` | assistente | 🟢 `cadastro.js` |
| `painel/__tests__/seguranca.test.js`, `acesso.test.js`, `pausas.test.js` | testes parciais | 🟢 |
