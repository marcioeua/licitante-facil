import { test } from 'node:test';
import assert from 'node:assert/strict';

const { openDatabase } = await import('../src/db/index.js');
const { importarItensDoDia, proximoDiaItens, buscarItens, importarItensDasOportunidades, completarCabecalhos } = await import('../src/services/itens.js');
const { _definirMedidorDisco } = await import('../src/services/historico.js');
_definirMedidorDisco(() => ({ total: 1e6, livre: 1e6, usoPct: 0 }));

const C1 = '00394502000144-1-001752/2026';
const C2 = '12200150000128-1-000083/2026';
const item = (compra, n, desc, extra = {}) => ({ numeroControlePNCPCompra: compra, numeroItemPncp: n, descricaoResumida: desc.split(' ')[0], descricaodetalhada: desc,
  materialOuServico: 'M', unidadeMedida: 'Unidade', quantidade: 10, valorUnitarioEstimado: 100, situacaoCompraItemNome: 'Em andamento', temResultado: false,
  dataInclusaoPncp: '2026-10-20T10:00:00', orgaoEntidadeCnpj: compra.slice(0, 14), ...extra });

test('busca por item: importa o dia (data final + 1), pagina e pesquisa com filtros e cabeçalho', async () => {
  const db = openDatabase(':memory:');
  const urls = [];
  const fake = async (url) => {
    const u = new URL(String(url));
    urls.push(u);
    if (u.pathname.includes('2_consultarItens')) {
      assert.equal(u.searchParams.get('dataInclusaoPncpInicial'), '2026-10-20');
      assert.equal(u.searchParams.get('dataInclusaoPncpFinal'), '2026-10-21');
      if (u.searchParams.get('pagina') === '1') return Response.json({ resultado: [item(C1, 1, 'Ventilador de parede 60 cm oscilante'), item(C1, 2, 'Extensão elétrica')], paginasRestantes: 1 });
      return Response.json({ resultado: [item(C2, 1, 'Ventiladores de teto', { situacaoCompraItemNome: 'Homologado', temResultado: true, codFornecedor: '39.872.041/0001-03', nomeFornecedor: 'ECO CLEAN', valorUnitarioResultado: 89.5, dataResultado: '2026-10-25 00:00:00.0000000' })], paginasRestantes: 0 });
    }
    if (u.pathname.includes('1.1_consultarContratacoes')) {
      const c = u.searchParams.get('codigo');
      return Response.json({ resultado: [{ orgaoEntidadeRazaoSocial: c === C1 ? 'COMANDO DA MARINHA' : 'PREFEITURA DE X', unidadeOrgaoNomeUnidade: 'UASG', unidadeOrgaoUfSigla: c === C1 ? 'RJ' : 'MG',
        unidadeOrgaoMunicipioNome: 'Cidade', modalidadeNome: 'Dispensa', numeroCompra: '25', anoCompraPncp: '2026', dataAberturaPropostaPncp: '2026-10-21T08:00:00', dataEncerramentoPropostaPncp: '2099-01-01T08:00:00', srp: 'False' }] });
    }
    return new Response(null, { status: 404 });
  };
  assert.equal(await importarItensDoDia(db, '2026-10-20', { fetchImpl: fake, pausaMs: 0 }), 3);
  let r = await buscarItens(db, { q: 'ventilador' }, { fetchImpl: fake });
  assert.equal(r.total, 2);
  const marinha = r.itens.find((i) => i.compra === C1);
  assert.deepEqual([marinha.orgao, marinha.uf, marinha.modalidade, marinha.item, marinha.portal], ['COMANDO DA MARINHA', 'RJ', 'Dispensa', 1, 'Compras.gov.br']);
  const hom = r.itens.find((i) => i.compra === C2);
  assert.deepEqual([hom.situacao, hom.fornecedorNi, hom.fornecedorNome, hom.valorResultado, hom.dataResultado], ['Homologado', '39872041000103', 'ECO CLEAN', 89.5, '2026-10-25']);
  assert.match(hom.linkPncp, /editais\/12200150000128\/2026\/83$/);
  const chamadas = urls.length;
  r = await buscarItens(db, { q: 'ventilador', uf: 'RJ' }, { fetchImpl: fake });
  assert.deepEqual(r.itens.map((i) => i.compra), [C1]);
  assert.equal(urls.length, chamadas, 'cabeçalho já guardado');
  r = await buscarItens(db, { q: 'ventilador', situacao: 'homologados' }, { fetchImpl: fake });
  assert.deepEqual(r.itens.map((i) => i.compra), [C2]);
  r = await buscarItens(db, { q: 'ventilador', situacao: 'abertas' }, { fetchImpl: fake });
  assert.deepEqual(r.itens.map((i) => i.compra), [C1]);
  assert.equal((await buscarItens(db, { q: 'geladeira' }, { fetchImpl: fake })).total, 0);
});

test('busca por item: ordem dos dias e itens das licitações abertas pelo PNCP', async () => {
  const db = openDatabase(':memory:');
  const agora = new Date('2026-11-09T12:00:00Z');
  assert.equal(proximoDiaItens(db, agora), '2026-11-08');
  db.prepare("INSERT INTO itens_dias VALUES ('2026-11-08', 1, '2026-11-09 11:00:00'), ('2026-11-09', 1, '2026-11-09 11:00:00'), ('2026-11-01', 1, '2026-11-01 11:00:00')").run();
  assert.equal(proximoDiaItens(db, agora), '2026-11-01', 'reimporta dia recente antigo (situação muda)');
  db.prepare("UPDATE itens_dias SET importado_em = '2026-11-09 10:00:00' WHERE dia = '2026-11-01'").run();
  assert.equal(proximoDiaItens(db, agora), '2026-11-07');

  db.prepare(`INSERT INTO oportunidades (numero_controle_pncp, objeto, orgao_nome, uf, modalidade, numero_compra, ano_compra, data_publicacao, data_abertura, data_encerramento, link_origem)
    VALUES ('83102277000152-1-000054/2026', 'Aquisição de ventiladores', 'PREFEITURA MUNICIPAL DE ITAQUI', 'RS', 'Dispensa', '054', 2026, '2026-11-03T10:00:00', '2026-11-04T08:00:00', '2099-01-01T00:00:00', 'https://www.portaldecompraspublicas.com.br/processos/rs/x')`).run();
  const fake = async (url) => {
    assert.match(String(url), /\/api\/pncp\/v1\/orgaos\/83102277000152\/compras\/2026\/54\/itens/);
    return Response.json([{ numeroItem: 1, descricao: 'Ventilador de parede industrial oscilante', materialOuServico: 'M', unidadeMedida: 'UN', quantidade: 15, valorUnitarioEstimado: 450, situacaoCompraItemNome: 'Em andamento' }]);
  };
  const r = await importarItensDasOportunidades(db, { fetchImpl: fake });
  assert.deepEqual([r.feitas, r.falhas], [1, 0]);
  assert.equal((await importarItensDasOportunidades(db, { fetchImpl: fake })).fila, 0, 'não busca de novo');
  const b = await buscarItens(db, { q: 'ventilador', situacao: 'abertas', uf: 'RS' }, { fetchImpl: fake });
  assert.equal(b.total, 1);
  assert.deepEqual([b.itens[0].orgao, b.itens[0].quantidade, b.itens[0].unidade, b.itens[0].portal, b.itens[0].publicacao], ['PREFEITURA MUNICIPAL DE ITAQUI', 15, 'UN', 'Portal de Compras Públicas', '2026-11-03T10:00:00']);
  assert.ok(b.itens[0].oportunidadeId);
  assert.equal(await completarCabecalhos(db, { fetchImpl: fake }), 0);
});

test('Agente Fornecedor usa a base de itens guardada (funciona com o PNCP fora do ar)', async () => {
  const { fornecedoresDoItem } = await import('../src/services/fornecedores.js');
  const { gravarItens } = await import('../src/services/itens.js');
  const db = openDatabase(':memory:');
  const it = (n, ni, nome, valor) => ({ compra: `11111111000111-1-0000${n}/2026`, numero: 1, descricao: 'Papel A4 75g resma 500 folhas', material: 1, unidade: 'Resma',
    quantidade: 10, estimado: 30, situacao: 'Homologado', criterio: null, beneficio: null, fornecedorNi: ni, fornecedorNome: nome, valorResultado: valor,
    quantidadeResultado: 10, dataResultado: `2026-10-0${n}`, dataInclusao: '2026-09-01T10:00:00', orgaoCnpj: '11111111000111' });
  gravarItens(db, [it(1, '22222222000122', 'PAPELARIA A', 21.5), it(2, '22222222000122', 'PAPELARIA A', 23), it(3, '33333333000133', 'COMERCIAL B', 25)]);
  const pncpFora = async () => new Response('fora', { status: 503 });
  const t = Date.now();
  const r = await fornecedoresDoItem(db, 'Papel A4 sulfite 75g', { fetchImpl: pncpFora });
  assert.ok(Date.now() - t < 5000, 'responde rápido');
  assert.equal(r.q, 'papel a4');
  assert.deepEqual(r.fornecedores.map((f) => [f.nome, f.vitorias, f.menorPreco]), [['PAPELARIA A', 2, 21.5], ['COMERCIAL B', 1, 25]]);
  assert.equal(r.grupos[0].unidade, 'Resma');
  assert.equal(r.grupos[0].mediana, 23);
});

test('Fornecedores: busca digitada sem resultado tenta a palavra principal', async () => {
  const { fornecedoresDoItem } = await import('../src/services/fornecedores.js');
  const { gravarItens } = await import('../src/services/itens.js');
  const db = openDatabase(':memory:');
  gravarItens(db, [{ compra: '11111111000111-1-000001/2026', numero: 1, descricao: 'Ventilador de coluna 40cm', material: 1, unidade: 'Unidade', quantidade: 5, estimado: 300,
    situacao: 'Homologado', criterio: null, beneficio: null, fornecedorNi: '22222222000122', fornecedorNome: 'LOJA A', valorResultado: 250, quantidadeResultado: 5,
    dataResultado: '2026-10-01', dataInclusao: '2026-09-01T10:00:00', orgaoCnpj: '11111111000111' }]);
  const fora = async () => new Response('fora', { status: 503 });
  const exato = await fornecedoresDoItem(db, 'ventilador de parede 60cm', { q: 'ventilador de parede 60cm', fetchImpl: fora });
  assert.equal(exato.fornecedores.length, 0, 'sem reduzir, respeita o que foi digitado');
  const r = await fornecedoresDoItem(db, 'ventilador de parede 60cm', { q: 'ventilador de parede 60cm', fetchImpl: fora, reduzir: true });
  assert.deepEqual([r.q, r.fornecedores[0]?.nome], ['ventilador', 'LOJA A']);
});

test('busca entende singular e plural (material/materiais, papel/papéis, licitação/licitações)', async () => {
  const { ftsQuery, raiz } = await import('../src/services/busca.js');
  assert.equal(raiz('materiais'), raiz('material'));
  assert.equal(raiz('papeis'), raiz('papel'));
  assert.equal(raiz('licitacoes'), raiz('licitacao'));
  assert.equal(raiz('copos'), 'copo');
  assert.equal(ftsQuery('Material de Limpeza'), '"materi"* "limpeza"*', 'ignora "de"');
  assert.equal(ftsQuery('de'), '"de"*', 'só palavrinha: mantém');
});

test('licitações desertas e fracassadas agrupadas por compra', async () => {
  const { listarDesertas } = await import('../src/services/desertas.js');
  const { gravarItens } = await import('../src/services/itens.js');
  const db = openDatabase(':memory:');
  const it = (compra, n, desc, situacao) => ({ compra, numero: n, descricao: desc, material: 1, unidade: 'Unidade', quantidade: 10, estimado: 50, situacao,
    criterio: null, beneficio: null, fornecedorNi: null, fornecedorNome: null, valorResultado: null, quantidadeResultado: null, dataResultado: '2026-11-10', dataInclusao: '2026-10-01T10:00:00', orgaoCnpj: compra.slice(0, 14) });
  gravarItens(db, [it(C1, 1, 'Ventilador de parede', 'Deserto'), it(C1, 2, 'Ventilador de teto', 'Fracassado'), it(C1, 3, 'Extensão', 'Homologado'), it(C2, 1, 'Papel A4', 'Deserto')]);
  db.prepare("INSERT INTO itens_compras (controle, orgao, uf, modalidade, numero, ano, buscado_em) VALUES (?, 'COMANDO DA MARINHA', 'RJ', 'Pregão - Eletrônico', '90010', 2026, datetime('now')), (?, 'PREFEITURA X', 'MG', 'Dispensa', '5', 2026, datetime('now'))").run(C1, C2);
  let r = await listarDesertas(db, {}, { fetchImpl: async () => new Response(null, { status: 404 }) });
  assert.equal(r.total, 2);
  const marinha = r.compras.find((c) => c.controle === C1);
  assert.deepEqual([marinha.desertos, marinha.fracassados, marinha.totalItensCompra, marinha.valorTotal, marinha.uf], [1, 1, 3, 1000, 'RJ']);
  r = await listarDesertas(db, { q: 'ventiladores', tipo: 'deserto' });
  assert.deepEqual(r.compras.map((c) => [c.controle, c.itens.length]), [[C1, 1]]);
  r = await listarDesertas(db, { uf: 'MG' });
  assert.deepEqual(r.compras.map((c) => c.controle), [C2]);
  r = await listarDesertas(db, { de: '2026-11-01', ate: '2026-11-30' });
  assert.equal(r.total, 2, 'resultado dentro do período');
  r = await listarDesertas(db, { de: '2026-11-11' });
  assert.equal(r.total, 0, 'resultado antes do período fica de fora');
  r = await listarDesertas(db, { ate: '2026-11-09', de: 'lixo' });
  assert.equal(r.total, 0);
});

test('aviso de itens desertos que combinam com o alerta (uma vez por item)', async () => {
  const { avisarDesertasDosAlertas } = await import('../src/services/desertas.js');
  const { gravarItens } = await import('../src/services/itens.js');
  const db = openDatabase(':memory:');
  db.prepare("INSERT INTO usuarios (nome, email, senha_hash) VALUES ('M', 'm@e.com', 'x')").run();
  db.prepare("INSERT INTO alertas (usuario_id, nome, palavras, tipo_objeto) VALUES (1, 'Ventiladores', 'ventilador', 'produto')").run();
  const it = (compra, n, desc, situacao, material = 1, data = '2026-11-25') => ({ compra, numero: n, descricao: desc, material, unidade: 'Unidade', quantidade: 12, estimado: 395, situacao,
    criterio: null, beneficio: null, fornecedorNi: null, fornecedorNome: null, valorResultado: null, quantidadeResultado: null, dataResultado: data, dataInclusao: '2026-11-01T10:00:00', orgaoCnpj: compra.slice(0, 14) });
  gravarItens(db, [it(C1, 1, 'Ventilador de teto, aço', 'Deserto'), it(C1, 2, 'Ventiladores de parede', 'Fracassado'), it(C2, 1, 'Ventilador industrial', 'Homologado'),
    it(C2, 2, 'Manutenção de ventilador', 'Deserto', 0), it(C2, 3, 'Ventilador antigo', 'Deserto', 1, '2026-09-01')]);
  assert.equal(avisarDesertasDosAlertas(db, '2026-11-29'), 1);
  const n = db.prepare("SELECT titulo, mensagem, link FROM notificacoes WHERE agente = 'desertas'").get();
  assert.match(n.titulo, /^2 item\(ns\) deserto\(s\)\/fracassado\(s\) do seu alerta "Ventiladores"/);
  assert.match(n.mensagem, /Deserto: Ventilador de teto — 12 unidade × R\$\s?395,00/);
  assert.doesNotMatch(n.mensagem, /industrial|Manutenção|antigo/, 'homologado, serviço e resultado antigo ficam fora');
  assert.equal(n.link, '/desertas?q=ventilador');
  assert.equal(avisarDesertasDosAlertas(db, '2026-11-29'), 0, 'não repete');
});
