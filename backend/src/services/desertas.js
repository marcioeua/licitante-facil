// Licitações desertas (ninguém participou) e fracassadas (ninguém foi aprovado), item a item,
// com a situação oficial publicada nos Dados Abertos do Compras.gov.br. Costumam virar nova licitação
// ou compra direta (dispensa, art. 75, III, da Lei 14.133): são oportunidade para quem vende o item.
import { ftsQuery, ftsQueryOu } from './busca.js';
import { notificar } from './agentes.js';
import { completarCabecalhos } from './itens.js';

const PARTES = /^(\d{14})-\d+-0*(\d+)\/(\d{4})$/;
const SITUACOES = { deserto: ['Deserto'], fracassado: ['Fracassado'], ambos: ['Deserto', 'Fracassado'] };

export async function listarDesertas(db, q = {}, { fetchImpl = fetch } = {}) {
  const tamanho = 15;
  const pagina = Math.max(1, Number(q.pagina) || 1);
  const sits = SITUACOES[q.tipo] ?? SITUACOES.ambos;
  const p = {};
  const where = [`i.situacao IN (${sits.map((_, k) => `:s${k}`).join(',')})`];
  sits.forEach((s, k) => (p[`s${k}`] = s));
  let join = '';
  const fts = ftsQuery(q.q);
  if (fts) { join = 'JOIN itens_licitacao_fts f ON f.rowid = i.id'; where.push('itens_licitacao_fts MATCH :fts'); p.fts = fts; }
  if (/^[A-Za-z]{2}$/.test(q.uf ?? '')) { where.push('ic.uf = :uf'); p.uf = q.uf.toUpperCase(); }
  // Período: data do resultado do item (ou, sem ela, a data em que foi publicado).
  const DATA = "coalesce(i.data_resultado, substr(i.data_inclusao, 1, 10))";
  const filtroData = [];
  const datas = {};
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.de ?? '')) { filtroData.push(`${DATA} >= :de`); datas.de = q.de; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.ate ?? '')) { filtroData.push(`${DATA} <= :ate`); datas.ate = q.ate; }
  where.push(...filtroData);
  Object.assign(p, datas);
  if (q.tipoObjeto === 'produto') where.push('i.material = 1');
  else if (q.tipoObjeto === 'servico') where.push('i.material = 0');
  const base = `FROM itens_licitacao i ${join} LEFT JOIN itens_compras ic ON ic.controle = i.compra_controle WHERE ${where.join(' AND ')}`;
  const total = db.prepare(`SELECT count(DISTINCT i.compra_controle) AS n ${base}`).get(p).n;
  const pag = { ...p, lim: tamanho, off: (pagina - 1) * tamanho };
  const compras = db.prepare(`SELECT i.compra_controle AS controle, max(coalesce(i.data_resultado, substr(i.data_inclusao, 1, 10))) AS quando ${base}
    GROUP BY i.compra_controle ORDER BY quando DESC LIMIT :lim OFFSET :off`).all(pag);
  // Cabeçalho (órgão, UF, modalidade) que ainda falta: busca só os desta página.
  const faltam = compras.map((c) => c.controle).filter((c) => !db.prepare('SELECT 1 FROM itens_compras WHERE controle = ?').get(c));
  if (faltam.length) await Promise.race([completarCabecalhos(db, { fetchImpl, compras: faltam }).catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
  const cab = db.prepare('SELECT * FROM itens_compras WHERE controle = ?');
  const itensDe = db.prepare(`SELECT numero_item AS numero, descricao, quantidade, unidade, valor_estimado AS valorUnitario, situacao
    FROM itens_licitacao i WHERE compra_controle = :controle AND situacao IN (${sits.map((_, k) => `:s${k}`).join(',')})
    ${filtroData.map((f) => `AND ${f}`).join(' ')} ORDER BY numero_item`);
  const totalItens = db.prepare('SELECT count(*) AS n FROM itens_licitacao WHERE compra_controle = ?');
  const params = { ...Object.fromEntries(sits.map((s, k) => [`s${k}`, s])), ...datas };
  return {
    total, pagina, tamanho,
    compras: compras.map((c) => {
      const h = cab.get(c.controle) ?? {};
      const itens = itensDe.all({ ...params, controle: c.controle });
      const m = String(c.controle).match(PARTES);
      const valorTotal = itens.reduce((a, i) => a + (i.valorUnitario != null && i.quantidade != null ? i.valorUnitario * i.quantidade : 0), 0);
      return {
        controle: c.controle, quando: c.quando, orgao: h.orgao ?? null, orgaoCnpj: m?.[1] ?? null, uf: h.uf ?? null, municipio: h.municipio ?? null,
        modalidade: h.modalidade ?? null, numero: h.numero ?? null, ano: h.ano ?? null, objeto: h.objeto ?? null,
        desertos: itens.filter((i) => i.situacao === 'Deserto').length, fracassados: itens.filter((i) => i.situacao === 'Fracassado').length,
        totalItensCompra: totalItens.get(c.controle).n, valorTotal: valorTotal || null,
        itens: itens.slice(0, 12), maisItens: Math.max(0, itens.length - 12),
        linkPncp: m ? `https://pncp.gov.br/app/editais/${m[1]}/${m[3]}/${m[2]}` : null,
      };
    }),
  };
}

/**
 * Aviso diário: itens desertos ou fracassados (resultado nos últimos 15 dias) que combinam com os alertas do usuário.
 * Cada item é avisado uma vez por usuário. Vai para o sino e o Telegram.
 */
export function avisarDesertasDosAlertas(db, hoje) {
  const desde = new Date(new Date(`${hoje}T12:00:00Z`).getTime() - 15 * 86400000).toISOString().slice(0, 10);
  const ja = db.prepare('SELECT 1 FROM desertas_avisadas WHERE usuario_id = ? AND compra_controle = ? AND numero_item = ?');
  const marcar = db.prepare("INSERT OR IGNORE INTO desertas_avisadas (usuario_id, compra_controle, numero_item, avisado_em) VALUES (?, ?, ?, datetime('now'))");
  let usuarios = 0;
  for (const a of db.prepare('SELECT * FROM alertas ORDER BY usuario_id').all()) {
    const fts = ftsQueryOu(a.palavras);
    if (!fts) continue;
    const tipo = a.tipo_objeto === 'produto' ? 'AND i.material = 1' : a.tipo_objeto === 'servico' ? 'AND i.material = 0' : '';
    const ufs = JSON.parse(a.ufs ?? '[]');
    const filtroUf = ufs.length ? `AND ic.uf IN (${ufs.map(() => '?').join(',')})` : '';
    const achados = db.prepare(`SELECT i.compra_controle, i.numero_item, i.descricao, i.situacao, i.quantidade, i.unidade, i.valor_estimado, ic.orgao, ic.uf
      FROM itens_licitacao_fts f JOIN itens_licitacao i ON i.id = f.rowid LEFT JOIN itens_compras ic ON ic.controle = i.compra_controle
      WHERE itens_licitacao_fts MATCH ? AND i.situacao IN ('Deserto', 'Fracassado') AND coalesce(i.data_resultado, substr(i.data_inclusao, 1, 10)) >= ? ${tipo} ${filtroUf}
      ORDER BY i.data_resultado DESC LIMIT 50`).all(fts, desde, ...ufs.map((u) => u.toUpperCase()))
      .filter((x) => !ja.get(a.usuario_id, x.compra_controle, x.numero_item));
    if (!achados.length) continue;
    const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const linhas = achados.slice(0, 6).map((x) => `• ${x.situacao === 'Deserto' ? 'Deserto' : 'Fracassado'}: ${String(x.descricao).split(/[,;:]/)[0].slice(0, 60)}`
      + `${x.quantidade != null ? ` — ${Number(x.quantidade).toLocaleString('pt-BR')} ${(x.unidade ?? 'un.').toLowerCase()}` : ''}${x.valor_estimado != null ? ` × ${brl(x.valor_estimado)}` : ''}`
      + `${x.orgao ? ` (${x.orgao.slice(0, 40)}${x.uf ? `/${x.uf}` : ''})` : ''}`);
    if (achados.length > 6) linhas.push(`… e mais ${achados.length - 6} item(ns).`);
    linhas.push('Ninguém levou esses itens: o órgão costuma repetir a licitação ou comprar por dispensa. Vale ficar de olho.');
    notificar(db, {
      usuarioId: a.usuario_id, agente: 'desertas', tipo: 'mudanca',
      titulo: `${achados.length} item(ns) deserto(s)/fracassado(s) do seu alerta "${a.nome}"`,
      mensagem: linhas.join('\n'), link: `/desertas?q=${encodeURIComponent(a.palavras.split(',')[0].trim())}`,
    });
    for (const x of achados) marcar.run(a.usuario_id, x.compra_controle, x.numero_item);
    usuarios++;
  }
  return usuarios;
}
