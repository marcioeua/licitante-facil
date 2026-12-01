// Moldura das páginas públicas (site aberto ao Google): cabeçalho, menu, rodapé, aviso de cookies e AdSense.
import { config } from '../config.js';
import { esc } from './markdown.js';

export const NOME = 'Busca Pregão IA';
export const urlSite = () => String(process.env.SITE_URL ?? config.appUrl ?? '').replace(/\/$/, '');
export const adsenseCliente = () => (/^ca-pub-\d{10,20}$/.test(process.env.ADSENSE_CLIENT ?? '') ? process.env.ADSENSE_CLIENT : null);

const CSS = `
:root{--fundo:#f6f8fc;--cartao:#fff;--texto:#1f2937;--suave:#5b6474;--primaria:#1d4ed8;--borda:#e3e8f0;--destaque:#eef3ff}
@media (prefers-color-scheme:dark){:root{--fundo:#0b1120;--cartao:#111a2e;--texto:#e5e9f2;--suave:#9aa6bd;--primaria:#7aa2ff;--borda:#22304d;--destaque:#16223d}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--fundo);color:var(--texto);font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
a{color:var(--primaria)}img{max-width:100%}
.topo{background:var(--cartao);border-bottom:1px solid var(--borda);position:sticky;top:0;z-index:5}
.topo .in{max-width:1080px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.marca{font-weight:800;font-size:19px;text-decoration:none;color:var(--texto);display:flex;align-items:center;gap:8px}
.marca span{color:var(--primaria)}.marca i{width:28px;height:28px;border-radius:7px;background:#1d4ed8;color:#fff;display:inline-grid;place-items:center;font-style:normal;font-size:16px}
nav{display:flex;gap:14px;flex-wrap:wrap;flex:1}nav a{text-decoration:none;color:var(--suave);font-weight:500}nav a:hover,nav a.ativo{color:var(--primaria)}
.btn{display:inline-block;background:#1d4ed8;color:#fff!important;padding:9px 16px;border-radius:9px;text-decoration:none;font-weight:600;border:0;cursor:pointer;font-size:15px}
.btn.claro{background:var(--destaque);color:var(--primaria)!important}
main{max-width:1080px;margin:0 auto;padding:24px 16px 40px}
.artigo{max-width:760px}.artigo h1{font-size:30px;line-height:1.25;margin:0 0 6px}
h2{font-size:23px;margin:32px 0 8px;line-height:1.3}h3{font-size:19px;margin:24px 0 6px}
.meta{color:var(--suave);font-size:14px;margin-bottom:18px}
blockquote{margin:16px 0;padding:10px 16px;border-left:4px solid var(--primaria);background:var(--destaque);border-radius:0 8px 8px 0}
.tabela{overflow-x:auto}table{border-collapse:collapse;width:100%;margin:12px 0;font-size:15px}th,td{border:1px solid var(--borda);padding:7px 9px;text-align:left;vertical-align:top}th{background:var(--destaque)}
.cartoes{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;margin:16px 0}
.cartao{background:var(--cartao);border:1px solid var(--borda);border-radius:14px;padding:18px}.cartao h3{margin:0 0 6px;font-size:18px}.cartao p{margin:0;color:var(--suave);font-size:15px}
.cartao a.titulo{text-decoration:none;color:var(--texto)}.cartao a.titulo:hover{color:var(--primaria)}
.heroi{padding:28px 0 8px}.heroi h1{font-size:36px;line-height:1.15;margin:0 0 12px}.heroi p{font-size:19px;color:var(--suave);max-width:720px}
.aviso{background:var(--destaque);border:1px solid var(--borda);border-radius:12px;padding:12px 16px;font-size:15px}
.rodape{border-top:1px solid var(--borda);background:var(--cartao);color:var(--suave);font-size:14px}
.rodape .in{max-width:1080px;margin:0 auto;padding:20px 16px;display:flex;gap:18px;flex-wrap:wrap;justify-content:space-between}
.rodape a{color:var(--suave)}
form .campo{margin-bottom:12px}form label{display:block;font-weight:600;font-size:14px;margin-bottom:4px}
input,select,textarea{width:100%;padding:9px 11px;border:1px solid var(--borda);border-radius:9px;background:var(--cartao);color:var(--texto);font:inherit}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
#cookies{position:fixed;left:12px;right:12px;bottom:12px;max-width:720px;margin:0 auto;background:var(--cartao);border:1px solid var(--borda);border-radius:12px;padding:12px 16px;box-shadow:0 8px 30px rgba(0,0,0,.18);display:none;gap:12px;align-items:center;z-index:20;font-size:14px}
.lista-itens li{margin-bottom:4px}
@media (max-width:640px){.heroi h1{font-size:28px}.artigo h1{font-size:25px}nav{order:3;flex-basis:100%;gap:12px;font-size:15px}}
`;

const MENU = [['/', 'Início'], ['/artigos', 'Artigos'], ['/calculadora-de-preco-para-licitacao', 'Calculadora'], ['/licitacoes-desertas', 'Licitações desertas'], ['/sobre', 'Sobre']];

export function pagina({ titulo, descricao, conteudo, caminho = '/', schema = null, semAnuncio = false }) {
  const site = urlSite();
  const ads = adsenseCliente();
  const tituloCompleto = caminho === '/' ? `${NOME}: licitações, editais e pregões com IA` : `${titulo} | ${NOME}`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tituloCompleto)}</title>
<meta name="description" content="${esc(descricao)}">
${site ? `<link rel="canonical" href="${esc(site + caminho)}">` : ''}
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(descricao)}"><meta property="og:type" content="website">
<meta name="theme-color" content="#1d4ed8">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
${ads && !semAnuncio ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads}" crossorigin="anonymous"></script>` : ''}
${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
<style>${CSS}</style>
</head>
<body>
<header class="topo"><div class="in">
  <a class="marca" href="/"><i>✓</i>Busca Pregão <span>IA</span></a>
  <nav>${MENU.map(([h, t]) => `<a href="${h}"${(h === '/' ? caminho === '/' : caminho.startsWith(h)) ? ' class="ativo"' : ''}>${t}</a>`).join('')}</nav>
  <a class="btn" href="/app/#/entrar">Entrar</a>
</div></header>
<main>${conteudo}</main>
<footer class="rodape"><div class="in">
  <div>© ${new Date().getFullYear()} ${NOME} · Informações de licitações a partir de dados públicos oficiais (PNCP e Compras.gov.br).</div>
  <div><a href="/sobre">Sobre</a> · <a href="/contato">Contato</a> · <a href="/politica-de-privacidade">Privacidade</a> · <a href="/termos-de-uso">Termos de uso</a> · <a href="/artigos">Artigos</a></div>
</div></footer>
<div id="cookies"><div style="flex:1">Usamos cookies para o site funcionar e, se houver anúncios, para o Google exibi-los. Saiba mais na <a href="/politica-de-privacidade">Política de Privacidade</a>.</div><button class="btn" onclick="try{localStorage.setItem('cookiesOk','1')}catch(e){};this.parentNode.style.display='none'">Entendi</button></div>
<script>try{if(!localStorage.getItem('cookiesOk'))document.getElementById('cookies').style.display='flex'}catch(e){document.getElementById('cookies').style.display='flex'}</script>
</body>
</html>`;
}
