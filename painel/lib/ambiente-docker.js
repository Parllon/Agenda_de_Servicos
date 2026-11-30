// ambiente-docker.js — variáveis que o painel repassa ao chamar o `docker`.
//
// SEGURANÇA: o `docker compose` preenche $VAR (no compose e no env_file do cliente)
// com as variáveis de quem o chamou. Repassar process.env inteiro deixaria a senha
// do painel e os tokens ao alcance de qualquer valor com "$" num .env de cliente.
// Por isso a lista é fechada: só o que o próprio docker precisa para funcionar.

const PERMITIDAS = [
  'PATH', 'HOME', 'DOCKER_HOST',
  // Windows (testes e desenvolvimento): sem elas o docker.exe não se acha.
  'Path', 'SystemRoot', 'USERPROFILE',
];

function ambienteDocker() {
  const env = {};
  for (const chave of PERMITIDAS) {
    if (process.env[chave] !== undefined) env[chave] = process.env[chave];
  }
  env.DOCKER_CONFIG = process.env.DOCKER_CONFIG || '/DATA/.docker';
  return env;
}

module.exports = { ambienteDocker };
