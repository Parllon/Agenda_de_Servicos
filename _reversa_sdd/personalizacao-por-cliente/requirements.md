# Personalização por cliente

> Gerado pelo Reversa Redator. Escala: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA.
> Descreve o sistema **atual** da `origin/main` (`9bff85b`). Análise estática: a página não foi aberta num navegador.
> Neste documento, "cliente" é o **salão**. Códigos `RN` e `D`: `../domain.md`. Códigos `IN`, `DT`: `../code-analysis.md` e `../architecture.md`.

## Visão Geral

🟢 O mesmo código atende vários salões. O que muda de um para outro é só configuração: aparência, vocabulário, nome, textos das mensagens e o que a página oferece. Esta unit descreve **o que cada salão pode personalizar** e **como a personalização chega ao cliente final**.

## Responsabilidades

- 🟢 Escolher o visual: 8 temas prontos ou uma cor própria.
- 🟢 Escolher o vocabulário: 7 perfis (como a interface chama quem atende).
- 🟢 Mostrar a identidade do salão: nome, subtítulo, cidade, foto de cada profissional.
- 🟢 Gerar a página `/link` com a prévia para compartilhamento.
- 🟢 Trocar os textos das mensagens por tipo.
- 🟢 Ligar ou desligar opções do salão, como o modo de dois serviços.
- 🟢 Definir a precedência entre ficha, `.env` e valores padrão.

**Fora desta unit:** a tela do painel que edita a ficha (`painel-de-clientes`), a criação de uma ficha a partir do site (`cadastro-automatico`) e o conteúdo e a regra de cada mensagem (`lembretes-e-respostas-whatsapp`).

## Regras de Negócio

### Visual

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-01 | Há 8 temas (`tema_1` a `tema_8`). Cada um tem 8 cores, 2 fontes e um conjunto de rótulos | RN-56, RN-57 | 🟢 |
| R-02 | Um `TEMA` desconhecido ou ausente cai em `tema_1` | — | 🟢 |
| R-03 | `TEMA=custom` com `negocio.tema_custom.cor_primaria` calcula a paleta; sem a cor, cai em `tema_1` | RN-57 | 🟢 |
| R-04 | Na cor própria, a cor escolhida vira a primária exata. O resto é calculado em HSL: a ênfase escurece 30% no modo claro e ilumina 32% no escuro; as demais cores seguem os fatores de `design.md` | — | 🟢 |
| R-05 | A cor de destaque é opcional; sem ela, usa o dourado `198 160 74` | — | 🟢 |
| R-06 | Na cor própria, as fontes são as do `tema_8` e os rótulos são os do perfil `profissional` | — | 🟢 |
| R-07 | O modo é `claro` ou `escuro`; qualquer outro valor vale `claro` | — | 🟢 |
| R-08 | A cor própria **não confere contraste** (IN-09) | — | 🟢 |
| R-09 | O visual é montado uma vez, ao subir o processo: mudar tema ou cor exige recriar o container | — | 🟢 |

### Vocabulário

| ID | Regra | RN | Conf. |
|---|---|---|---|
| R-10 | Há 7 perfis: `profissional`, `barbeiro`, `terapeuta`, `cabeleireiro`, `designer`, `tatuador`, `especialista` | RN-56 | 🟢 |
| R-11 | Cada perfil define 5 textos: etapa, título, subtítulo do profissional, subtítulo do serviço e rótulo do resumo | — | 🟢 |
| R-12 | Sem perfil válido, valem os rótulos **do tema** | RN-58 | 🟢 |
| R-13 | ⚠️ **Falha conhecida (IN-01):** o rótulo do resumo (passo 5) sai do **tema**, enquanto os outros quatro textos saem do perfil | — | 🟢 |
| R-14 | Os textos dos perfis estão no feminino ("Escolha a profissional"), com variantes por perfil | — | 🟢 |

### Identidade

| ID | Regra | Conf. |
|---|---|---|
| R-15 | Nome, subtítulo e cidade vêm da ficha; depois do `.env` (`NEGOCIO_NOME`, `NEGOCIO_SUBTITULO`, `NEGOCIO_CIDADE`); depois de valores fixos no código: `Bya Marcondes`, `Nail Designer`, `Rio de Janeiro` (DT-14) | 🟢 |
| R-16 | O texto da ficha aparece **como texto** na página e em `/link`, não como HTML (na `origin/main`) | 🟢 |
| R-17 | A foto do profissional é redonda; sem foto, ou se ela não carregar, aparece a inicial do nome | 🟢 |
| R-18 | As fotos ficam na pasta do salão e são servidas em `/fotos`, com cache de 7 dias | 🟢 |
| R-19 | `/link` mostra título, descrição e imagem de prévia do salão e redireciona para o WhatsApp de contato (ou para a página) | 🟢 |
| R-20 | A imagem de prévia só vale se for `http…` ou começar com `/` (nesse caso, é prefixada com `LANDING_URL`) | 🟢 |
| R-21 | O contato do salão é `whatsapp_contato`; se vazio, `telefone` | 🟢 |

### Opções do salão

| ID | Regra | Conf. |
|---|---|---|
| R-22 | `permitir_dois_servicos` libera até dois serviços do mesmo profissional. Só o booleano `true` liga | 🟢 |
| R-23 | Aparece uma dica no passo 2 quando o modo de dois serviços está ligado | 🟢 |

### Mensagens

| ID | Regra | Conf. |
|---|---|---|
| R-24 | A seção `mensagens` da ficha troca, por tipo, o texto padrão. Aceita texto único ou lista | 🟢 |
| R-25 | Lista vazia, ou qualquer outro tipo de valor, mantém o padrão | 🟢 |
| R-26 | A lista do salão substitui a padrão **inteira**; chave desconhecida é ignorada | 🟢 |
| R-27 | ⚠️ Marcador fora da tabela do tipo chega literal ao cliente final (NO-04) | 🟢 |

### Configuração

| ID | Regra | Conf. |
|---|---|---|
| R-28 | Ficha e `.env` têm papéis diferentes: a ficha guarda o **negócio** (nome, profissionais, serviços, mensagens); o `.env` guarda a **máquina** (porta, tema, expediente, WhatsApp) | 🟢 |
| R-29 | O molde (`clientes/_template`) define todos os campos de partida | 🟢 |
| R-30 | Ficha e `.env` são lidos ao subir; só profissionais e serviços são lidos do banco a cada requisição | 🟢 |

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite | Conf. |
|----|-----------|-----------|-------------------|---|
| RF-01 | Aplicar um tema pelas variáveis de cor e fonte | Must | a página usa as cores do tema escolhido | 🟢 |
| RF-02 | Aplicar o vocabulário de um perfil | Must | os 5 textos mudam com o perfil | 🟢 |
| RF-03 | Mostrar nome, subtítulo e cidade escapados | Must | marcação na ficha aparece como texto | 🟢 |
| RF-04 | Gerar a paleta de uma cor própria | Should | a primária fica idêntica à escolhida | 🟢 |
| RF-05 | Servir a prévia `/link` | Should | título, descrição e imagem de prévia | 🟢 |
| RF-06 | Sobrescrever mensagens por tipo | Should | R-24 a R-26 | 🟢 |
| RF-07 | Ligar o modo de dois serviços | Could | R-22 | 🟢 |
| RF-08 | Mostrar foto ou inicial do profissional | Should | R-17 | 🟢 |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|------|--------------------|-----------|-----------|
| Segurança | todo texto vindo da ficha entra no HTML com escape | `app/server.js`, `escHtml` na `paginaInicial` e em `/link`; `app/public/app.js`, `esc` (`origin/main`) | 🟢 |
| Segurança | cores calculadas só com números: um valor inválido vira `NaN` e não vira código | `app/temas.js`, `hexParaRgb` | 🟢 |
| Performance | a página é montada uma vez, e não por requisição | `PAGE_HTML` | 🟢 |
| Experiência | o tema é aplicado no servidor, evitando o "flash" de tema errado | comentário em `server.js` | 🟢 |
| Dependência | fontes do Google e Tailwind por CDN | `index.html`, `fonteUrl` | 🟢 |

## Critérios de Aceitação

```gherkin
Cenário: tema escolhido
  Dado TEMA=tema_2
  Quando alguém abre a página do salão
  Então as variáveis de cor são as do tema_2
  E as fontes são Oswald e Barlow

Cenário: tema inexistente
  Dado TEMA=tema_99
  Quando alguém abre a página
  Então o tema usado é o tema_1

Cenário: cor própria
  Dado TEMA=custom e cor_primaria "#5C2330", modo "claro"
  Quando a página é montada
  Então a cor primária é exatamente 92 35 48
  E a cor de destaque é o dourado padrão

Cenário: perfil
  Dado PERFIL_PROFISSIONAL=barbeiro
  Então o passo 1 se chama "Barbeiro" e o título é "Escolha o barbeiro"

Cenário: nome malicioso
  Dado negocio.nome com "</title><img src=x onerror=alert(1)>"
  Quando alguém abre "/" ou "/link"
  Então a marcação não vira HTML
  E há um só </title>

Cenário: texto de mensagem trocado
  Dado mensagens.confirmado = "Valeu, {nome}!"
  Quando o cliente responde "1"
  Então recebe "Valeu, <primeiro nome>!"

Cenário: lista vazia de mensagens
  Dado mensagens.vespera = []
  Quando a véspera é enviada
  Então vale o texto padrão

Cenário: profissional sem foto
  Dado foto_url vazia
  Então o passo 1 mostra a inicial do nome num círculo
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01 a RF-03 | Must | sem eles a página não tem identidade |
| RF-04 a RF-06, RF-08 | Should | diferenciais de venda, com alternativa |
| RF-07 | Could | opção usada por poucos salões 🟡 |

## Falhas conhecidas que afetam a unit

| ID | Resumo | Gravidade |
|---|---|---|
| CA-05 | texto do cadastro público sem escape | Alta, **corrigida** na `origin/main` |
| IN-01 | rótulo do resumo segue o tema, não o perfil | Média |
| IN-06 | `app.js` e estilos podem ficar até 7 dias no cache | Média |
| IN-07 | a página depende do CDN do Tailwind | Baixa |
| IN-09 | cor própria sem conferir contraste | Baixa |
| NO-04 | marcador sem dado chega literal | Média |
| PC-01 e PC-02 | salvar a ficha pelo painel apaga campos e quebra mensagens de várias linhas | Alta (`painel-de-clientes`) |
| A9, DT-14 | identidade de um salão específico como valor padrão | Baixa |
| DT-03 | listas de temas e perfis duplicadas em três lugares | Baixa |

## Desejado, ainda não implementado

| ID | Efeito |
|---|---|
| D-05 | o dono alterar o próprio salão por uma página de cadastro refinada. Pediria que esta unit tivesse uma forma segura de validar o que o dono envia (hoje o motor aceita o que está na ficha) |

🟡 O comentário de `gerarTemaCustomizado` diz que fonte própria "fica para depois".

## Lacunas

- 🔴 Combinações de tema e perfil usadas nos salões reais (define onde aparece IN-01).
- 🔴 Se alguma cor própria já foi conferida em navegador.
- 🔴 Quais salões personalizam mensagens e se foram salvos pelo painel (PC-02).

## Rastreabilidade de Código

| Arquivo | Função / Rota | Cobertura |
|---------|-----------------|-----------|
| `app/temas.js` | `TEMAS`, `PERFIS`, `cssVars`, `gerarTemaCustomizado` | 🟢; sem teste |
| `app/server.js` | resolução de tema, perfil e identidade; `paginaInicial`; `GET /`; `GET /link`; `escHtml` | 🟢 |
| `app/public/index.html` | marcadores `{{…}}`, `<!--TEMA-->` | 🟢 |
| `app/public/app.js` | leitura de `window.__CFG`; fotos e iniciais | 🟢 |
| `app/mensagens.js` | `carregarCustom`, `VARIACOES` | 🟢 |
| `clientes/_template/dados.json`, `.env` | molde | 🟢 |
| `app/__tests__/xss-pagina.test.js`, `xss-navegador.test.js` | escape na página e no navegador (`origin/main`) | 🟢 |
