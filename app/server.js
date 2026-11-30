// server.js — API REST + serve a landing page (public/)
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const { getCalendarClient } = require('./google');
const { enviarWhatsapp, modoWhatsapp } = require('./whatsapp');
const { montarMensagem } = require('./mensagens');
const { notificar, montarAviso, htmlParaWhatsapp } = require('./telegram');
const { TEMAS, PERFIS, cssVars, gerarTemaCustomizado } = require('./temas');
const { gerarSlotsDoDia: _gerarSlots } = require('./utils');
const agendaIcs = require('./agenda-ics');
const { listarPendentes, montarAvisoAmbiguo } = require('./pendentes');

const app = express();

// Atrás do Cloudflare Tunnel / proxy reverso: confia no 1º proxy para o rate-limit
// enxergar o IP real do cliente (e não o IP interno do túnel).
app.set('trust proxy', 1);

// --- Cabeçalhos de segurança ---
// Mantém a CDN do Tailwind e as fontes do Google funcionando na landing.
app.use(
  helmet({
    contentSecurityPolicy: false, // a landing usa CDN/inline; CSP exigiria ajuste fino
    crossOriginEmbedderPolicy: false,
  })
);

// --- CORS restrito ---
// Domínio(s) liberado(s) via .env: CORS_ORIGIN=https://agendar.seudominio.com.br
// Vários domínios separados por vírgula. Vazio = libera tudo (use só em dev/local).
const ORIGENS = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: ORIGENS.length ? ORIGENS : true,
  })
);

app.use(express.json({ limit: '10kb' })); // corpo pequeno; agendamento não precisa de mais

// --- Identidade do negócio ---
// A identidade (nome/subtítulo/cidade) vem do dados.json — a MESMA ficha que
// o seed.js usa. Assim cada cliente tem um arquivo só de config.
let negocioJson = {};
try {
  const cam = process.env.CAMINHO_DADOS_JSON;
  if (cam && fs.existsSync(cam)) {
    negocioJson = JSON.parse(fs.readFileSync(cam, 'utf8')).negocio || {};
  }
} catch (e) {
  console.error('Aviso: não consegui ler a identidade do dados.json:', e.message);
}

// --- Tema ---
// TEMA=custom lê a cor escolhida em negocio.tema_custom (dados.json) e gera a
// paleta na hora; por isso a resolução do tema vem DEPOIS do negocioJson acima.
// Qualquer outro valor (ou custom sem cor_primaria) cai nos 8 presets de sempre.
let tema;
if (process.env.TEMA === 'custom' && negocioJson.tema_custom?.cor_primaria) {
  tema = gerarTemaCustomizado(negocioJson.tema_custom);
} else {
  const TEMA = TEMAS[process.env.TEMA] ? process.env.TEMA : 'tema_1';
  tema = TEMAS[TEMA];
}
// Perfil de profissional: independente do tema; fallback para os rótulos do tema.
const PERFIL = PERFIS[process.env.PERFIL_PROFISSIONAL] || tema.rotulos;

// Precedência: dados.json -> .env (override opcional) -> padrão.
const NEGOCIO = {
  nome: negocioJson.nome || process.env.NEGOCIO_NOME || 'Bya Marcondes',
  subtitulo: negocioJson.subtitulo || process.env.NEGOCIO_SUBTITULO || 'Nail Designer',
  cidade: negocioJson.cidade || process.env.NEGOCIO_CIDADE || 'Rio de Janeiro',
};

// Permite o cliente final escolher até 2 serviços na mesma marcação. Liga/desliga
// por salão no dados.json (negocio.permitir_dois_servicos). Default = desligado.
const PERMITIR_DOIS_SERVICOS = negocioJson.permitir_dois_servicos === true;

// Número de contato (wa.me) e imagem Open Graph — usados na rota /link.
const WA_CONTATO = String(negocioJson.whatsapp_contato || negocioJson.telefone || '').replace(/\D/g, '');
const OG_IMAGEM_RAW = negocioJson.og_imagem || '';

// Chat do Telegram do salão/dona: recebe aviso de TODOS os agendamentos
// (independente do profissional). Vazio = ninguém recebe o aviso "geral".
const CHAT_SALAO = negocioJson.telegram_chat_id || process.env.TELEGRAM_CHAT_SALAO || null;

// WhatsApp da dona/salão: recebe os MESMOS avisos do Telegram, também por WhatsApp.
// O número vem do dados.json; a instância de envio é dedicada (WHATSAPP_INSTANCE_AVISOS).
// Ambos vazios = não envia aviso por WhatsApp (o Telegram segue valendo).
const WHATSAPP_AVISO_SALAO = negocioJson.whatsapp_aviso || process.env.WHATSAPP_AVISO_SALAO || null;
const INSTANCIA_AVISOS = process.env.WHATSAPP_INSTANCE_AVISOS || null;

// Aviso à gestão (dona/profissional) em DOIS canais: Telegram (como sempre) e
// WhatsApp da dona (novo). Tudo fire-and-forget — nunca trava o agendamento.
// tipo: 'novo' | 'cancelado' | 'remarcar'.
function avisarGestao({ chatProfissional, chatSalao, tipo, dados }) {
  notificar({ chatProfissional, chatSalao, texto: montarAviso(tipo, dados) });
  if (WHATSAPP_AVISO_SALAO) {
    const texto = htmlParaWhatsapp(montarAviso(tipo, dados));
    enviarWhatsapp(WHATSAPP_AVISO_SALAO, texto, {
      instancia: INSTANCIA_AVISOS || undefined, // vazio => usa a instância de envio do cliente
      semPrefixo: true,
      imediato: true,
    }).catch((e) => console.error('[aviso-wa] falha:', e.message));
  }
}

// Agenda central do salão (Cenário 2): grava uma 2ª cópia do evento aqui, além
// da agenda da profissional. Ausente/vazio = Cenários 1 e 3 (grava só na agenda
// da profissional). NÃO usar no Cenário 3 (a dona já vê tudo) — causaria duplicidade.
const CALENDAR_CENTRAL = negocioJson.calendar_central || process.env.CALENDAR_CENTRAL || null;
if (CALENDAR_CENTRAL) {
  console.log('[boot] Cenário 2 ativo — agenda central:', CALENDAR_CENTRAL);
}

// SEGURANÇA: tudo que vem da ficha do salão (parte dela chega do cadastro público)
// passa por aqui antes de entrar num HTML montado no servidor.
function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Lê o index.html uma vez e injeta o tema (cores/fontes) + textos do negócio.
// Injetar no servidor (em vez de no JS do navegador) evita o "flash" de tema errado.
const TEMPLATE = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
function paginaInicial() {
  const head =
    `<style>:root{${cssVars(tema)}}</style>` +
    `<link rel="stylesheet" href="${tema.fonteUrl}">` +
    `<script>window.__CFG=${JSON.stringify({ ...tema.rotulos, permitirDoisServicos: PERMITIR_DOIS_SERVICOS })};</script>`;
  return TEMPLATE
    .replace('<!--TEMA-->', head)
    .split('{{NOME}}').join(escHtml(NEGOCIO.nome))
    .split('{{SUBTITULO}}').join(escHtml(NEGOCIO.subtitulo))
    .split('{{CIDADE}}').join(escHtml(NEGOCIO.cidade))
    .split('{{T_STEP_PROF}}').join(PERFIL.stepProfissional)
    .split('{{T_TITULO_PROF}}').join(PERFIL.tituloProfissional)
    .split('{{T_SUB_PROF}}').join(PERFIL.subProfissional)
    .split('{{T_SUB_SERV}}').join(PERFIL.subServico);
}

// Pré-computa o HTML da landing uma única vez: tema, nome e subtítulo são constantes
// durante toda a vida do container — não há necessidade de recalcular por request.
const PAGE_HTML = paginaInicial();

// A página inicial passa pela rota (p/ tematizar); os demais estáticos (app.js,
// styles.css, fotos) seguem pelo static. index:false para o static não servir o '/'.
app.get('/', (_req, res) => res.type('html').send(PAGE_HTML));

// Página de redirecionamento com Open Graph customizado.
// Scrapers (WhatsApp, Telegram, etc.) lêem as tags og:* e exibem o preview do salão.
// Visitantes humanos são redirecionados imediatamente para o WhatsApp de contato.
app.get('/link', (_req, res) => {
  const titulo = escHtml([NEGOCIO.nome, NEGOCIO.subtitulo].filter(Boolean).join(' — '));
  const descricao = escHtml(`Agende seu horário com ${NEGOCIO.nome}`);
  const waUrl = WA_CONTATO ? `https://wa.me/${WA_CONTATO}` : (LANDING_URL || '/');
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${titulo}">
  <meta property="og:description" content="${descricao}">
  ${OG_IMAGEM ? `<meta property="og:image" content="${escHtml(OG_IMAGEM)}">` : ''}
  <meta property="og:url" content="${escHtml(LANDING_URL || waUrl)}">
  <title>${titulo}</title>
  <meta http-equiv="refresh" content="0;url=${escHtml(waUrl)}">
</head>
<body>
  <script>window.location.replace(${JSON.stringify(waUrl)});</script>
  <p style="font-family:sans-serif;text-align:center;margin-top:3rem">Redirecionando para o WhatsApp…</p>
  <p style="font-family:sans-serif;text-align:center"><a href="${escHtml(waUrl)}">Clique aqui se não for redirecionado</a></p>
</body>
</html>`;
  res.type('html').send(html);
});

// maxAge de 7 dias: app.js e styles.css só mudam no rebuild da imagem Docker,
// portanto o browser pode servir do cache sem re-consultar o servidor.
app.use(express.static(path.join(__dirname, 'public'), { index: false, maxAge: '7d' }));

// --- Rate limit ---
// Geral: protege toda a API contra abuso de volume.
const limiteGeral = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 100, // até 100 requisições/min por IP (folgado p/ navegação normal)
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
});
app.use(limiteGeral);

// Específico para eventos de funil (analytics): mais permissivo que o de agendamento.
const limiteEvento = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
});

// Específico e mais rígido na criação de agendamento (rota pública sensível).
const limiteAgendamento = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // até 5 agendamentos por IP a cada 15 min
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { erro: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' },
});

const TZ = process.env.TIMEZONE || 'America/Sao_Paulo';
// Offset fixo do fuso (Brasil não tem horário de verão desde 2019).
const OFFSET = process.env.TIMEZONE_OFFSET || '-03:00';
const { hh } = require('./utils');

// Janela de atendimento (vinda do .env; padrão 9h–19h se não definida).
//   EXPEDIENTE_INICIO=9  EXPEDIENTE_FIM=19
const EXPEDIENTE = {
  inicioHora: parseInt(process.env.EXPEDIENTE_INICIO || '9', 10),
  fimHora: parseInt(process.env.EXPEDIENTE_FIM || '19', 10),
};
// Passo da grade de horários (minutos). De quanto em quanto tempo um serviço
// pode COMEÇAR (9:00, 9:30, 10:00...). É independente da duração do serviço.
//   SLOT_STEP_MIN=30 (padrão) -> inícios de meia em meia hora
const SLOT_STEP_MIN = parseInt(process.env.SLOT_STEP_MIN || '30', 10);
// Antecedência mínima (minutos) entre AGORA e o início do horário que o cliente
// pode marcar. Evita marcações "em cima da hora".
//   ANTECEDENCIA_AGENDAMENTO_MIN=120 (padrão) -> só aparecem horários a partir de agora + 2h
//   ANTECEDENCIA_AGENDAMENTO_MIN=0            -> desliga a regra (mantém só o filtro de passado)
const ANTECEDENCIA_AGENDAMENTO_MIN = parseInt(process.env.ANTECEDENCIA_AGENDAMENTO_MIN || '120', 10);
// Bloqueia agendamentos no próprio dia — útil para salões que trabalham só com marcação antecipada.
//   BLOQUEAR_DIA_ATUAL=true  -> hoje não aparece no calendário nem nos horários
//   BLOQUEAR_DIA_ATUAL=false (padrão) -> comportamento normal
const BLOQUEAR_DIA_ATUAL = process.env.BLOQUEAR_DIA_ATUAL === 'true';
// Dias da semana sem atendimento (0=domingo ... 6=sábado), vindos do .env.
//   FOLGAS=0      -> fecha domingo (padrão)
//   FOLGAS=0,6    -> fecha domingo e sábado
//   FOLGAS=       -> (vazio) abre todos os dias (use só em testes)
const FOLGAS = (process.env.FOLGAS ?? '0')
  .split(',')
  .map((s) => parseInt(s.trim(), 10))
  .filter((n) => !Number.isNaN(n));
// Janela máxima de agendamento (dias à frente)
const JANELA_DIAS = parseInt(process.env.JANELA_DIAS || '30', 10);
// Endereço público da landing (para o link de reagendamento). Preencha quando o Tunnel estiver no ar.
// Barra final removida para evitar duplo // ao concatenar caminhos (ex: /link, /fotos).
const LANDING_URL = (process.env.LANDING_URL || 'http://localhost:8090').replace(/\/$/, '');
const OG_IMAGEM = OG_IMAGEM_RAW.startsWith('http')
  ? OG_IMAGEM_RAW
  : OG_IMAGEM_RAW.startsWith('/')
    ? `${LANDING_URL}${OG_IMAGEM_RAW}`
    : '';

// Início do dia de hoje no fuso de SP (independente do fuso do servidor)
function inicioHojeSP() {
  const hojeStr = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  return new Date(`${hojeStr}T00:00:00${OFFSET}`);
}

// Gera os horários livres de UM dia, dado o serviço (duração), os blocos
// ocupados e o instante atual. Reaproveitada por /horarios-disponiveis e
// /dias-disponiveis (assim a regra de disponibilidade fica num único lugar).
const gerarSlotsDoDia = (dataISO, duracao, ocupados, agora) =>
  _gerarSlots(dataISO, duracao, ocupados, agora, {
    inicioHora: EXPEDIENTE.inicioHora,
    fimHora: EXPEDIENTE.fimHora,
    slotStep: SLOT_STEP_MIN,
    antecedenciaMin: ANTECEDENCIA_AGENDAMENTO_MIN,
    offset: OFFSET,
    tz: TZ,
  });

// ---------- GET /profissionais ----------
app.get('/profissionais', (req, res) => {
  const rows = db.prepare('SELECT id, nome, foto_url FROM profissionais').all();
  res.json(rows);
});

// ---------- GET /servicos ----------
// Com ?profissionalId=, devolve só os serviços daquela profissional (Opção B).
// Sem o parâmetro, devolve todos (compatibilidade / uso administrativo futuro).
app.get('/servicos', (req, res) => {
  const { profissionalId } = req.query;
  if (profissionalId !== undefined) {
    const profId = parseInt(profissionalId, 10);
    if (isNaN(profId) || profId < 1) return res.status(400).json({ erro: 'profissionalId inválido' });
    return res.json(db.prepare('SELECT id, nome, duracao_min, valor FROM servicos WHERE profissional_id = ? ORDER BY id').all(profId));
  }
  res.json(db.prepare('SELECT id, nome, duracao_min, valor FROM servicos ORDER BY id').all());
});

// ---------- GET /horarios-disponiveis ----------
app.get('/horarios-disponiveis', async (req, res) => {
  try {
    const { profissionalId, data, duracaoMin = 40 } = req.query;
    if (!profissionalId || !data) {
      return res.status(400).json({ erro: 'profissionalId e data são obrigatórios' });
    }
    const profId = parseInt(profissionalId, 10);
    if (isNaN(profId) || profId < 1) return res.status(400).json({ erro: 'profissionalId inválido' });

    const prof = db.prepare('SELECT * FROM profissionais WHERE id = ?').get(profId);
    if (!prof) return res.status(404).json({ erro: 'Profissional não encontrado' });

    // Bloqueia datas fora da janela permitida (passado ou além de JANELA_DIAS)
    const inicioHoje = inicioHojeSP();
    const limiteJanela = new Date(inicioHoje.getTime() + JANELA_DIAS * 86400000);
    const alvo = new Date(`${data}T00:00:00${OFFSET}`);
    if (alvo < inicioHoje || alvo > limiteJanela) {
      return res.json({ data, horarios: [], motivo: 'Data fora do período disponível.' });
    }

    // Bloqueia dias de folga
    const diaSemana = new Date(`${data}T12:00:00${OFFSET}`).getUTCDay();
    if (FOLGAS.includes(diaSemana)) {
      return res.json({ data, horarios: [], motivo: 'Sem atendimento neste dia.' });
    }

    // Bloqueia agendamentos no próprio dia
    if (BLOQUEAR_DIA_ATUAL) {
      const hojeISO = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
      if (data === hojeISO) {
        return res.json({ data, horarios: [], motivo: 'Agendamentos no dia não são permitidos.' });
      }
    }

    const calendar = getCalendarClient();
    const duracao = parseInt(duracaoMin, 10);

    const inicioDia = new Date(`${data}T00:00:00`);
    const fimDia = new Date(`${data}T23:59:59`);

    const fb = await calendar.freebusy.query({
      requestBody: {
        timeMin: inicioDia.toISOString(),
        timeMax: fimDia.toISOString(),
        timeZone: TZ,
        items: [{ id: prof.calendar_id }],
      },
    });
    const ocupados = fb.data.calendars[prof.calendar_id].busy || [];

    const agora = new Date();
    const slots = gerarSlotsDoDia(data, duracao, ocupados, agora);

    res.json({ data, horarios: slots });
  } catch (err) {
    console.error('[horarios-disponiveis]', err.message);
    res.status(500).json({ erro: 'Falha ao consultar disponibilidade' });
  }
});

// ---------- GET /dias-disponiveis ----------
// Retorna os DIAS do intervalo [inicio, fim] que têm ao menos 1 horário livre
// para o serviço informado — para o calendário "apagar" os dias sem vaga.
// Faz UMA única consulta freeBusy para o período inteiro (não uma por dia) e
// reaproveita a mesma lógica de geração de slots.
// query: ?profissionalId=1&inicio=2026-06-01&fim=2026-06-30&duracaoMin=210
app.get('/dias-disponiveis', async (req, res) => {
  try {
    const { profissionalId, inicio, fim, duracaoMin = 40 } = req.query;
    if (!profissionalId || !inicio || !fim) {
      return res.status(400).json({ erro: 'profissionalId, inicio e fim são obrigatórios' });
    }

    const prof = db.prepare('SELECT * FROM profissionais WHERE id = ?').get(profissionalId);
    if (!prof) return res.status(404).json({ erro: 'Profissional não encontrado' });

    const duracao = parseInt(duracaoMin, 10);
    const agora = new Date();

    // Limita o intervalo pedido à janela permitida [hoje, hoje + JANELA_DIAS]
    const inicioHoje = inicioHojeSP();
    const limiteJanela = new Date(inicioHoje.getTime() + JANELA_DIAS * 86400000);
    let ini = new Date(`${inicio}T00:00:00${OFFSET}`);
    let fimD = new Date(`${fim}T00:00:00${OFFSET}`);
    if (ini < inicioHoje) ini = new Date(inicioHoje);
    if (fimD > limiteJanela) fimD = new Date(limiteJanela);
    if (fimD < ini) return res.json({ disponiveis: [] });

    // Uma só consulta freeBusy cobrindo o período inteiro
    const calendar = getCalendarClient();
    const fb = await calendar.freebusy.query({
      requestBody: {
        timeMin: ini.toISOString(),
        timeMax: new Date(fimD.getTime() + 86400000).toISOString(), // +1 dia: cobre o último dia inteiro
        timeZone: TZ,
        items: [{ id: prof.calendar_id }],
      },
    });
    const ocupados = fb.data.calendars[prof.calendar_id].busy || [];

    // Varre dia a dia (Brasil sem horário de verão → passos exatos de 24h),
    // pula folgas e marca os dias com ao menos 1 slot livre.
    const disponiveis = [];
    const hojeISO = BLOQUEAR_DIA_ATUAL ? new Date().toLocaleDateString('en-CA', { timeZone: TZ }) : null;
    let d = new Date(ini.getTime());
    while (d <= fimD) {
      const iso = d.toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD em SP
      const diaSemana = new Date(`${iso}T12:00:00${OFFSET}`).getUTCDay();
      if (!FOLGAS.includes(diaSemana) && iso !== hojeISO) {
        const slots = gerarSlotsDoDia(iso, duracao, ocupados, agora);
        if (slots.length > 0) disponiveis.push(iso);
      }
      d = new Date(d.getTime() + 86400000);
    }

    res.json({ disponiveis });
  } catch (err) {
    console.error('[dias-disponiveis]', err.message);
    res.status(500).json({ erro: 'Falha ao consultar disponibilidade' });
  }
});

// ---------- POST /agendamento ----------
app.post('/agendamento', limiteAgendamento, async (req, res) => {
  try {
    const {
      profissionalId, servicoNome, valor,
      clienteNome, clienteTelefone, inicio, fim,
      sessaoId,
    } = req.body;

    if (!profissionalId || !clienteNome || !clienteTelefone || !inicio || !fim) {
      return res.status(400).json({ erro: 'Campos obrigatórios ausentes' });
    }
    if (clienteNome.trim().split(/\s+/).length < 2) {
      return res.status(400).json({ erro: 'Informe nome e ao menos um sobrenome' });
    }
    if (!/^55\d{10,11}$/.test(clienteTelefone)) {
      return res.status(400).json({ erro: 'Telefone inválido' });
    }
    const inicioHoje = inicioHojeSP();
    const limiteJanela = new Date(inicioHoje.getTime() + (JANELA_DIAS + 1) * 86400000);
    const alvoData = new Date(inicio);
    if (alvoData < inicioHoje || alvoData >= limiteJanela) {
      return res.status(400).json({ erro: 'Data fora do período disponível.' });
    }
    // Respeita a antecedência mínima (defesa contra página aberta há muito tempo
    // ou requisição forjada — o filtro de listagem já cuida do fluxo normal).
    const minInicio = new Date(Date.now() + ANTECEDENCIA_AGENDAMENTO_MIN * 60000);
    if (alvoData < minInicio) {
      return res.status(400).json({ erro: 'Esse horário não respeita a antecedência mínima. Escolha outro.' });
    }

    const prof = db.prepare('SELECT * FROM profissionais WHERE id = ?').get(profissionalId);
    if (!prof) return res.status(404).json({ erro: 'Profissional não encontrado' });

    const calendar = getCalendarClient();

    const fb = await calendar.freebusy.query({
      requestBody: { timeMin: inicio, timeMax: fim, items: [{ id: prof.calendar_id }] },
    });
    if ((fb.data.calendars[prof.calendar_id].busy || []).length > 0) {
      return res.status(409).json({ erro: 'Esse horário acabou de ser ocupado. Escolha outro.' });
    }

    // Corpo do evento reaproveitado nas duas gravações (profissional + central).
    const corpoEvento = {
      summary: `${servicoNome} - ${clienteNome}`,
      description:
        `Cliente: ${clienteNome}\n` +
        `Telefone: ${clienteTelefone}\n` +
        `Serviço: ${servicoNome}\n` +
        `Valor: R$ ${Number(valor || 0).toFixed(2)}`,
      start: { dateTime: inicio, timeZone: TZ },
      end: { dateTime: fim, timeZone: TZ },
    };

    const evento = await calendar.events.insert({
      calendarId: prof.calendar_id,
      requestBody: corpoEvento,
    });

    // Cenário 2 — gravação dupla na agenda central. Awaited só para capturar o
    // event_id (e poder apagar a cópia no cancelamento), mas um erro aqui SÓ loga:
    // nunca derruba o agendamento já criado na agenda da profissional.
    // Guard `!== prof.calendar_id` evita duplicidade quando central == agenda da prof.
    let eventoCentralId = null;
    if (CALENDAR_CENTRAL && CALENDAR_CENTRAL !== prof.calendar_id) {
      try {
        const evCentral = await calendar.events.insert({
          calendarId: CALENDAR_CENTRAL,
          requestBody: corpoEvento,
        });
        eventoCentralId = evCentral.data.id;
      } catch (e) {
        console.error('[agendamento] falha ao gravar na agenda central (ignorado):', e.message);
      }
    }

    db.prepare(
      `INSERT INTO agendamentos
        (google_event_id, google_event_id_central, profissional_id, servico_nome,
         cliente_nome, cliente_telefone, inicio, fim)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      evento.data.id, eventoCentralId, profissionalId, servicoNome,
      clienteNome, clienteTelefone, inicio, fim
    );

    const dataFmt = new Date(inicio).toLocaleDateString('pt-BR', { timeZone: TZ });
    const horaFmt = new Date(inicio).toLocaleTimeString('pt-BR', {
      hour: '2-digit', minute: '2-digit', timeZone: TZ,
    });
    const primeiroNome = clienteNome.trim().split(/\s+/)[0];

    // Mensagem de confirmação com variação de texto (anti-bot).
    const msgConfirmacao = montarMensagem('confirmacao', {
      nome: primeiroNome,
      servico: servicoNome,
      profissional: prof.nome,
      data: dataFmt,
      hora: horaFmt,
    });

    // IMPORTANTE: fire-and-forget. Não usamos await aqui para o cliente não
    // ficar esperando o delay humano do WhatsApp. A tela de "confirmado"
    // aparece na hora; a mensagem sai em segundo plano.
    enviarWhatsapp(clienteTelefone, msgConfirmacao).catch((e) =>
      console.error('[agendamento] envio whatsapp:', e.message)
    );

    // Aviso ao salão/profissional (Telegram + WhatsApp da dona), fire-and-forget.
    // O profissional recebe os SEUS (Telegram); o salão (se configurado) recebe TODOS.
    avisarGestao({
      chatProfissional: prof.telegram_chat_id,
      chatSalao: CHAT_SALAO,
      tipo: 'novo',
      dados: {
        cliente: clienteNome,
        servico: servicoNome,
        profissional: prof.nome,
        data: dataFmt,
        hora: horaFmt,
        telefone: clienteTelefone,
      },
    });

    // Registra o evento final do funil de métricas (server-side = ground truth).
    if (sessaoId) {
      try {
        db.prepare('INSERT INTO eventos (sessao_id, tipo) VALUES (?, ?)').run(sessaoId, 'agendamento_criado');
      } catch (e) {
        console.error('[evento agendamento_criado]', e.message);
      }
    }

    res.status(201).json({ ok: true, eventId: evento.data.id });
  } catch (err) {
    console.error('[agendamento]', err.message);
    res.status(500).json({ erro: 'Falha ao criar agendamento' });
  }
});

// ---------- GET /agenda/:token(.ics) — agenda por assinatura (iPhone/iCloud) ----------
// Ver app/agenda-ics.js. Sem AGENDA_ICS_SEGREDO no .env a função fica desligada (404).
const AGENDA_SEGREDO = process.env.AGENDA_ICS_SEGREDO || '';
const limiteAgenda = rateLimit({
  windowMs: 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
});

function hostPublico() {
  try { return new URL(LANDING_URL).host; } catch { return 'agendamentos.app.br'; }
}

// Link https para mandar por WhatsApp (o WhatsApp NÃO deixa webcal:// clicável):
// abre /assinar/<token>, que manda para o webcal://. '' se a função estiver desligada.
function linkAgenda(alvo = 'todos') {
  if (!AGENDA_SEGREDO) return '';
  return `https://${hostPublico()}/assinar/${agendaIcs.tokenDe(AGENDA_SEGREDO, alvo)}`;
}

// Página "Assinar a agenda": botão para o Calendário do iPhone (webcal://) e para
// o Google Agenda (Android). No iPhone já tenta abrir o webcal sozinha.
app.get('/assinar/:token', limiteAgenda, (req, res) => {
  const profs = db.prepare('SELECT id, nome FROM profissionais').all();
  const quem = agendaIcs.resolverToken(AGENDA_SEGREDO, req.params.token, profs.map((p) => p.id));
  if (!quem) return res.status(404).type('text').send('não encontrado');
  const webcal = `webcal://${hostPublico()}/agenda/${req.params.token}.ics`;
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  const nome = quem.alvo === 'todos' ? NEGOCIO.nome : `${NEGOCIO.nome} — ${(profs.find((p) => p.id === quem.id) || {}).nome || ''}`;
  res.set('Cache-Control', 'no-store');
  res.set('X-Robots-Tag', 'noindex');
  res.type('html').send(`<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Agenda — ${escHtml(nome)}</title>
<style>
  :root{color-scheme:light dark}
  body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#f6f6f7;color:#18181b;display:flex;justify-content:center;padding:24px 16px}
  @media (prefers-color-scheme:dark){body{background:#111113;color:#f4f4f5}.c{background:#1c1c1f!important;border-color:#2e2e33!important}.s{color:#a1a1aa!important}}
  .c{max-width:420px;width:100%;background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:24px}
  h1{font-size:1.25rem;margin:0 0 4px}.s{color:#52525b;margin:0 0 20px;line-height:1.5}
  a.b{display:block;text-align:center;text-decoration:none;font-weight:700;padding:14px;border-radius:12px;margin-bottom:12px}
  .p{background:#18181b;color:#fff}.g{background:transparent;color:inherit;border:1.5px solid #a1a1aa}
  ol{padding-left:20px;line-height:1.7;margin:16px 0 0}
</style></head><body><main class="c">
<h1>📅 Agenda de ${escHtml(nome)}</h1>
<p class="s">Veja os agendamentos direto no calendário do seu celular. Eles atualizam sozinhos.</p>
<a class="b p" href="${escHtml(webcal)}">Assinar no Calendário do iPhone</a>
<a class="b g" href="${escHtml(google)}">Usar no Google Agenda (Android)</a>
<ol class="s"><li>Toque em <b>Assinar no Calendário do iPhone</b></li><li>Toque em <b>Assinar</b></li><li>Toque em <b>Adicionar</b></li></ol>
</main>
<script>if(/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&!sessionStorage.getItem('foi')){sessionStorage.setItem('foi','1');location.href=${JSON.stringify(webcal)};}</script>
</body></html>`);
});

app.get(['/agenda/:token.ics', '/agenda/:token'], limiteAgenda, async (req, res) => {
  const profs = db.prepare('SELECT id, nome, calendar_id FROM profissionais ORDER BY id').all();
  const quem = agendaIcs.resolverToken(AGENDA_SEGREDO, req.params.token, profs.map((p) => p.id));
  if (!quem) return res.status(404).type('text').send('não encontrado');

  const alvos = quem.alvo === 'todos' ? profs : profs.filter((p) => p.id === quem.id);
  const varios = alvos.length > 1;
  const hoje = new Date();
  const desde = new Date(hoje.getTime() - 30 * 86400000);
  const ate = new Date(hoje.getTime() + Math.max(JANELA_DIAS, 90) * 86400000);

  try {
    const calendar = getCalendarClient();
    const eventos = [];
    for (const p of alvos) {
      if (!p.calendar_id) continue;
      const lista = await agendaIcs.eventosDaAgenda(calendar, p.calendar_id, { desde, ate });
      eventos.push(...lista.map((ev) => agendaIcs.deGoogle(ev, varios ? `[${p.nome}] ` : '')));
    }
    const nome = quem.alvo === 'todos' ? NEGOCIO.nome : `${NEGOCIO.nome} — ${alvos[0].nome}`;
    res.set('Cache-Control', 'private, max-age=300');
    res.type('text/calendar; charset=utf-8').send(agendaIcs.montarIcs({ nome, eventos, dominio: hostPublico() }));
  } catch (e) {
    console.error('[agenda-ics] falha ao ler o Google:', e.message);
    res.status(503).type('text').send('agenda indisponível no momento');
  }
});

// ---------- Boas-vindas ao dono: resposta ao "oi" do cadastro ----------
// A tela final do cadastro pede para o dono mandar "Oi! Quero ativar os avisos do
// meu salão (SLT-XXXXXX)" ao número central. RESPONDER a uma mensagem recebida não
// esbarra no bloqueio 463 da Meta — por isso o link da página e da agenda vão aqui.
// Reconhece pelo protocolo no texto (funciona mesmo se o remetente vier como @lid)
// ou pelo número do dono + palavra "ativar"/"agenda" (reenviar o link depois).
const CADASTRO_PROTOCOLO = (process.env.CADASTRO_PROTOCOLO || '').trim().toUpperCase();
const EMAIL_DONO = String(negocioJson.email_dono || '').trim().toLowerCase();

// WhatsApp às vezes entrega número BR sem o 9 do celular: compara nas duas formas.
function mesmoNumero(a, b) {
  const n = (x) => {
    const d = String(x || '').replace(/\D/g, '');
    return d.length === 13 && d.startsWith('55') && d[4] === '9' ? d.slice(0, 4) + d.slice(5) : d;
  };
  return Boolean(a && b) && n(a) === n(b);
}

function ehMensagemDoDono(phone, texto) {
  if (CADASTRO_PROTOCOLO && texto.toUpperCase().includes(CADASTRO_PROTOCOLO)) return true;
  const doDono = [negocioJson.whatsapp_aviso, negocioJson.whatsapp_contato, negocioJson.telefone]
    .some((n) => mesmoNumero(phone, n));
  return doDono && /\b(ativar|agenda)\b/i.test(texto);
}

function mensagemBoasVindas() {
  const icloud = /@(icloud|me|mac)\.com$/.test(EMAIL_DONO);
  return montarMensagem(icloud ? 'boas_vindas_iphone' : 'boas_vindas_google', {
    negocio: NEGOCIO.nome,
    link_pagina: LANDING_URL,
    link_agenda: linkAgenda('todos') || '(peça o link da agenda ao suporte)',
    email: EMAIL_DONO,
  });
}

// ---------- POST /webhook-whatsapp (Evolution API) ----------
// Lê o evento messages.upsert e processa as respostas:
//   1 = Confirmar | 2 = Reagendar | 3 = Cancelar
//
// Sem WEBHOOK_TOKEN no .env o webhook recusa tudo: o site do salão é público e uma
// resposta forjada cancelaria o horário de um cliente. O distribuidor envia a
// senha no cabeçalho; ?token= serve ao modo com número próprio (Evolution).
const WEBHOOK_TOKEN = process.env.WEBHOOK_TOKEN || '';
if (!WEBHOOK_TOKEN && (process.env.WHATSAPP_MODE || '').toLowerCase() !== 'desativado') {
  console.warn('[boot] WEBHOOK_TOKEN vazio: respostas do WhatsApp serão recusadas (403)');
}

function exigirTokenWebhook(req, res, next) {
  const recebido = Buffer.from(String(req.get('X-Webhook-Token') || req.query.token || ''));
  const esperado = Buffer.from(WEBHOOK_TOKEN);
  const confere = esperado.length > 0 && recebido.length === esperado.length &&
    crypto.timingSafeEqual(recebido, esperado);
  if (!confere) return res.sendStatus(403);
  next();
}

// WhatsApp migrou para LID (@lid) em vez de @c.us. Quando necessário, resolve via
// API de contatos do WAHA o número real do remetente. null = não deu para saber
// (ou não é conversa 1:1).
async function resolverTelefone(from) {
  if (from.endsWith('@c.us')) return from.split('@')[0] || null;
  if (!from.endsWith('@lid')) {
    console.log('[webhook] ignorado (não é conversa 1:1):', from);
    return null;
  }
  try {
    const wahaBase = (process.env.WAHA_URL || 'http://waha:3000').replace(/\/$/, '');
    const session = process.env.WAHA_SESSION || 'agendamento';
    const r = await fetch(`${wahaBase}/api/${session}/contacts/${encodeURIComponent(from)}`, {
      headers: { 'X-Api-Key': process.env.WAHA_API_KEY || '' },
    });
    const contact = await r.json();
    const phone = (contact.id || '').split('@')[0];
    if (!phone) console.log('[webhook] phone vazio após resolução LID:', from);
    return phone || null;
  } catch (e) {
    console.log('[webhook] falha ao resolver LID:', from, e.message);
    return null;
  }
}

// ---------- Consulta e aviso usados pelo distribuidor (webhook-dispatcher.js) ----------
// Antes de repassar um "2"/"3", ele pergunta a cada salão quais horários o
// remetente tem. Com mais de um, pede a um deles que envie a lista.
const CONTATO_SALAO = WA_CONTATO ? `https://wa.me/${WA_CONTATO}` : '';

app.post('/webhook-whatsapp/pendentes', exigirTokenWebhook, async (req, res) => {
  try {
    const phone = await resolverTelefone(String(req.body?.from || ''));
    // 502, e não lista vazia: "não sei quem é" não pode contar como "não tem horário".
    if (!phone) return res.status(502).json({ erro: 'remetente não identificado' });
    res.json({
      salao: NEGOCIO.nome,
      contato: CONTATO_SALAO,
      horarios: listarPendentes(db, phone).map((p) => ({ inicio: p.inicio, servico: p.servico_nome })),
    });
  } catch (e) {
    console.error('[webhook/pendentes]', e.message);
    res.status(500).json({ erro: 'falha ao consultar' });
  }
});

app.post('/webhook-whatsapp/ambiguo', exigirTokenWebhook, async (req, res) => {
  try {
    const { from, itens } = req.body || {};
    if (!Array.isArray(itens) || itens.length === 0) return res.status(400).json({ erro: 'itens ausentes' });
    const phone = await resolverTelefone(String(from || ''));
    if (!phone) return res.status(502).json({ erro: 'remetente não identificado' });
    // Espera o envio (fila "humana", leva segundos): enviarWhatsapp não lança erro,
    // devolve { ok: false }, e o distribuidor precisa saber para tentar outro salão.
    // Sem prefixo: a lista pode citar mais de um salão.
    const envio = await enviarWhatsapp(phone, montarAvisoAmbiguo(itens, TZ), { semPrefixo: true });
    if (envio?.ok === false) return res.status(502).json({ erro: 'a lista não foi enviada' });
    res.json({ ok: true });
  } catch (e) {
    console.error('[webhook/ambiguo]', e.message);
    res.status(500).json({ erro: 'falha ao avisar' });
  }
});

app.post('/webhook-whatsapp', exigirTokenWebhook, async (req, res) => {
  // Responde 200 imediatamente para o gateway não reenviar em loop.
  res.sendStatus(200);

  try {
    const body = req.body || {};

    // Filtro de evento WAHA: só processa "message" (mensagens recebidas).
    const evento = String(body.event || '').toLowerCase();
    console.log('[webhook] recebido. event =', JSON.stringify(body.event));
    if (evento !== 'message') {
      console.log('[webhook] ignorado (evento não é message)');
      return;
    }

    const payload = body.payload || {};

    // WAHA com evento "message" já filtra fromMe=true, mas verificamos por segurança.
    if (payload.fromMe) {
      console.log('[webhook] ignorado (fromMe = true)');
      return;
    }

    const phone = await resolverTelefone(payload.from || '');
    if (!phone) return;

    // Texto da mensagem
    const texto = (payload.body || '').trim();
    console.log(`[webhook] de ${phone} | texto: "${texto}"`);
    if (ehMensagemDoDono(phone, texto)) {
      console.log('[webhook] mensagem do dono → enviando boas-vindas com os links');
      await enviarWhatsapp(phone, mensagemBoasVindas(), { semPrefixo: true });
      return;
    }
    if (!['1', '2', '3'].includes(texto)) {
      console.log('[webhook] ignorado (texto não é 1, 2 ou 3)');
      return;
    }

    // Agendamento ativo mais próximo desse número (ver pendentes.js).
    const pendentes = listarPendentes(db, phone);
    const ag = pendentes[0];

    if (!ag) {
      // No modo central a Evolution faz fan-out do mesmo inbound p/ todos os
      // containers; só o dono do telefone tem o agendamento. Os demais ficam em
      // SILÊNCIO — senão cada salão responderia "não encontrei" ao cliente.
      if (modoWhatsapp === 'central') {
        console.log('[webhook] modo central: telefone sem agendamento neste container, ignorando');
        return;
      }
      console.log('[webhook] nenhum agendamento confirmado para', phone);
      await enviarWhatsapp(phone, 'Não encontrei um agendamento ativo no seu número. 🤔');
      return;
    }

    // Trava: com mais de um pendente, "2"/"3" não diz qual. No modo central quem
    // barra primeiro é o distribuidor (que enxerga todos os salões); esta cobre o
    // número próprio e os dois horários no mesmo salão.
    if (texto !== '1' && pendentes.length > 1) {
      console.log(`[webhook] ${pendentes.length} horários pendentes: nada cancelado, enviando a lista`);
      const itens = pendentes.map((p) => ({
        salao: NEGOCIO.nome, contato: CONTATO_SALAO, inicio: p.inicio, servico: p.servico_nome,
      }));
      await enviarWhatsapp(phone, montarAvisoAmbiguo(itens, TZ), { semPrefixo: true });
      return;
    }
    console.log(`[webhook] agendamento encontrado: id ${ag.id}, inicio ${ag.inicio}`);

    const prof = db.prepare('SELECT * FROM profissionais WHERE id = ?').get(ag.profissional_id);
    if (!prof) {
      console.error('[webhook] profissional não encontrado para agendamento', ag.id);
      await enviarWhatsapp(phone, 'Tive um problema ao processar. Por favor, fale com o salão. 🙏');
      return;
    }
    const calendar = getCalendarClient();

    // --- Helper: remove o evento do Google e marca como cancelado ---
    // Retorna true só se o cancelamento foi REALMENTE concluído.
    async function liberarAgenda(novoStatus) {
      try {
        if (ag.google_event_id) {
          await calendar.events.delete({
            calendarId: prof.calendar_id,
            eventId: ag.google_event_id,
          });
          console.log('[webhook] evento removido do Google:', ag.google_event_id);
        } else {
          console.warn('[webhook] agendamento sem google_event_id; só atualiza o banco');
        }

        // Cenário 2 — apaga também a cópia da agenda central, se houver. Bloco
        // isolado: uma falha aqui NUNCA impede o cancelamento principal (404/410
        // = evento já não existe, tratado como sucesso silencioso).
        if (CALENDAR_CENTRAL && ag.google_event_id_central) {
          try {
            await calendar.events.delete({
              calendarId: CALENDAR_CENTRAL,
              eventId: ag.google_event_id_central,
            });
            console.log('[webhook] cópia removida da agenda central:', ag.google_event_id_central);
          } catch (e) {
            const code = e?.code || e?.response?.status;
            if (code !== 410 && code !== 404) {
              console.error('[webhook] falha ao apagar cópia da central (ignorado):', e.message);
            }
          }
        }

        db.prepare('UPDATE agendamentos SET status = ? WHERE id = ?').run(novoStatus, ag.id);
        console.log(`[webhook] agendamento ${ag.id} marcado como ${novoStatus}`);
        return true;
      } catch (e) {
        // 410/404 = evento já não existe no Google: tratamos como "já liberado".
        const code = e?.code || e?.response?.status;
        if (code === 410 || code === 404) {
          console.warn('[webhook] evento já não existia no Google; marcando como', novoStatus);
          db.prepare('UPDATE agendamentos SET status = ? WHERE id = ?').run(novoStatus, ag.id);
          return true;
        }
        console.error('[webhook] FALHA ao liberar agenda:', e.message);
        return false;
      }
    }

    // Primeiro nome do cliente, pra personalizar as respostas.
    const primeiroNomeCli = (ag.cliente_nome || '').trim().split(/\s+/)[0] || '';

    // Data/hora do agendamento, para os avisos de Telegram ao salão/profissional.
    const agData = new Date(ag.inicio).toLocaleDateString('pt-BR', { timeZone: TZ });
    const agHora = new Date(ag.inicio).toLocaleTimeString('pt-BR', {
      hour: '2-digit', minute: '2-digit', timeZone: TZ,
    });
    const avisarSalao = (tipo) =>
      avisarGestao({
        chatProfissional: prof.telegram_chat_id,
        chatSalao: CHAT_SALAO,
        tipo,
        dados: {
          cliente: ag.cliente_nome,
          servico: ag.servico_nome,
          profissional: prof.nome,
          data: agData,
          hora: agHora,
        },
      });

    if (texto === '1') {
      // CONFIRMAR
      db.prepare("UPDATE agendamentos SET status = 'confirmado' WHERE id = ?").run(ag.id);
      await enviarWhatsapp(phone, montarMensagem('confirmado', { nome: primeiroNomeCli }));
      console.log('[webhook] confirmado id', ag.id);
    } else if (texto === '2') {
      // REAGENDAR: SÓ avisa "liberado" se realmente liberou.
      const ok = await liberarAgenda('cancelado');
      if (ok) {
        avisarSalao('remarcar');
        await enviarWhatsapp(
          phone,
          montarMensagem('reagendar', { nome: primeiroNomeCli, link: LANDING_URL })
        );
      } else {
        await enviarWhatsapp(
          phone,
          'Tive um problema ao liberar seu horário. Por favor, fale com o salão. 🙏'
        );
      }
    } else if (texto === '3') {
      // CANCELAR
      const ok = await liberarAgenda('cancelado');
      if (ok) avisarSalao('cancelado');
      await enviarWhatsapp(
        phone,
        ok
          ? montarMensagem('cancelado', { nome: primeiroNomeCli })
          : 'Tive um problema ao cancelar. Por favor, fale com o salão. 🙏'
      );
    }
  } catch (err) {
    console.error('[webhook-whatsapp] erro geral:', err.message);
  }
});

// ---------- POST /evento (funil de métricas) ----------
// Recebe eventos de rastreamento do frontend (mesma origem). Silencioso: erros
// aqui nunca bloqueiam o fluxo do usuário.
const TIPOS_EVENTO = new Set([
  'pagina_vista', 'profissional_selecionado', 'servico_selecionado',
  'horario_selecionado', 'dados_preenchidos', 'agendamento_criado',
]);
app.post('/evento', limiteEvento, (req, res) => {
  const { sessaoId, tipo } = req.body || {};
  if (!sessaoId || !TIPOS_EVENTO.has(tipo)) {
    return res.status(400).json({ erro: 'payload inválido' });
  }
  try {
    db.prepare('INSERT INTO eventos (sessao_id, tipo) VALUES (?, ?)').run(sessaoId, tipo);
  } catch (e) {
    console.error('[evento]', e.message);
  }
  res.json({ ok: true });
});

if (require.main === module) {
  app.listen(process.env.PORT || 3000, () =>
    console.log(`API + landing rodando em http://localhost:${process.env.PORT || 3000}`)
  );
}

module.exports = app;
