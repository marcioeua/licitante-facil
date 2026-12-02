// Título da aba do navegador: nome da página + avisos não lidos do sino, ex.: "(3) Início · Busca Pregão IA".
let pagina = '';
let naoLidas = 0;

function aplicar() {
  if (typeof document === 'undefined') return;
  const base = pagina ? `${pagina} · Busca Pregão IA` : 'Busca Pregão IA';
  document.title = naoLidas > 0 ? `(${naoLidas > 99 ? '99+' : naoLidas}) ${base}` : base;
}

export function definirPagina(nome) { pagina = nome ?? ''; aplicar(); }
export function definirNaoLidas(n) { naoLidas = Number(n) || 0; aplicar(); }
