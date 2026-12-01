# Dependências — SlotMe

> Gerado pelo Reversa Scout em 2026-11-27.
> "Declarada" vem do `package.json`. "Travada" vem do `package-lock.json`.
> 🟢 CONFIRMADO. Não foram verificadas atualizações nem vulnerabilidades.

## Motor (`app/`, pacote `slotme-motor`)

| Dependência | Declarada | Travada | Tipo | Papel |
|---|---|---|---|---|
| express | ^4.19.0 | 4.22.2 | produção | servidor HTTP |
| better-sqlite3 | ^12.2.0 | 12.11.1 | produção | banco SQLite |
| googleapis | ^144.0.0 | 144.0.0 | produção | Google Calendar |
| axios | ^1.7.0 | 1.18.0 | produção | chamadas HTTP |
| node-cron | ^3.0.3 | 3.0.3 | produção | tarefas agendadas |
| helmet | ^8.0.0 | 8.2.0 | produção | cabeçalhos de segurança |
| cors | ^2.8.5 | 2.8.6 | produção | CORS |
| express-rate-limit | ^7.4.0 | 7.5.1 | produção | limite de requisições |
| dotenv | ^16.4.0 | 16.6.1 | produção | leitura de `.env` |
| jest | ^29.0.0 | 29.7.0 | desenvolvimento | testes |
| supertest | ^7.0.0 | 7.2.2 | desenvolvimento | testes HTTP |

O `package-lock.json` lista 430 pacotes, incluindo os indiretos.

## Painel (`painel/`, pacote `slotme-painel`)

| Dependência | Declarada | Travada | Tipo | Papel |
|---|---|---|---|---|
| express | ^4.19.0 | 4.22.2 | produção | servidor HTTP |
| better-sqlite3 | ^9.6.0 | 9.6.0 | produção | métricas |
| googleapis | ^144.0.0 | 144.0.0 | produção | criação de agendas |
| cookie-parser | ^1.4.7 | 1.4.7 | produção | cookie de sessão |
| helmet | ^8.0.0 | 8.2.0 | produção | cabeçalhos e CSP |
| cors | ^2.8.5 | 2.8.6 | produção | CORS das rotas públicas |
| express-rate-limit | ^7.4.0 | 7.5.1 | produção | limite de requisições |
| dotenv | ^16.4.0 | 16.6.1 | produção | leitura de `.env` |
| jest | ^29.7.0 | 29.7.0 | desenvolvimento | testes |
| supertest | ^7.3.1 | 7.3.1 | desenvolvimento | testes HTTP |

O `package-lock.json` lista 420 pacotes, incluindo os indiretos.

## Ambiente de execução e serviços

| Componente | Versão | Observação |
|---|---|---|
| Node.js | imagem `node:22-slim` | motor e painel |
| WAHA | `devlikeapro/waha:latest` | sem versão fixa; um novo pull pode mudar o comportamento. Engine WEBJS |
| Docker CLI e plugin compose | repositório oficial, sem versão fixa | dentro da imagem do painel |
| Tailwind CSS | `cdn.tailwindcss.com`, sem versão fixa | front-end do motor |
| Google Fonts | CDN | temas e métricas |
| Cloudflare Tunnel | instalado no host | versão não registrada no repositório |

## Instalação nas imagens

Os dois Dockerfiles copiam `package*.json` e usam `npm install --omit=dev`, não `npm ci`.
🟡 Com o lock presente, a instalação tende a respeitar as versões travadas, mas `npm install` não garante isso como `npm ci`.
