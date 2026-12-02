// CA-05 no navegador: roda o public/app.js de verdade com um DOM mínimo e guarda
// tudo o que ele entrega ao innerHTML. Serviços e profissionais vêm do cadastro público.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CODIGO = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
const MALICIOSO = '<img src=x onerror=alert(1)>';
const COMO_TEXTO = '&lt;img src=x onerror=alert(1)&gt;';

function navegador() {
  const escritos = [];
  const elemento = () => ({
    children: [], dataset: {}, style: {}, textContent: '', value: '', offsetWidth: 0,
    classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { escritos.push(String(v)); if (v === '') this.children.length = 0; },
    appendChild(c) { this.children.push(c); },
    get firstChild() { return this.children[0]; },
    click() { if (this.onclick) this.onclick(); },
    addEventListener() {},
    querySelectorAll: () => [],
  });
  const porId = {};
  const respostas = {
    '/profissionais': [{ id: 1, nome: MALICIOSO }],
    '/servicos?profissionalId=1': [
      { id: 1, nome: `${MALICIOSO} A`, duracao_min: 30, valor: 50 },
      { id: 2, nome: `${MALICIOSO} B`, duracao_min: 30, valor: 60 },
    ],
  };
  const ctx = {
    document: {
      getElementById: (id) => (porId[id] ||= elemento()),
      createElement: elemento,
      querySelectorAll: () => [],
    },
    sessionStorage: { getItem: () => 'sessao-teste', setItem() {} },
    fetch: async (url) => ({ ok: true, json: async () => respostas[url] || {} }),
    setTimeout: () => 0,
    clearTimeout() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(CODIGO, ctx);
  return { ctx, escritos, porId };
}

const esperar = () => new Promise((r) => setImmediate(r));

test('cartões de serviço mostram o nome como texto', async () => {
  const { escritos } = navegador();
  await esperar(); await esperar();
  const html = escritos.join('\n');
  expect(html).toContain(`${COMO_TEXTO} A`);
  expect(html).not.toContain('<img src=x');
});

describe.each([[1], [2]])('resumo com %i serviço(s)', (quantos) => {
  test('serviço, profissional, cliente e horário entram como texto', async () => {
    const { ctx, escritos } = navegador();
    await esperar(); await esperar();
    escritos.length = 0;
    vm.runInContext(`
      state.profissional = { id: 1, nome: ${JSON.stringify(MALICIOSO)} };
      state.servicos = [0, 1].slice(0, ${quantos}).map((i) => ({ nome: ${JSON.stringify(MALICIOSO)} + ' S' + i, duracao_min: 30, valor: 50 }));
      state.horario = { inicio: '2026-12-01T10:00:00-03:00', label: ${JSON.stringify(MALICIOSO)} };
      state.nome = ${JSON.stringify(MALICIOSO)} + ' Silva';
      montarResumo();
    `, ctx);
    const html = escritos.join('\n');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain(`${COMO_TEXTO} S${quantos - 1}`);
    expect(html).toContain(`${COMO_TEXTO} Silva`);
  });
});
