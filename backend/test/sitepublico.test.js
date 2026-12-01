import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../src/app.js';
import { openDatabase } from '../src/db/index.js';
import { config } from '../src/config.js';
import { carregarArtigos } from '../src/publico/rotas.js';
import { markdownParaHtml } from '../src/publico/markdown.js';

async function montar() {
  const dir = mkdtempSync(join(tmpdir(), 'spa-'));
  writeFileSync(join(dir, 'index.html'), '<html>APP</html>');
  writeFileSync(join(dir, 'favicon.svg'), '<svg/>');
  const antes = config.frontendDist;
  config.frontendDist = dir;
  const db = openDatabase(':memory:');
  const app = await buildApp({ db, ia: null, telegram: null, whatsapp: null });
  config.frontendDist = antes;
  return { app, db };
}

test('site público: páginas abertas ao Google, sistema em /app/ sem indexação', async () => {
  const { app } = await montar();
  const artigos = carregarArtigos();
  assert.ok(artigos.length >= 20, 'tem artigos');
  const paginas = ['/', '/artigos', '/calculadora-de-preco-para-licitacao', '/licitacoes-desertas', '/sobre', '/contato', '/politica-de-privacidade', '/termos-de-uso', ...artigos.map((a) => `/artigos/${a.slug}`)];
  for (const url of paginas) {
    const r = await app.inject({ method: 'GET', url });
    assert.equal(r.statusCode, 200, url);
    assert.match(r.headers['content-type'], /text\/html/, url);
    assert.equal(r.headers['x-robots-tag'], undefined, `${url} deve ser indexável`);
    assert.match(r.body, /<h1>/, url);
    assert.match(r.body, /politica-de-privacidade/, url);
  }
  // Links internos dos artigos apontam para páginas que existem.
  const existentes = new Set(paginas);
  for (const a of artigos) {
    for (const [, href] of markdownParaHtml(a.corpo).matchAll(/href="(\/[^"#]*)"/g)) assert.ok(existentes.has(href), `${a.slug} → ${href}`);
  }
  const appr = await app.inject({ method: 'GET', url: '/app/' });
  assert.match(appr.body, /APP/);
  assert.match(appr.headers['x-robots-tag'], /noindex/);
  assert.match((await app.inject({ method: 'GET', url: '/api/saude' })).headers['x-robots-tag'], /noindex/);
  assert.equal((await app.inject({ method: 'GET', url: '/app' })).headers.location, '/app/');
  assert.equal((await app.inject({ method: 'GET', url: '/favicon.svg' })).statusCode, 200);

  const robots = (await app.inject({ method: 'GET', url: '/robots.txt' })).body;
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Disallow: \/app\//);
  assert.match(robots, /Sitemap: .*\/sitemap\.xml/);
  const mapa = (await app.inject({ method: 'GET', url: '/sitemap.xml' })).body;
  assert.match(mapa, /<urlset/);
  assert.match(mapa, /\/artigos\/o-que-e-licitacao<\/loc>/);
  assert.doesNotMatch(mapa, /\/app\//);
  assert.equal((await app.inject({ method: 'GET', url: '/artigos/nao-existe' })).statusCode, 404);
  const calc = await app.inject({ method: 'GET', url: '/ferramentas/calculadora.js' });
  assert.equal(calc.statusCode, 200);
  assert.match(calc.body, /export function precoParaMargem/);
});

test('ads.txt e anúncios só aparecem com ADSENSE_CLIENT válido', async () => {
  const { app } = await montar();
  delete process.env.ADSENSE_CLIENT;
  assert.equal((await app.inject({ method: 'GET', url: '/ads.txt' })).statusCode, 404);
  assert.doesNotMatch((await app.inject({ method: 'GET', url: '/' })).body, /adsbygoogle/);
  process.env.ADSENSE_CLIENT = 'ca-pub-1234567890123456';
  try {
    assert.equal((await app.inject({ method: 'GET', url: '/ads.txt' })).body, 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
    assert.match((await app.inject({ method: 'GET', url: '/' })).body, /adsbygoogle\.js\?client=ca-pub-1234567890123456/);
    process.env.ADSENSE_CLIENT = 'ca-pub-123"><script>';
    assert.equal((await app.inject({ method: 'GET', url: '/ads.txt' })).statusCode, 404);
  } finally { delete process.env.ADSENSE_CLIENT; }
});

test('SITE_PUBLICO=false esconde tudo do Google', async () => {
  const { app } = await montar();
  process.env.SITE_PUBLICO = 'false';
  try {
    assert.match((await app.inject({ method: 'GET', url: '/artigos' })).headers['x-robots-tag'], /noindex/);
    assert.match((await app.inject({ method: 'GET', url: '/robots.txt' })).body, /Disallow: \/\n/);
  } finally { delete process.env.SITE_PUBLICO; }
});

test('contato: grava a mensagem, avisa o dono e barra robôs e excesso', async () => {
  const { app, db } = await montar();
  db.prepare("INSERT INTO usuarios (nome, email, senha_hash) VALUES ('Dono', 'd@x.com', 'x')").run();
  const enviar = (corpo, ip = '1.1.1.1') => app.inject({ method: 'POST', url: '/contato', remoteAddress: ip, headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: new URLSearchParams(corpo).toString() });
  let r = await enviar({ nome: 'Ana', email: 'ana@ex.com', mensagem: 'Quero saber dos planos <b>' });
  assert.equal(r.statusCode, 200);
  assert.match(r.body, /Mensagem enviada/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM site_contatos').get().n, 1);
  const n = db.prepare("SELECT * FROM notificacoes WHERE tipo = 'contato'").get();
  assert.match(n.titulo, /Ana/);
  r = await enviar({ nome: 'Robô', email: 'r@ex.com', mensagem: 'spam spam', site: 'http://spam' });
  assert.equal(r.statusCode, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM site_contatos').get().n, 1, 'robô não grava');
  r = await enviar({ nome: 'A', email: 'invalido', mensagem: 'oi' });
  assert.equal(r.statusCode, 400);
  assert.match(r.body, /e-mail válido/);
  for (let i = 0; i < 4; i += 1) await enviar({ nome: 'Ana', email: 'ana@ex.com', mensagem: `mensagem ${i}` }, '2.2.2.2');
  await enviar({ nome: 'Ana', email: 'ana@ex.com', mensagem: 'mensagem 5' }, '2.2.2.2');
  r = await enviar({ nome: 'Ana', email: 'ana@ex.com', mensagem: 'mensagem 6' }, '2.2.2.2');
  assert.equal(r.statusCode, 400);
  assert.match(r.body, /Muitas mensagens/);
});
