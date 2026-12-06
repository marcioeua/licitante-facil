import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { openDatabase } from '../src/db/index.js';
import { config } from '../src/config.js';
import { hashSenha } from '../src/services/auth.js';
import { _limparTentativas } from '../src/routes/auth.js';

async function montar() {
  _limparTentativas();
  const db = openDatabase(':memory:');
  const enviados = [];
  const telegram = { enviarTexto: async (chat, html, op) => { enviados.push({ chat, html, op }); } };
  const app = await buildApp({ db, serveFrontend: false, ia: null, whatsapp: null, telegram });
  db.prepare("INSERT INTO usuarios (nome, email, senha_hash, telegram_chat_id, telegram_ativo) VALUES ('Dono', 'dono@x.com', ?, '777', 1)").run(hashSenha('senhaantiga1'));
  db.prepare("INSERT INTO usuarios (nome, email, senha_hash) VALUES ('Sem Telegram', 'sem@x.com', ?)").run(hashSenha('senhaantiga1'));
  return { app, db, enviados };
}
const pedir = (app, email, ip = '1.1.1.1', host) => app.inject({ method: 'POST', url: '/api/auth/esqueci', remoteAddress: ip, headers: host ? { host } : {}, payload: { email } });

test('esqueci a senha: link só pelo Telegram da conta, uso único, e já entra', async () => {
  const antes = config.appUrl; config.appUrl = 'https://app.exemplo.com.br';
  try {
    const { app, db, enviados } = await montar();
    const r = await pedir(app, 'DONO@x.com', '1.1.1.1', 'golpe.com');
    assert.equal(r.statusCode, 200);
    assert.equal(enviados.length, 1);
    assert.equal(enviados[0].chat, '777');
    const token = enviados[0].html.match(/redefinir-senha\?t=([\w-]+)/)[1];
    assert.match(enviados[0].html, /href="https:\/\/app\.exemplo\.com\.br\/#\/redefinir-senha\?t=/, 'endereço oficial, nunca o Host do pedido');
    assert.doesNotMatch(enviados[0].html, /golpe\.com/);
    assert.equal(enviados[0].op.teclado[0][0].url, `https://app.exemplo.com.br/#/redefinir-senha?t=${token}`);
    assert.equal(db.prepare('SELECT token_hash FROM senha_tokens').get().token_hash === token, false, 'guarda só o hash');

    // Mesma resposta para e-mail sem conta e conta sem Telegram (não revela nada).
    const semConta = await pedir(app, 'ninguem@x.com');
    const semTelegram = await pedir(app, 'sem@x.com');
    assert.equal(semConta.body, r.body);
    assert.equal(semTelegram.body, r.body);
    assert.equal(enviados.length, 1);

    assert.equal((await app.inject({ method: 'POST', url: '/api/auth/redefinir', payload: { token, senha: 'curta' } })).statusCode, 400);
    const ok = await app.inject({ method: 'POST', url: '/api/auth/redefinir', payload: { token, senha: 'senhanova123' } });
    assert.equal(ok.statusCode, 200);
    assert.ok(ok.headers['set-cookie'], 'já entra no sistema');
    assert.equal((await app.inject({ method: 'POST', url: '/api/auth/login', payload: { email: 'dono@x.com', senha: 'senhanova123' } })).statusCode, 200);
    assert.equal((await app.inject({ method: 'POST', url: '/api/auth/login', payload: { email: 'dono@x.com', senha: 'senhaantiga1' } })).statusCode, 401);
    const deNovo = await app.inject({ method: 'POST', url: '/api/auth/redefinir', payload: { token, senha: 'outrasenha99' } });
    assert.equal(deNovo.statusCode, 400, 'link só funciona uma vez');
    assert.match(deNovo.json().erro, /expirou ou já foi usado/);
    assert.equal((await app.inject({ method: 'POST', url: '/api/auth/redefinir', payload: { token: 'x'.repeat(43), senha: 'outrasenha99' } })).statusCode, 400);
  } finally { config.appUrl = antes; }
});

test('esqueci a senha: link vence em 15 minutos, pedido novo cancela o antigo e há limite de pedidos', async () => {
  const antes = config.appUrl; config.appUrl = 'https://app.exemplo.com.br';
  try {
    const { app, db, enviados } = await montar();
    await pedir(app, 'dono@x.com');
    const t1 = enviados[0].html.match(/t=([\w-]+)/)[1];
    await pedir(app, 'dono@x.com');
    const t2 = enviados[1].html.match(/t=([\w-]+)/)[1];
    assert.equal((await app.inject({ method: 'POST', url: '/api/auth/redefinir', payload: { token: t1, senha: 'senhanova123' } })).statusCode, 400, 'link antigo cancelado');
    db.prepare('UPDATE senha_tokens SET expira_em = ?').run(Date.now() - 1);
    assert.equal((await app.inject({ method: 'POST', url: '/api/auth/redefinir', payload: { token: t2, senha: 'senhanova123' } })).statusCode, 400, 'vencido');
    await pedir(app, 'dono@x.com');
    assert.equal((await pedir(app, 'dono@x.com')).statusCode, 429);
  } finally { config.appUrl = antes; }
});
