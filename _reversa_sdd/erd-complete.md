# Modelo de dados — SlotMe

> Gerado pelo Reversa Arquiteto. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA.
> Campo a campo: `data-dictionary.md`.

🟢 **Nenhum banco declara chave estrangeira.** Todos os relacionamentos abaixo são **lógicos**, mantidos pelo código.

## 1. SQLite de cada salão

Um arquivo por salão (`/data/agendamentos.db`). Não existe coluna de salão.

```mermaid
erDiagram
    PROFISSIONAIS ||--o{ SERVICOS : "oferece (logico)"
    PROFISSIONAIS ||--o{ AGENDAMENTOS : "atende (logico)"
    EVENTOS }o..o| AGENDAMENTOS : "sem ligacao no banco"

    PROFISSIONAIS {
        integer id PK "vem da ficha"
        text nome "obrigatorio"
        text calendar_id "obrigatorio"
        text subject_email
        text foto_url
        text telegram_chat_id
    }
    SERVICOS {
        integer id PK "muda a cada seed"
        integer profissional_id "FK logica"
        text nome "obrigatorio"
        integer duracao_min "obrigatorio"
        real valor "obrigatorio"
    }
    AGENDAMENTOS {
        integer id PK
        integer profissional_id "FK logica"
        text servico_nome "copia, sem ligacao com servicos"
        text cliente_nome
        text cliente_telefone
        text inicio "ISO 8601"
        text fim "ISO 8601"
        text status "confirmado ou cancelado"
        text google_event_id "ref externa"
        text google_event_id_central "ref externa"
        integer lembrete_enviado
        integer lembrete_vespera_enviado
        text criado_em "UTC"
    }
    EVENTOS {
        integer id PK
        text sessao_id
        text tipo
        text criado_em "UTC"
    }
```

## 2. Arquivos e bancos do painel

```mermaid
erDiagram
    PEDIDO |o--o| SALAO : "cria, pelo slug"
    SALAO ||--|| FICHA : "dados.json"
    SALAO ||--|| AMBIENTE : ".env"
    SALAO ||--o| BANCO_SALAO : "agendamentos.db"
    SALAO |o--o{ LP_EVENTOS : "pelo slug"
    FICHA ||--|| NEGOCIO : contem
    FICHA ||--|{ PROFISSIONAL_FICHA : contem
    FICHA ||--o{ MENSAGEM : "sobrescreve por tipo"
    PROFISSIONAL_FICHA ||--|{ SERVICO_FICHA : oferece
    PROFISSIONAL_FICHA ||--o| PAUSA : almoco

    PEDIDO {
        string protocolo PK "SLT-XXXXXX"
        string status
        string slug "FK logica"
        int porta
        object contato
        object fases
        datetime trial_ate
        string chave_status "segredo"
    }
    SALAO {
        string slug PK "nome da pasta"
    }
    AMBIENTE {
        string CLIENTE
        int PORTA_EXTERNA "unica entre saloes"
        string TEMA
        string WEBHOOK_TOKEN "segredo"
        string AGENDA_ICS_SEGREDO "segredo"
        string CADASTRO_PROTOCOLO "FK logica para PEDIDO"
    }
    NEGOCIO {
        string nome
        string email_dono
        string whatsapp_contato
        string whatsapp_aviso
        string calendar_central "ref externa"
    }
    PROFISSIONAL_FICHA {
        int id "posicao na lista ao salvar no painel"
        string nome
        string calendar_id "ref externa"
        string email
    }
    SERVICO_FICHA {
        string nome
        int duracao_min
        float valor
    }
    PAUSA {
        string inicio
        string fim
        string evento_id "ref externa"
    }
    LP_EVENTOS {
        int id PK
        string slug "salao ou extra"
        string sessao_id
        string tipo
        string utm_source
        datetime criado_em "UTC"
    }
    BANCO_SALAO {
        file agendamentos_db
    }
    MENSAGEM {
        string tipo
        string textos
    }
```

## 3. Dados no Google Calendar

```mermaid
erDiagram
    CONTA_DE_SERVICO ||--o{ AGENDA : acessa
    AGENDA ||--o{ EVENTO : contem
    AGENDA ||--o{ PERMISSAO : "compartilhada com"
    PROFISSIONAL ||--|| AGENDA : "calendar_id"
    AGENDAMENTO |o--o| EVENTO : "google_event_id"
    AGENDAMENTO |o--o| EVENTO : "google_event_id_central"
    ALMOCO |o--o| EVENTO : "evento_id, serie semanal"
```

## 4. Cópias da mesma informação

| Informação | Onde vive | Quem manda | Sincroniza quando | Risco | Conf. |
|---|---|---|---|---|---|
| Profissionais e serviços | ficha → banco do salão | ficha | no seed | salvar sem aplicar deixa os dois diferentes (PC-13) | 🟢 |
| ID do profissional | ficha, banco, `agendamentos`, token `.ics` | posição na ficha | ao salvar no painel | renumeração troca as referências (MA-07, AG-01) | 🟢 |
| Agendamento | banco do salão e evento no Google | Google para disponibilidade; banco para lembretes | só do sistema para o Google | lembrete com horário antigo (RN-26) | 🟢 |
| Almoço | ficha e série no Google | ficha | no cadastro e ao salvar | série apagada à mão só volta se, ao salvar, o horário do almoço ou as folgas mudarem | 🟢 |
| Rota do salão | arquivo do repositório, `/etc/cloudflared` e DNS | servidor | ao publicar | nada é removido na exclusão (PC-03) | 🟢 repositório / 🔴 servidor |
| Temas e perfis | `temas.js`, `clientes.js`, `novo-cliente.sh` | nenhum | à mão | opção nova aceita em um lugar e recusada em outro | 🟢 |
| Pedido e salão | JSON do pedido e pasta | — | nunca depois de `pronto` | excluir o salão deixa o pedido (PC-08) | 🟢 |

## 5. Restrições que existem só no código

| Regra | Onde | Garantia no banco | Conf. |
|---|---|---|---|
| Um horário por profissional | `freeBusy` antes de gravar | nenhuma (MA-03) | 🟢 |
| `status` com dois valores | webhook e inserção | nenhuma | 🟢 |
| Porta única | `criar.js`, `clientes.js` | nenhuma | 🟢 |
| Um pedido por e-mail e WhatsApp | `pedidos-store.js`, varrendo os arquivos | nenhuma | 🟢 |
| ID de profissional único | normalização no painel | chave primária no banco do salão | 🟢 |

## 6. Dados que o sistema não guarda

🟢 Cadastro de cliente final, valor do agendamento, forma de pagamento, plano do salão, histórico de mensagens enviadas, tentativa ou falha de envio, quem cancelou e quando, ligação entre remarcação e horário antigo, confirmação de presença.

🟡 Os comportamentos desejados D-02, D-03 e D-04 exigem colunas ou entidades novas.
