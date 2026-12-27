import { nivelRisco } from './capag.js';
// Busca de oportunidades com texto livre (FTS5) e filtros.

/** Transforma o texto digitado em consulta FTS5 segura: cada termo vira prefixo. */
/**
 * Raiz da palavra para buscar singular e plural juntos (busca por prefixo):
 * "materiais"/"material" → "materi", "papéis"/"papel" → "pap", "licitações"/"licitação" → "licitac", "copos" → "copo".
 */
export function raiz(t) {
  if (t.length <= 3 || /\d/.test(t)) return t;
  let r = t;
  const tirar = (re) => { const x = r.replace(re, ''); if (x.length >= 3 && x !== r) { r = x; return true; } return false; };
  // Plural primeiro (ões, ais, eis, ...), depois o fim do singular que muda no plural (al/el/il/ol, ão).
  if (!tirar(/(oes|aes|ais|eis|ois|is)$/)) if (!tirar(/es$/) || r.length < 4) tirar(/s$/);
  if (!/(oes|aes|ais|eis|ois)$/.test(t)) {
    if (/[aeio]l$/.test(r)) tirar(/[aeio]l$/);
    else if (/ao$/.test(r) && r.length >= 6) tirar(/ao$/);
  }
  return r;
}

// Palavrinhas que não ajudam a achar nada ("material DE limpeza") e só deixam a busca lenta.
const PALAVRAS_VAZIAS = new Set(['a', 'o', 'as', 'os', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas', 'para', 'pra', 'com', 'por', 'um', 'uma', 'ou', 'ao', 'aos', 'que']);

export function ftsQuery(texto) {
  const todos = String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .match(/[a-z0-9]+/g);
  if (!todos?.length) return null;
  const uteis = todos.filter((t) => !PALAVRAS_VAZIAS.has(t));
  return (uteis.length ? uteis : todos).map((t) => `"${raiz(t)}"*`).join(' ');
}

/** Palavras de um alerta: separadas por vírgula; qualquer uma delas basta (OU). */
export function ftsQueryOu(palavras) {
  const grupos = String(palavras ?? '')
    .split(',')
    .map((p) => ftsQuery(p))
    .filter(Boolean)
    .map((q) => `(${q})`);
  return grupos.length ? grupos.join(' OR ') : null;
}

export function buscarOportunidades(db, filtros = {}, usuarioId = null) {
  const where = [];
  const params = {};
  let join = '';

  const q = filtros.palavrasOu ? ftsQueryOu(filtros.palavrasOu) : ftsQuery(filtros.q);
  if (q) {
    join = 'JOIN oportunidades_fts f ON f.rowid = o.id';
    where.push('oportunidades_fts MATCH :q');
    params.q = q;
  }
  const lista = (v) => (Array.isArray(v) ? v : v ? String(v).split(',') : []).filter(Boolean);
  const ufs = lista(filtros.uf);
  if (ufs.length) {
    where.push(`o.uf IN (${ufs.map((_, i) => `:uf${i}`).join(',')})`);
    ufs.forEach((u, i) => (params[`uf${i}`] = u.toUpperCase()));
  }
  // Cidades no formato "UF:Município" (o mesmo nome existe em vários estados).
  const cidades = lista(filtros.municipio)
    .map((c) => String(c).split(':'))
    .filter(([uf, nome]) => uf && nome);
  if (cidades.length) {
    where.push('(' + cidades.map((_, i) => `(o.uf = :cuf${i} AND o.municipio = :cmun${i} COLLATE NOCASE)`).join(' OR ') + ')');
    cidades.forEach(([uf, nome], i) => {
      params[`cuf${i}`] = uf.toUpperCase();
      params[`cmun${i}`] = nome;
    });
  }
  // Tipo de órgão (esfera e poder informados pelo PNCP). Registros antigos sem esfera: pelo nome do órgão.
  const camaraPeloNome = "(o.orgao_nome LIKE '%CAMARA MUNICIPAL%' OR o.orgao_nome LIKE '%CÂMARA MUNICIPAL%')";
  const TIPOS_ORGAO = {
    federal: "o.esfera = 'F'",
    estadual: "o.esfera = 'E'",
    distrital: "o.esfera = 'D'",
    prefeitura: `((o.esfera = 'M' AND coalesce(o.poder, 'E') <> 'L') OR (o.esfera IS NULL AND (o.orgao_nome LIKE '%MUNICIPIO%' OR o.orgao_nome LIKE '%MUNICÍPIO%' OR o.orgao_nome LIKE '%PREFEITURA%') AND NOT ${camaraPeloNome}))`,
    camara: `((o.esfera = 'M' AND o.poder = 'L') OR (o.esfera IS NULL AND ${camaraPeloNome}))`,
  };
  const tiposOrgao = lista(filtros.tipoOrgao).filter((t) => TIPOS_ORGAO[t]);
  if (tiposOrgao.length) where.push(`(${tiposOrgao.map((t) => TIPOS_ORGAO[t]).join(' OR ')})`);
  const mods = lista(filtros.modalidade).map(Number).filter(Number.isFinite);
  if (mods.length) {
    where.push(`o.modalidade_id IN (${mods.map((_, i) => `:m${i}`).join(',')})`);
    mods.forEach((m, i) => (params[`m${i}`] = m));
  }
  if (filtros.valorMin != null && filtros.valorMin !== '') {
    where.push('o.valor_estimado >= :vmin');
    params.vmin = Number(filtros.valorMin);
  }
  if (filtros.valorMax != null && filtros.valorMax !== '') {
    where.push('o.valor_estimado <= :vmax');
    params.vmax = Number(filtros.valorMax);
  }
  if (filtros.abertas !== false && filtros.abertas !== 'false') {
    // Sem prazo de propostas = compra direta já decidida (ex.: dispensa "sem disputa"): ninguém pode participar.
    // Exceção: dispensa eletrônica aberta em portal que não mandou o prazo ao PNCP (visivel_ate).
    where.push(`(o.data_encerramento >= strftime('%Y-%m-%dT%H:%M:%S','now','localtime')
      OR (o.data_encerramento IS NULL AND o.visivel_ate >= strftime('%Y-%m-%dT%H:%M:%S','now','localtime')))`);
  }
  if (filtros.publicadasDesde) {
    where.push('o.importado_em > :desde');
    params.desde = filtros.publicadasDesde;
  }
  if (filtros.srp === true || filtros.srp === 'true') where.push('o.registro_preco = 1');
  if (filtros.encerraDepoisDe) {
    // data_encerramento está no horário de Brasília (sem fuso).
    where.push("o.data_encerramento >= :encDepois");
    params.encDepois = new Date(new Date(filtros.encerraDepoisDe).getTime() - 3 * 3600000).toISOString().slice(0, 19);
  }
  if (filtros.comResumo) where.push('o.id IN (SELECT oportunidade_id FROM edital_resumos)');
  // Produto ou serviço: pelos itens oficiais do PNCP (material/serviço) quando já guardados; senão, pelas palavras do objeto.
  if (filtros.tipoObjeto === 'produto' || filtros.tipoObjeto === 'servico') {
    const temItem = (m) => `EXISTS (SELECT 1 FROM itens_licitacao il WHERE il.compra_controle = o.numero_controle_pncp AND il.material = ${m})`;
    const semItens = 'NOT EXISTS (SELECT 1 FROM itens_licitacao il WHERE il.compra_controle = o.numero_controle_pncp AND il.material IS NOT NULL)';
    const palavrasProduto = "(o.objeto LIKE '%aquisi%' OR o.objeto LIKE '%fornecimento%' OR o.objeto LIKE '%compra de%' OR o.objeto LIKE '%material%' OR o.objeto LIKE '%materiais%' OR o.objeto LIKE '%equipamento%' OR o.objeto LIKE '%medicamento%' OR o.objeto LIKE '%genero%' OR o.objeto LIKE '%gênero%')";
    const palavrasServico = "(o.objeto LIKE '%servi%' OR o.objeto LIKE '%obra%' OR o.objeto LIKE '%execu%' OR o.objeto LIKE '%manuten%' OR o.objeto LIKE '%reforma%' OR o.objeto LIKE '%constru%' OR o.objeto LIKE '%consultoria%' OR o.objeto LIKE '%transporte%' OR o.objeto LIKE '%pavimenta%' OR o.objeto LIKE '%engenharia%' OR o.objeto LIKE '%empreitada%' OR o.objeto LIKE '%locação%' OR o.objeto LIKE '%LOCAÇÃO%')";
    // Obra/serviço "com fornecimento de materiais" continua sendo serviço; só conta também como produto se falar em aquisição.
    const produtoPorPalavra = `(${palavrasProduto} AND (NOT ${palavrasServico} OR o.objeto LIKE '%aquisi%'))`;
    where.push(filtros.tipoObjeto === 'produto'
      ? `(${temItem(1)} OR (${semItens} AND ${produtoPorPalavra}))`
      : `(${temItem(0)} OR (${semItens} AND ${palavrasServico}))`);
  }
  // Período: escolhe qual data (prazo das propostas, abertura ou publicação). Datas no horário de Brasília, AAAA-MM-DD.
  const colData = { encerramento: 'o.data_encerramento', abertura: 'o.data_abertura', publicacao: 'o.data_publicacao' }[filtros.dataTipo ?? 'encerramento'] ?? 'o.data_encerramento';
  const dia = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? String(v) : null);
  const de = dia(filtros.dataDe);
  const ate = dia(filtros.dataAte);
  if (de) { where.push(`${colData} >= :dataDe`); params.dataDe = de; }
  if (ate) {
    // Até o fim do dia: compara com o dia seguinte.
    where.push(`${colData} < :dataAte`);
    params.dataAte = new Date(new Date(`${ate}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);
  }

  const ordem = {
    encerramento: 'o.data_encerramento IS NULL, o.data_encerramento ASC',
    publicacao: 'o.data_publicacao DESC',
    valor: 'o.valor_estimado IS NULL, o.valor_estimado DESC',
    relevancia: q ? 'f.rank' : 'o.data_publicacao DESC',
  }[filtros.ordem ?? (q ? 'relevancia' : 'encerramento')] ?? 'o.data_encerramento ASC';

  const pagina = Math.max(1, Number(filtros.pagina) || 1);
  const tamanho = Math.min(100, Math.max(1, Number(filtros.tamanho) || 20));
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';

  const total = db.prepare(`SELECT count(*) AS n FROM oportunidades o ${join} ${whereSql}`).get(params).n;
  params.lim = tamanho;
  params.off = (pagina - 1) * tamanho;
  params.uid = usuarioId ?? -1;
  const itens = db.prepare(`
    SELECT o.*, n.id AS negocio_id, n.etapa AS negocio_etapa,
      coalesce(cm.capag, ce.capag) AS capag, coalesce(cm.nota3, ce.nota3) AS capag_nota3
    FROM oportunidades o ${join}
    LEFT JOIN negocios n ON n.oportunidade_id = o.id AND n.usuario_id = :uid
    LEFT JOIN capag_entes cm ON o.esfera = 'M' AND cm.tipo = 'municipio' AND cm.codigo = o.codigo_ibge
    LEFT JOIN capag_entes ce ON o.esfera IN ('E', 'D') AND ce.tipo = 'estado' AND ce.codigo = o.uf
    ${whereSql}
    ORDER BY ${ordem}
    LIMIT :lim OFFSET :off
  `).all(params).map((o) => ({
    ...o,
    pagometro: o.esfera === 'F' ? 'federal' : o.capag ? nivelRisco({ capag: o.capag, nota3: o.capag_nota3 }) : null,
  }));
  return { total, pagina, tamanho, itens };
}

/** Sugestões de cidades para o filtro (com quantidade de licitações abertas). Ignora acentos. */
export function sugerirMunicipios(db, { q = '', uf = '' } = {}, limite = 20) {
  const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const termo = norm(q);
  const ufs = new Set(String(uf).split(',').map((u) => u.trim().toUpperCase()).filter((u) => /^[A-Z]{2}$/.test(u)));
  const linhas = db.prepare(`
    SELECT uf, municipio, count(*) AS total FROM oportunidades
    WHERE municipio IS NOT NULL
      AND coalesce(data_encerramento, visivel_ate) >= strftime('%Y-%m-%dT%H:%M:%S','now','localtime')
    GROUP BY uf, municipio`).all();
  return linhas
    .filter((r) => (!ufs.size || ufs.has(r.uf)) && (!termo || norm(r.municipio).includes(termo)))
    .sort((a, b) => {
      // Cidades que começam com o termo vêm primeiro; depois, as com mais licitações.
      const pa = norm(a.municipio).startsWith(termo) ? 0 : 1;
      const pb = norm(b.municipio).startsWith(termo) ? 0 : 1;
      return pa - pb || b.total - a.total || a.municipio.localeCompare(b.municipio);
    })
    .slice(0, limite)
    .map((r) => ({ valor: `${r.uf}:${r.municipio}`, nome: `${r.municipio}/${r.uf}`, total: r.total }));
}
