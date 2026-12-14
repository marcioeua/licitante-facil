import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/db/index.js';
import { mapContratacao, upsertOportunidades } from '../src/services/pncp.js';
import { buscarOportunidades } from '../src/services/busca.js';
import { disputaSemPrazoNoPncp } from '../src/services/portais.js';
import { arquivarVencidas } from '../src/services/agentes.js';

const local = (ms) => new Date(Date.now() - 3 * 3600000 + ms).toISOString().slice(0, 19);
// Registro real do PNCP (10/12/2026): dispensa eletrônica do Portal de Compras Públicas, sem prazo de propostas.
const bombons = (publicada = local(-2 * 86400000)) => ({
  numeroControlePNCP: '36901264000163-1-000821/2026', objetoCompra: '[Portal de Compras Públicas] - AQUISIÇÃO DE BOMBONS PARA O PROGRAMA DE ANIVERSARIANTES DO HOSPITAL ESTADUAL DR. DÓRIO SILVA (HDDS).',
  modalidadeId: 8, modalidadeNome: 'Dispensa', modoDisputaNome: 'Não se aplica', situacaoCompraNome: 'Divulgada no PNCP',
  orgaoEntidade: { cnpj: '36901264000163', razaoSocial: 'FUNDACAO ESTADUAL DE INOVACAO EM SAUDE - INOVA CAPIXABA' },
  unidadeOrgao: { nomeUnidade: 'Fundação Inova Capixaba', ufSigla: 'ES', municipioNome: 'Vila Velha', codigoIbge: '3205200' },
  numeroCompra: '97153', anoCompra: 2026, sequencialCompra: 821, valorTotalEstimado: 1708.2, srp: false,
  dataPublicacaoPncp: publicada, dataAberturaProposta: null, dataEncerramentoProposta: null,
  linkSistemaOrigem: 'https://www.portaldecompraspublicas.com.br/processos/ES/Fundacao-Inova-Capixaba-2904/DE-97153-2026-2026-531482',
});
// Contratação direta já decidida (sem link de disputa): continua de fora.
const decidida = { ...bombons(), numeroControlePNCP: 'X-1-000001/2026', objetoCompra: 'Contratação direta de software', linkSistemaOrigem: null };
const siades = { ...bombons(), numeroControlePNCP: 'X-1-000002/2026', objetoCompra: 'Medicamentos compra direta', linkSistemaOrigem: 'http://siades.es.gov.br/compra-direta-pub/#/compra-direta-visualizacao/3915/dados-gerais' };

test('dispensa eletrônica do Portal de Compras Públicas sem prazo no PNCP entra e aparece nas abertas', () => {
  assert.equal(disputaSemPrazoNoPncp(bombons()), true);
  assert.equal(disputaSemPrazoNoPncp(decidida), false);
  assert.equal(disputaSemPrazoNoPncp(siades), false);
  assert.equal(disputaSemPrazoNoPncp({ ...bombons(), dataEncerramentoProposta: '2026-12-15T16:01:00' }), false, 'com prazo segue o normal');

  const db = openDatabase(':memory:');
  const r = mapContratacao(bombons());
  assert.equal(r.data_encerramento, null, 'não inventa a data de encerramento');
  assert.ok(r.visivel_ate);
  assert.equal(upsertOportunidades(db, [bombons(), decidida, siades].map(mapContratacao), { soAbertasOuConhecidas: true }), 1);
  const achadas = buscarOportunidades(db, { q: 'bombons' });
  assert.equal(achadas.total, 1);
  assert.equal(achadas.itens[0].orgao_nome, 'FUNDACAO ESTADUAL DE INOVACAO EM SAUDE - INOVA CAPIXABA');
  assert.equal(buscarOportunidades(db, { uf: 'ES', modalidade: 8 }).total >= 1, true);
});

test('some depois de 7 dias da publicação e sai da triagem', () => {
  const db = openDatabase(':memory:');
  upsertOportunidades(db, [mapContratacao(bombons(local(-9 * 86400000)))]);
  assert.equal(buscarOportunidades(db, { q: 'bombons' }).total, 0, 'publicada há 9 dias: não aparece mais');
  db.prepare("INSERT INTO usuarios (nome, email, senha_hash) VALUES ('U', 'u@x.com', 'x')").run();
  db.prepare("INSERT INTO negocios (usuario_id, oportunidade_id, titulo, etapa) VALUES (1, 1, 'Bombons', 'triagem')").run();
  assert.equal(arquivarVencidas(db), 1);
  assert.match(db.prepare('SELECT notas FROM negocios').get().notas, /confira no portal/);
});
