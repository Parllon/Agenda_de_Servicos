// CA-05: nome, subtítulo e cidade chegam do cadastro público. Sem escape, quem se
// cadastra publica HTML e script na página do salão, num subdomínio do SlotMe.

const fs = require('fs');
const os = require('os');
const path = require('path');

// Cada campo tenta fugir de um contexto diferente: elemento, <title> e atributo.
const NEGOCIO = {
  nome: '</title><img src=x onerror=alert(1)>',
  subtitulo: '"><script>alert(2)</script>',
  cidade: "<svg onload=alert(3)> D'Ávila & Cia",
  og_imagem: 'https://exemplo.test/a.png"><script>alert(4)</script>',
  whatsapp_contato: '5521999998888',
};
const ficha = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'motor-xss-')), 'dados.json');
fs.writeFileSync(ficha, JSON.stringify({ negocio: NEGOCIO }));
process.env.CAMINHO_DADOS_JSON = ficha;

const request = require('supertest');

jest.mock('../google', () => ({ getCalendarClient: jest.fn() }));
jest.mock('../whatsapp', () => ({ enviarWhatsapp: jest.fn().mockResolvedValue({}), modoWhatsapp: 'central' }));
jest.mock('../telegram', () => ({
  notificar: jest.fn(),
  montarAviso: jest.fn().mockReturnValue(''),
  htmlParaWhatsapp: jest.fn((t) => t),
}));

const app = require('../server');

const MARCACOES = ['<img src=x', '<script>alert', '<svg onload'];

describe.each(['/', '/link'])('GET %s com ficha maliciosa', (rota) => {
  let html;
  beforeAll(async () => { html = (await request(app).get(rota)).text; });

  test.each(MARCACOES)('não devolve a marcação "%s" como HTML', (marcacao) => {
    expect(html).not.toContain(marcacao);
  });

  test('o <title> não é fechado pelo texto do cadastro', () => {
    expect(html.match(/<\/title>/g)).toHaveLength(1);
  });

  test('o nome continua aparecendo, como texto', () => {
    expect(html).toContain('&lt;/title&gt;&lt;img src=x onerror=alert(1)&gt;');
  });
});

test('GET / mostra acentos, aspas simples e "&" como texto', async () => {
  const html = (await request(app).get('/')).text;
  expect(html).toContain('&lt;svg onload=alert(3)&gt; D&#39;Ávila &amp; Cia');
});

test('GET /link não deixa o og:image sair do atributo', async () => {
  const html = (await request(app).get('/link')).text;
  expect(html).toContain('content="https://exemplo.test/a.png&quot;&gt;&lt;script&gt;');
});
