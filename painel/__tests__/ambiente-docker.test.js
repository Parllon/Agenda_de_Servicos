// CA-01, segunda barreira: o `docker compose` de um cliente usa as variáveis do
// processo que o chamou para preencher $VAR. O painel não pode repassar os próprios
// segredos (senha, tokens, chave do WAHA).

const { EventEmitter } = require('events');
const os = require('os');
const path = require('path');
process.env.PROJETO_RAIZ = path.join(os.tmpdir(), 'painel-teste-ambiente');

jest.mock('child_process', () => ({ spawn: jest.fn() }));
const { spawn } = require('child_process');
const C = require('../lib/clientes');

const SEGREDOS = ['PAINEL_SENHA', 'WAHA_API_KEY', 'CLOUDFLARE_API_TOKEN', 'VARIAVEL_QUALQUER'];

beforeEach(() => {
  for (const k of SEGREDOS) process.env[k] = 'valor-ficticio';
  jest.spyOn(C, 'existe').mockReturnValue(true);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  spawn.mockReset();
  spawn.mockImplementation(() => {
    const proc = new EventEmitter();
    proc.stdout = new EventEmitter();
    proc.stderr = new EventEmitter();
    setImmediate(() => proc.emit('close', 0));
    return proc;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  for (const k of SEGREDOS) delete process.env[k];
});

describe.each([
  ['aplicar', () => require('../lib/aplicar').aplicar('salao-ficticio')],
  ['pausar', () => require('../lib/pausar').pausar('salao-ficticio')],
  ['reativar', () => require('../lib/pausar').reativar('salao-ficticio')],
  ['deletar', () => require('../lib/deletar').deletar('salao-ficticio')],
])('%s', (_, acao) => {
  test('chama o docker sem os segredos do painel', async () => {
    await acao();
    expect(spawn).toHaveBeenCalled();
    for (const [, , opcoes] of spawn.mock.calls) {
      for (const k of SEGREDOS) expect(opcoes.env).not.toHaveProperty(k);
      expect(opcoes.env.DOCKER_CONFIG).toBeTruthy();
      expect(opcoes.env.PATH || opcoes.env.Path).toBeTruthy();
    }
  });
});
