// Markdown simples -> HTML (títulos, parágrafos, listas, negrito, itálico, links, citações, tabelas).
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(t) {
  return esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g, (_, txt, url) => {
      const externo = /^https?:\/\//.test(url);
      return `<a href="${url}"${externo ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`;
    });
}

export function markdownParaHtml(md) {
  const linhas = String(md ?? '').replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  while (i < linhas.length) {
    const l = linhas[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) {
      const n = m[1].length;
      const id = m[2].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      out.push(`<h${n} id="${id}">${inline(m[2])}</h${n}>`); i++; continue;
    }
    if (/^\s*[-*]\s+/.test(l)) {
      const itens = [];
      while (i < linhas.length && /^\s*[-*]\s+/.test(linhas[i])) itens.push(`<li>${inline(linhas[i++].replace(/^\s*[-*]\s+/, ''))}</li>`);
      out.push(`<ul>${itens.join('')}</ul>`); continue;
    }
    if (/^\s*\d+[.)]\s+/.test(l)) {
      const itens = [];
      while (i < linhas.length && /^\s*\d+[.)]\s+/.test(linhas[i])) itens.push(`<li>${inline(linhas[i++].replace(/^\s*\d+[.)]\s+/, ''))}</li>`);
      out.push(`<ol>${itens.join('')}</ol>`); continue;
    }
    if (/^>\s?/.test(l)) {
      const partes = [];
      while (i < linhas.length && /^>\s?/.test(linhas[i])) partes.push(linhas[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(partes.join(' '))}</blockquote>`); continue;
    }
    if (/^\|.*\|\s*$/.test(l)) {
      const rows = [];
      while (i < linhas.length && /^\|.*\|\s*$/.test(linhas[i])) rows.push(linhas[i++]);
      const cel = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const cab = cel(rows[0]);
      const corpo = rows.slice(rows[1] && /^\|[\s:-]+\|/.test(rows[1]) ? 2 : 1).map(cel);
      out.push(`<div class="tabela"><table><thead><tr>${cab.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${corpo.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const par = [];
    while (i < linhas.length && linhas[i].trim() && !/^(#{2,4}\s|\s*[-*]\s|\s*\d+[.)]\s|>|\|)/.test(linhas[i])) par.push(linhas[i++].trim());
    out.push(`<p>${inline(par.join(' '))}</p>`);
  }
  return out.join('\n');
}

/** Lê o cabeçalho "---\nchave: valor\n---" de um artigo. */
export function lerArtigo(texto) {
  const m = String(texto).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { meta: {}, corpo: texto };
  const meta = Object.fromEntries(m[1].split('\n').map((l) => l.match(/^(\w+):\s*(.*)$/)).filter(Boolean).map((x) => [x[1], x[2].trim()]));
  return { meta, corpo: m[2] };
}

export { esc };
