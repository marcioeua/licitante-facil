import { test } from 'node:test';
import assert from 'node:assert/strict';
const { openDatabase } = await import('../src/db/index.js');
const { upsertOportunidades, mapContratacao } = await import('../src/services/pncp.js');
const { buscarOportunidades } = await import('../src/services/busca.js');

test('filtro por tipo de órgão: federal, estadual, distrital, prefeituras e câmaras', () => {
  const db = openDatabase(':memory:');
  const reg = (seq, razao, esferaId, poderId) => mapContratacao({ numeroControlePNCP: `T-${seq}`, objetoCompra: `Compra ${seq}`, modalidadeId: 6, anoCompra: 2026, sequencialCompra: seq,
    srp: false, dataPublicacaoPncp: '2026-12-01T10:00:00', dataEncerramentoProposta: '2099-01-01T09:00:00',
    orgaoEntidade: { cnpj: String(seq).padStart(14, '0'), razaoSocial: razao, esferaId, poderId }, unidadeOrgao: { ufSigla: 'PR', municipioNome: 'Curitiba' } });
  upsertOportunidades(db, [
    reg(1, 'MINISTERIO DA SAUDE', 'F', 'E'),
    reg(2, 'ESTADO DO PARANA', 'E', 'E'),
    reg(3, 'DISTRITO FEDERAL', 'D', 'E'),
    reg(4, 'MUNICIPIO DE CURITIBA', 'M', 'E'),
    reg(5, 'CAMARA MUNICIPAL DE CURITIBA', 'M', 'L'),
    reg(6, 'PREFEITURA MUNICIPAL DE X', null, null),
    reg(7, 'CÂMARA MUNICIPAL DE Y', null, null),
  ]);
  const orgaos = (tipoOrgao) => buscarOportunidades(db, { tipoOrgao, tamanho: 50 }).itens.map((o) => o.orgao_nome).sort();
  assert.deepEqual(orgaos('federal'), ['MINISTERIO DA SAUDE']);
  assert.deepEqual(orgaos('estadual'), ['ESTADO DO PARANA']);
  assert.deepEqual(orgaos('distrital'), ['DISTRITO FEDERAL']);
  assert.deepEqual(orgaos('prefeitura'), ['MUNICIPIO DE CURITIBA', 'PREFEITURA MUNICIPAL DE X']);
  assert.deepEqual(orgaos('camara'), ['CAMARA MUNICIPAL DE CURITIBA', 'CÂMARA MUNICIPAL DE Y']);
  assert.equal(orgaos('federal,prefeitura').length, 3);
  assert.equal(orgaos('').length, 7, 'sem filtro: todos');
  assert.equal(orgaos('qualquer').length, 7, 'valor desconhecido é ignorado');
});

test('alerta guarda o tipo de órgão e a prévia respeita o filtro', async () => {
  const { buildApp } = await import('../src/app.js');
  const db = openDatabase(':memory:');
  const reg = (seq, razao, esferaId, poderId) => mapContratacao({ numeroControlePNCP: `A-${seq}`, objetoCompra: 'Aquisição de material de limpeza', modalidadeId: 6, anoCompra: 2026, sequencialCompra: seq,
    srp: false, dataPublicacaoPncp: '2026-12-01T10:00:00', dataEncerramentoProposta: '2099-01-01T09:00:00',
    orgaoEntidade: { cnpj: String(seq).padStart(14, '0'), razaoSocial: razao, esferaId, poderId }, unidadeOrgao: { ufSigla: 'PR', municipioNome: 'Curitiba' } });
  upsertOportunidades(db, [reg(1, 'MUNICIPIO DE CURITIBA', 'M', 'E'), reg(2, 'UNIVERSIDADE FEDERAL DO PARANA', 'F', 'E'), reg(3, 'ESTADO DO PARANA', 'E', 'E')]);
  const app = await buildApp({ db, serveFrontend: false, ia: null, whatsapp: null, telegram: null });
  const cookie = (await app.inject({ method: 'POST', url: '/api/auth/cadastro', payload: { nome: 'Teste', email: 'o@e.com', senha: 'senha-segura-1' } })).headers['set-cookie'].split(';')[0];
  const req = (method, url, payload) => app.inject({ method, url, payload, headers: { cookie } });
  let r = await req('POST', '/api/alertas', { nome: 'Limpeza prefeituras', palavras: 'limpeza', tipos_orgao: ['prefeitura', 'federal'] });
  assert.equal(r.statusCode, 201);
  const alerta = r.json();
  assert.deepEqual(alerta.tipos_orgao, ['prefeitura', 'federal']);
  r = await req('GET', `/api/alertas/${alerta.id}/resultados`);
  assert.deepEqual(r.json().itens.map((o) => o.orgao_nome).sort(), ['MUNICIPIO DE CURITIBA', 'UNIVERSIDADE FEDERAL DO PARANA']);
  r = await req('PUT', `/api/alertas/${alerta.id}`, { nome: 'Limpeza', palavras: 'limpeza', tipos_orgao: [] });
  assert.deepEqual(r.json().tipos_orgao, []);
  assert.equal((await req('GET', `/api/alertas/${alerta.id}/resultados`)).json().itens.length, 3, 'vazio = todos os órgãos');
  assert.equal((await req('POST', '/api/alertas', { nome: 'X', palavras: 'limpeza', tipos_orgao: ['ong'] })).statusCode, 400);
});
