# Painel de clientes

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: o painel não foi aberto e nenhum comando Docker ou Cloudflare foi executado.
> Neste documento, "cliente" é o **salão**. Códigos `RN` e `D`: `../domain.md`. Códigos `PC`, `IF`: `../code-analysis.md`.

## Visão Geral

🟢 Painel de administração, só na rede local, protegido por uma senha única. A administração do SlotMe lista os salões, cria e edita a ficha e o `.env`, aplica as mudanças nos containers, pausa, exclui, publica o endereço e copia os links da agenda por assinatura. O painel tem acesso total ao Docker do servidor.

## Responsabilidades

- 🟢 Separar o que a internet pode alcançar do que só a rede local alcança.
- 🟢 Autenticar a administração.
- 🟢 Listar, ler, validar e gravar a ficha (`dados.json`) e as chaves editáveis do `.env`.
- 🟢 Criar a pasta de um salão novo, com segredos próprios.
- 🟢 Aplicar, pausar, reativar e excluir pelo Docker.
- 🟢 Escolher portas livres.
- 🟢 Publicar o endereço: DNS e rota do túnel.
- 🟢 Mostrar os links da agenda por assinatura.
- 🟢 Garantir a senha do webhook em todos os salões.

**Fora desta unit:** a criação automática a partir do site (`cadastro-automatico`), a série de almoço (`almoco-por-profissional`), as métricas (`metricas-de-funil`) e os arquivos de infraestrutura (`provisionamento-e-deploy`).

## Regras de Negócio

### Acesso

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Pela internet passam só `POST /api/pedidos`, `GET /api/pedidos/:protocolo/status` e `POST /api/evento` (com os `OPTIONS`). O resto responde **404**, e não 403 | — | 🟢 |
| R-02 | Um pedido é "da rede local" se não tiver `cf-ray` nem `cf-connecting-ip` **e** o `Host` for `localhost`, `[::1]`, um `.local`, um IPv4 privado ou um nome de `PAINEL_HOSTS_ADMIN` | — | 🟢 |
| R-03 | O filtro roda antes de qualquer rota e **não** usa `req.hostname`, que aceitaria um cabeçalho enviado pelo visitante | — | 🟢 |
| R-04 | O login é uma senha única (`PAINEL_SENHA`). Sem ela, o login é recusado. Cinco erros em 15 minutos bloqueiam novas tentativas | — | 🟢 |
| R-05 | O cookie de sessão é assinado, `httpOnly`, `sameSite: strict`, **sem** `secure`, com valor fixo `ok` e validade de 8 horas | — | 🟢 |
| R-06 | Toda rota de administração exige o cookie | — | 🟢 |

### Ficha e `.env`

| ID | Regra | Conf. |
|---|---|---|
| R-07 | A lista mostra toda pasta de `clientes/`, menos `_template`. Erro de leitura aparece no cartão | 🟢 |
| R-08 | Ler devolve a ficha inteira e **só** as chaves de `ENV_EDITAVEIS` | 🟢 |
| R-09 | Validar exige: nome do negócio, ao menos um profissional com nome e um serviço, almoço em `HH:MM` com fim depois do início, tema da lista (ou `custom` com cor `#RRGGBB`), perfil da lista e porta livre e não reservada | 🟢 |
| R-10 | Normalizar renumera os profissionais pela **posição** (1, 2, 3…) e converte duração e valor em número (0 se inválidos) | 🟢 |
| R-11 | Gravar substitui o `dados.json` pelo objeto recebido, **sem mesclar** | 🟢 |
| R-12 | Gravar o `.env` altera só as chaves editáveis **não vazias**; comentários são preservados e chave nova vai ao fim | 🟢 |
| R-13 | Antes de gravar no `.env`, `\r`, `\n` e `$` são removidos do valor | 🟢 na `origin/main` |
| R-14 | Chaves editáveis: porta, tema, perfil, expediente, folgas, passo, janela, antecedência do lembrete, hora da véspera, instâncias, modo e prefixo do WhatsApp, `CORS_ORIGIN` e `LANDING_URL` | 🟢 |
| R-15 | ⚠️ **Falha conhecida (PC-01, NO-03):** a tela remonta a ficha só com o que mostra. Ao salvar somem `email_dono`, `rede_social`, `og_imagem`, o `email` de cada profissional e qualquer chave extra | 🟢 |
| R-16 | ⚠️ **Falha conhecida (PC-02):** a tela mostra as mensagens com uma variação por linha e, ao salvar, trata **cada linha como uma variação**. Uma mensagem de várias linhas vira pedaços soltos. Só os 6 tipos de cliente aparecem: as boas-vindas personalizadas se perdem | 🟢 |
| R-17 | ⚠️ A tela nunca envia o `id` do profissional; por R-10, o ID é sempre a posição. Remover ou reordenar muda os IDs (MA-07, AG-01) | 🟢 |
| R-18 | ⚠️ `BLOQUEAR_DIA_ATUAL` aparece na tela, mas não está entre as chaves editáveis: a escolha é ignorada (PC-04) | 🟢 |
| R-19 | ⚠️ Campo vazio no `.env` não pode ser gravado: não dá para esvaziar `FOLGAS`, o rótulo, a instância de avisos, o CORS nem o endereço (PC-05) | 🟢 |
| R-20 | Salvar a ficha também sincroniza o almoço na agenda Google; falha vira aviso, não erro | 🟢 |

### Criar e aplicar

| ID | Regra | Conf. |
|---|---|---|
| R-21 | Criar valida slug, porta, tema, perfil, existência da pasta, porta em uso e molde. **Nada é criado se algo falhar** | 🟢 |
| R-22 | O slug aceita letras, números, ponto, hífen e `_`, sem espaços nem barras. Ponto e `_` quebram o DNS (PC-09) | 🟢 |
| R-23 | O salão novo nasce com `WAHA_URL`, `WAHA_API_KEY` e `WAHA_SESSION` do painel, `AGENDA_ICS_SEGREDO` e `WEBHOOK_TOKEN` próprios | 🟢 |
| R-24 | Se o painel não tem `WAHA_API_KEY`, o salão nasce sem WhatsApp e o painel avisa no log | 🟢 |
| R-25 | A próxima porta é a maior em uso mais um, a partir de 8090, pulando as reservadas (jellyfin, painel, CRM, sites do SlotMe e de outros projetos, qBittorrent, sonarr, portainer, prowlarr, scrypted) | 🟢 |
| R-26 | Aplicar executa `docker compose up -d`, `run --rm app node seed.js` e `restart`, na pasta do salão | 🟢 |
| R-27 | O Docker recebe um ambiente com lista **fechada** de variáveis (`PATH`, `HOME`, `DOCKER_HOST`, `DOCKER_CONFIG` e as do Windows), para o Compose não expandir `$VAR` com a senha do painel | 🟢 na `origin/main` |
| R-28 | Salvar a ficha **não** aplica. "Salvar e aplicar" faz as duas coisas | 🟢 |
| R-29 | ⚠️ A rota de aplicar responde "subindo em segundo plano" antes de terminar; a falha só aparece no log do painel. Não há trava contra duas aplicações ao mesmo tempo (PC-10) | 🟢 |
| R-30 | ⚠️ Em "Novo cliente", o modo de WhatsApp proposto é `proprio` e o endereço e o CORS ficam com o valor de exemplo do molde (PC-06) | 🟢 |

### Pausar, reativar e excluir

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-31 | Pausar executa `compose stop` e **preserva** pasta, banco, ficha e fotos. Reativar executa `compose start`, sem recriar nem rodar o seed | — | 🟢 |
| R-32 | A situação é lida do Docker (`inspect` do container `<slug>-app`): rodando, parado ou inexistente. Não depende de arquivo | — | 🟢 |
| R-33 | Excluir executa `compose down --remove-orphans`, registra no log as agendas Google que sobram e apaga a pasta do salão. Segue mesmo se o `down` falhar | RN-41 | 🟢 |
| R-34 | ⚠️ Excluir **não** apaga DNS, rota do túnel nem o registro do pedido, e não faz cópia do banco (PC-03, PC-08) | — | 🟢 |
| R-35 | A tela pede confirmação para pausar e para excluir | — | 🟢 |

### Publicar o endereço

| ID | Regra | Conf. |
|---|---|---|
| R-36 | Cria o CNAME `<slug>.agendamentos.app.br` apontando ao túnel, com proxy, e acrescenta a rota **acima** do `http_status:404` em `cloudflared_config.yml` | 🟢 |
| R-37 | A rota usa o IP fixo `192.168.1.100` e a porta do salão | 🟢 |
| R-38 | O reinício do túnel vem depois da resposta: primeiro `docker restart cloudflared`; se falhar, um container privilegiado copia a configuração do repositório para `/etc/cloudflared/config.yml` e reinicia o serviço | 🟢 |
| R-39 | ⚠️ A rota de publicar não confere se o salão existe e não evita rota repetida; chamá-la duas vezes acrescenta duas entradas iguais 🟡 | 🟢 código / 🟡 efeito |
| R-40 | O endereço público de um salão é achado pela **porta** no arquivo do túnel, preferindo `*.agendamentos.app.br` | 🟢 |

### Senhas e links

| ID | Regra | Conf. |
|---|---|---|
| R-41 | `gerar-tokens-webhook.js` cria o `WEBHOOK_TOKEN` só de quem não tem, nunca troca e não imprime. Sai com erro se alguém continuar sem | 🟢 |
| R-42 | O script manda não recriar os salões antes de a imagem nova do motor existir | 🟢 |
| R-43 | A tela de edição mostra o link do dono e um por profissional, para copiar. Só aparece se o salão tem `AGENDA_ICS_SEGREDO` | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Isolar a administração da internet | Must | R-01 a R-03 | 🟢 |
| RF-02 | Login e sessão | Must | R-04 a R-06 | 🟢 |
| RF-03 | Listar salões com a situação | Must | cartão com nome, slug, porta, tema e estado | 🟢 |
| RF-04 | Ler, validar e gravar a ficha e o `.env` | Must | R-08 a R-14 | 🟢 |
| RF-05 | Criar um salão | Must | R-21 a R-25 | 🟢 |
| RF-06 | Aplicar | Must | R-26, R-27 | 🟢 |
| RF-07 | Pausar e reativar | Should | R-31, R-32 | 🟢 |
| RF-08 | Excluir | Should | R-33 | 🟢 |
| RF-09 | Publicar o endereço | Must | R-36 a R-38 | 🟢 |
| RF-10 | Mostrar links da agenda | Could | R-43 | 🟢 |
| RF-11 | Completar senhas do webhook | Must | R-41 | 🟢 |
| RF-12 | Sincronizar o almoço ao salvar | Should | R-20 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | filtro "fechado por padrão" antes das rotas | `painel/lib/acesso.js` | 🟢 |
| Segurança | limite de 5 erros de login em 15 minutos, sem contar acertos | `painel/server.js` | 🟢 |
| Segurança | cabeçalhos Helmet, sem HSTS e sem `upgrade-insecure-requests`, porque o painel roda em HTTP | `painel/server.js` | 🟢 |
| Segurança | ambiente do Docker com lista fechada | `painel/lib/ambiente-docker.js` | 🟢 |
| Segurança | **sem validação** do slug em quase todas as rotas (PC-09) | `painel/server.js` | 🟢 |
| Disponibilidade | exclusão e aplicação não atômicas; sem cópia do banco | `deletar.js`, `aplicar.js` | 🟢 |
| Operação | o painel precisa ver o projeto no **mesmo caminho** do servidor | `painel/docker-compose.yml` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: administração pela internet
  Dado uma requisição vinda do Cloudflare
  Quando ela pede GET /api/clientes
  Então recebe 404

Cenário: administração pela rede local
  Dado uma requisição para 192.168.1.100:8099 sem cabeçalhos do Cloudflare
  Quando ela pede a tela
  Então a tela abre
  E os dados exigem login

Cenário: Host forjado
  Dado X-Forwarded-Host "localhost" enviado pela internet
  Então a administração continua bloqueada

Cenário: login errado em excesso
  Quando alguém erra a senha 6 vezes em 15 minutos
  Então a sexta tentativa é bloqueada

Cenário: criar salão
  Dado slug "teste1", porta livre, tema válido e uma ficha com um profissional e um serviço
  Quando a administração cria
  Então a pasta nasce com .env, docker-compose.yml, dados.json, banco_dados e fotos
  E o .env tem WEBHOOK_TOKEN e AGENDA_ICS_SEGREDO próprios

Cenário: porta em uso
  Dado a porta 8090 usada por outro salão
  Quando se tenta criar outro na 8090
  Então recebe o erro de porta em uso e nada é criado

Cenário: salvar a ficha pelo painel
  Dado um salão com email_dono preenchido
  Quando a ficha é salva pela tela, sem mexer em nada
  Então email_dono, rede_social, og_imagem e o e-mail dos profissionais desaparecem
  (falha conhecida PC-01)

Cenário: pausar
  Dado um salão no ar
  Quando a administração pausa
  Então os containers param e o banco, a ficha e as fotos continuam

Cenário: excluir
  Quando a administração exclui um salão e confirma
  Então os containers são removidos e a pasta é apagada
  E o endereço no túnel continua publicado

Cenário: senha do webhook
  Dado um salão sem WEBHOOK_TOKEN
  Quando o script roda
  Então ele recebe uma senha
  E os salões que já tinham senha não mudam
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-06, RF-09, RF-11 | Must | sem eles a administração não funciona ou fica exposta |
| RF-07, RF-08, RF-12 | Should | o dia a dia da operação, com alternativa por terminal |
| RF-10 | Could | os links também chegam pelo WhatsApp |

## Falhas conhecidas que afetam a unit

Não são requisitos. Uma reconstrução **não deve** copiá-las sem decisão.

| ID | Resumo | Gravidade |
|---|---|---|
| PC-01, NO-03 | salvar a ficha apaga campos | Alta |
| PC-02 | salvar quebra mensagens de várias linhas | Alta |
| PC-03 | excluir deixa o endereço ativo e ele pode abrir outro salão | Alta |
| AG-01 | IDs renumerados mudam o dono dos links individuais | Alta |
| PC-04 a PC-08 | bloqueio do dia que não grava; campo não esvazia; salão novo mal configurado; quase sem validação; exclusão sem cópia | Média |
| PC-09, PC-10 | só uma rota valida o slug; "Aplicar" não mostra o resultado | Média |
| PC-11 a PC-14 | cookie sem revogação; criação em dois passos; salvar sem aplicar; situação só do `app` | Baixa |
| IF-04 | o painel controla o servidor e recebe pedidos da internet | Média |
| IF-05 | o painel altera um arquivo versionado | Média |

## Desejado, ainda não implementado

| ID | Efeito nesta unit |
|---|---|
| D-04 | o painel é o candidato natural a guardar plano e situação de pagamento; hoje não tem onde |
| D-05 | o dono alterar o próprio salão exigiria sair da rede local e criar identidade para o dono, e **não deve** reaproveitar a senha única |

## Lacunas

- 🔴 Quais salões já foram salvos pela tela e perderam campos ou mensagens (PC-01, PC-02).
- 🔴 Se há rotas ou registros DNS de salões já excluídos no servidor (PC-03).
- 🔴 Se o `cloudflared` roda como container ou como serviço do sistema.
- 🔴 Quem, além da administração, acessa a rede local e o servidor.

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `painel/server.js` | rotas de login, clientes, aplicar, pausar, Cloudflare, links, telas | 🟢 |
| `painel/lib/acesso.js` | `restringirAcessoPublico` | 🟢; com teste |
| `painel/lib/clientes.js` | `listar`, `ler`, `validar`, `normalizarDados`, `gravar`, `proximaPorta`, `portasEmUso` | 🟢; sem teste |
| `painel/lib/env.js` | `parseEnv`, `updateEnv` | 🟢; parcial |
| `painel/lib/criar.js` | `criar` | 🟢; parcial (senha) |
| `painel/lib/aplicar.js`, `pausar.js`, `deletar.js`, `ambiente-docker.js` | comandos do Docker | 🟢; só o ambiente tem teste |
| `painel/lib/cloudflare.js` | `registrarDNS`, `atualizarConfig`, `reloadCloudflared`, `urlPorPorta` | 🟢; sem teste |
| `painel/lib/tokens-webhook.js`, `gerar-tokens-webhook.js` | senhas do webhook | 🟢; com teste |
| `painel/lib/agenda-links.js` | links | ver `agenda-por-assinatura` |
| `painel/public/index.html`, `app.js`, `styles.css` | a tela | 🟢 `app.js` |
| `painel/__tests__/acesso`, `seguranca`, `tokens-webhook`, `tokens-webhook-script`, `ambiente-docker` | testes | 🟢 |
