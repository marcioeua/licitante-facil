// Site público (aberto ao Google e ao AdSense): início, artigos, calculadora, licitações desertas e páginas institucionais.
// A ferramenta (com login) fica em /app/.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pagina, NOME, urlSite, adsenseCliente } from './layout.js';
import { markdownParaHtml, lerArtigo, esc } from './markdown.js';
import { listarDesertas } from '../services/desertas.js';
import { notificar } from '../services/agentes.js';
import { COOKIE } from '../http.js';

const aqui = dirname(fileURLToPath(import.meta.url));
export const sitePublico = () => process.env.SITE_PUBLICO !== 'false';

/** Artigos em publico/artigos/*.md (cabeçalho com titulo, descricao, data). */
export function carregarArtigos() {
  const pasta = join(aqui, 'artigos');
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta).filter((f) => f.endsWith('.md')).map((f) => {
    const { meta, corpo } = lerArtigo(readFileSync(join(pasta, f), 'utf8'));
    return { slug: f.replace(/\.md$/, ''), titulo: meta.titulo ?? f, descricao: meta.descricao ?? '', data: meta.data ?? '2026-12-01', ordem: Number(meta.ordem ?? 99), corpo };
  }).sort((a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo));
}

const fmtData = (d) => String(d).slice(0, 10).split('-').reverse().join('/');
const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: v < 1 ? 4 : 2 });
const html = (reply, s, codigo = 200) => reply.code(codigo).type('text/html; charset=utf-8').send(s);

export default async function sitePublicoRotas(app, { db, enviarIndexApp }) {
  const artigos = carregarArtigos();
  const porSlug = new Map(artigos.map((a) => [a.slug, a]));

  // Início: quem já está logado vai direto para a ferramenta. Links antigos com "#/..." também.
  app.get('/', async (req, reply) => {
    if (req.cookies?.[COOKIE] && req.usuarioId) return reply.redirect('/app/');
    const cartoes = [
      ['Oportunidades do PNCP', 'Licitações abertas de todo o Brasil, atualizadas várias vezes ao dia, com filtros por estado, cidade, valor, data, produto ou serviço.'],
      ['Busca por item', 'Procure o produto dentro dos itens das licitações: quantidade, valor que o órgão estima pagar, situação e quem venceu.'],
      ['Leitura do edital com IA', 'A IA lê o edital e os anexos e resume prazos, documentos de habilitação, itens e pontos de atenção.'],
      ['Termômetro de Pagamento', 'Antes de vender, veja se o órgão costuma pagar em dia, pela nota de capacidade de pagamento (CAPAG) do Tesouro Nacional.'],
      ['Calculadora de preço', 'Preço mínimo sem prejuízo, impostos do seu regime, ICMS interestadual e DIFAL, e o lucro em cada lance.'],
      ['Licitações desertas', 'Itens que ninguém levou: o órgão costuma repetir a licitação ou comprar por dispensa.'],
      ['Avisos no Telegram', 'Licitações novas do seu ramo chegam no celular, com botão para a IA ler o edital.'],
      ['Análise de concorrentes', 'O que cada empresa vende ao governo, por quanto, para quem e com quais marcas, com dados oficiais.'],
    ];
    const conteudo = `
<script>if(location.hash&&location.hash.indexOf('#/')===0)location.replace('/app/'+location.hash)</script>
<section class="heroi">
  <h1>Encontre licitações do seu ramo, leia editais com IA e calcule o preço certo</h1>
  <p>O ${NOME} reúne as licitações públicas do Brasil (PNCP e Compras.gov.br) e ajuda empresas a decidir rápido em quais participar, com dados oficiais e inteligência artificial.</p>
  <p><a class="btn" href="/app/#/entrar">Entrar no sistema</a> &nbsp; <a class="btn claro" href="/calculadora-de-preco-para-licitacao">Usar a calculadora grátis</a></p>
</section>
<h2>O que o sistema faz</h2>
<div class="cartoes">${cartoes.map(([t, d]) => `<div class="cartao"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
<h2>Aprenda sobre licitações</h2>
<p>Guias práticos, em linguagem simples, para quem vende ou quer começar a vender para órgãos públicos.</p>
<div class="cartoes">${artigos.slice(0, 9).map((a) => `<div class="cartao"><h3><a class="titulo" href="/artigos/${a.slug}">${esc(a.titulo)}</a></h3><p>${esc(a.descricao)}</p></div>`).join('')}</div>
<p><a href="/artigos">Ver todos os artigos →</a></p>
<div class="aviso">Os dados de licitações vêm de fontes públicas oficiais (Portal Nacional de Contratações Públicas e Dados Abertos do Compras.gov.br). Sempre confira as regras no edital antes de participar.</div>`;
    return html(reply, pagina({ titulo: NOME, descricao: 'Licitações abertas do PNCP, leitura de edital com IA, calculadora de preço com DIFAL e guias práticos para vender ao governo.', conteudo, caminho: '/',
      schema: { '@context': 'https://schema.org', '@type': 'WebSite', name: NOME, url: urlSite() || undefined } }));
  });

  // A ferramenta (aplicativo com login).
  app.get('/app', async (req, reply) => reply.redirect('/app/'));
  app.get('/app/', async (req, reply) => enviarIndexApp(reply));

  app.get('/artigos', async (req, reply) => {
    const conteudo = `<div class="artigo" style="max-width:none"><h1>Artigos sobre licitações</h1>
<p class="meta">Guias práticos para empresas que vendem para o governo: do primeiro cadastro ao recurso.</p></div>
<div class="cartoes">${artigos.map((a) => `<div class="cartao"><h3><a class="titulo" href="/artigos/${a.slug}">${esc(a.titulo)}</a></h3><p>${esc(a.descricao)}</p></div>`).join('')}</div>`;
    return html(reply, pagina({ titulo: 'Artigos sobre licitações', descricao: 'Guias práticos sobre licitações, pregão eletrônico, dispensa, habilitação, preço, DIFAL, recursos e mais.', conteudo, caminho: '/artigos' }));
  });

  app.get('/artigos/:slug', async (req, reply) => {
    const a = porSlug.get(req.params.slug);
    if (!a) return naoEncontrado(reply);
    const outros = artigos.filter((x) => x.slug !== a.slug).slice(0, 4);
    const conteudo = `<article class="artigo">
<h1>${esc(a.titulo)}</h1>
<div class="meta">Atualizado em ${fmtData(a.data)} · ${NOME}</div>
${markdownParaHtml(a.corpo)}
<div class="aviso" style="margin-top:28px">Este conteúdo é informativo e não substitui a leitura do edital nem a orientação de um advogado ou contador. As regras citadas são da Lei 14.133/2021 e normas relacionadas.</div>
<h2>Leia também</h2>
<ul>${outros.map((o) => `<li><a href="/artigos/${o.slug}">${esc(o.titulo)}</a></li>`).join('')}</ul>
</article>`;
    return html(reply, pagina({ titulo: a.titulo, descricao: a.descricao, conteudo, caminho: `/artigos/${a.slug}`,
      schema: { '@context': 'https://schema.org', '@type': 'Article', headline: a.titulo, description: a.descricao, dateModified: a.data, inLanguage: 'pt-BR', publisher: { '@type': 'Organization', name: NOME } } }));
  });

  app.get('/calculadora-de-preco-para-licitacao', async (req, reply) => {
    const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
    const opUf = (sel) => UFS.map((u) => `<option${u === sel ? ' selected' : ''}>${u}</option>`).join('');
    const conteudo = `<div class="artigo" style="max-width:900px">
<h1>Calculadora de preço para licitação (com DIFAL)</h1>
<p class="meta">Descubra o preço mínimo sem prejuízo e o preço com a margem que você quer, já com os impostos do seu regime, o ICMS interestadual e o DIFAL.</p>
<form id="calc" onsubmit="return false">
<div class="grade">
 <div class="campo"><label>Regime tributário</label><select name="regime"><option value="simples">Simples Nacional</option><option value="presumido">Lucro Presumido</option><option value="real">Lucro Real</option><option value="mei">MEI</option></select></div>
 <div class="campo"><label>Você vende</label><select name="tipo"><option value="mercadoria">Produto</option><option value="servico">Serviço</option></select></div>
 <div class="campo"><label>Faturamento 12 meses (Simples)</label><input name="rbt12" type="number" min="0" step="any" placeholder="ex.: 500000"></div>
 <div class="campo"><label>Estado da sua empresa</label><select name="ufOrigem">${opUf('SP')}</select></div>
 <div class="campo"><label>Estado do órgão</label><select name="ufDestino">${opUf('SP')}</select></div>
 <div class="campo"><label>ICMS interno do estado do órgão (%)</label><input name="icmsInternoDestino" type="number" step="any" placeholder="só se for outro estado"></div>
 <div class="campo"><label>ICMS interno do seu estado (%)</label><input name="icmsInternoOrigem" type="number" step="any" placeholder="Presumido/Real"></div>
 <div class="campo"><label>Crédito de ICMS na compra (%)</label><input name="icmsCreditoCompra" type="number" step="any" placeholder="Presumido/Real"></div>
 <div class="campo"><label>Custo do produto/serviço (R$)</label><input name="custo" type="number" step="any" placeholder="ex.: 100"></div>
 <div class="campo"><label>Frete por unidade (R$)</label><input name="frete" type="number" step="any" placeholder="ex.: 8"></div>
 <div class="campo"><label>Despesas sobre o preço (%)</label><input name="despesasPct" type="number" step="any" placeholder="comissão, taxas"></div>
 <div class="campo"><label>Margem de lucro desejada (%)</label><input name="margem" type="number" step="any" value="15"></div>
</div>
</form>
<div id="res" class="cartao" style="margin-top:12px"><p>Preencha o custo para ver o resultado.</p></div>
<h2>Como a calculadora funciona</h2>
<p>O preço de venda precisa cobrir o custo do produto, o frete, as despesas e todos os impostos que incidem sobre a nota, e ainda deixar a margem de lucro que você quer. Como os impostos são calculados sobre o próprio preço, a conta não é uma simples soma: a calculadora resolve isso para você.</p>
<ul>
<li><strong>Simples Nacional:</strong> usa as tabelas da LC 123/2006 (Anexo I para comércio e Anexo III para serviços) e calcula a alíquota efetiva pelo faturamento dos últimos 12 meses.</li>
<li><strong>Lucro Presumido:</strong> IRPJ e CSLL pela presunção (8% e 12% no comércio; 32% em serviços), PIS 0,65% e COFINS 3%, mais o ICMS (ou ISS).</li>
<li><strong>Lucro Real (simplificado):</strong> PIS 1,65% e COFINS 7,6% com crédito sobre a compra e IRPJ + CSLL de 34% sobre o lucro.</li>
<li><strong>ICMS interestadual:</strong> 7% das regiões Sul e Sudeste (exceto ES) para Norte, Nordeste, Centro-Oeste e ES; 12% nos demais casos; 4% para produto importado.</li>
<li><strong>DIFAL:</strong> em venda para órgão público de outro estado, o vendedor recolhe a diferença entre a alíquota interna do estado do órgão e a interestadual. Pela decisão do STF na ADI 5464, empresas do Simples Nacional não recolhem esse DIFAL.</li>
</ul>
<p>Quer entender melhor? Leia <a href="/artigos/difal-em-vendas-para-orgaos-publicos">DIFAL em vendas para órgãos públicos</a> e <a href="/artigos/como-calcular-o-preco-para-licitacao">Como calcular o preço para licitação</a>.</p>
<div class="aviso">É uma estimativa para apoiar a sua decisão. A alíquota interna de ICMS de cada estado muda com o tempo: confira no site da Secretaria da Fazenda. Para decisões importantes, consulte seu contador.</div>
</div>
<script type="module">
import { precoParaMargem, analisarPreco } from '/ferramentas/calculadora.js';
const f = document.getElementById('calc'), res = document.getElementById('res');
const brl = (v) => v == null || !isFinite(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function calcular() {
  const e = Object.fromEntries(new FormData(f).entries());
  if (!(Number(e.custo) > 0)) { res.innerHTML = '<p>Preencha o custo para ver o resultado.</p>'; return; }
  const minimo = precoParaMargem(e, 0), alvo = precoParaMargem(e, Number(e.margem) || 0);
  if (!minimo || !alvo) { res.innerHTML = '<p>Os impostos e a margem passam de 100% do preço: revise os números.</p>'; return; }
  const a = analisarPreco(e, alvo);
  res.innerHTML = '<div class="grade"><div><div class="meta">Preço mínimo (sem prejuízo)</div><div style="font-size:26px;font-weight:800">' + brl(minimo) + '</div></div>'
    + '<div><div class="meta">Preço com ' + (Number(e.margem) || 0) + '% de lucro</div><div style="font-size:26px;font-weight:800;color:var(--primaria)">' + brl(alvo) + '</div></div>'
    + '<div><div class="meta">Lucro por unidade</div><div style="font-size:26px;font-weight:800;color:#16a34a">' + brl(a.lucro) + '</div></div></div>'
    + '<table><tbody>' + a.itens.map((i) => '<tr><td>' + (i.rs < 0 ? '(+) ' : '(−) ') + i.nome + '</td><td style="text-align:right">' + brl(Math.abs(i.rs)) + '</td></tr>').join('')
    + '<tr><td><strong>Total de impostos</strong></td><td style="text-align:right"><strong>' + brl(a.impostos) + '</strong></td></tr></tbody></table>'
    + (a.avisos.length ? '<ul>' + a.avisos.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '')
    + '<p><a class="btn" href="/app/#/entrar">Use a calculadora completa no sistema (tabela de lances e comparação de regimes)</a></p>';
}
f.addEventListener('input', calcular); f.addEventListener('change', calcular);
</script>`;
    return html(reply, pagina({ titulo: 'Calculadora de preço para licitação (com DIFAL)', descricao: 'Calcule grátis o preço mínimo e o preço com margem para licitação, com impostos do Simples, Lucro Presumido ou Real, ICMS interestadual e DIFAL.', conteudo, caminho: '/calculadora-de-preco-para-licitacao' }));
  });

  // Mesmo motor de cálculo da calculadora do sistema.
  app.get('/ferramentas/calculadora.js', async (req, reply) => {
    const caminhos = [join(aqui, 'calculadora.js'), resolve(aqui, '..', '..', '..', 'frontend', 'src', 'calculadora.js')];
    const arq = caminhos.find((c) => existsSync(c));
    if (!arq) return reply.code(404).send('');
    return reply.type('application/javascript; charset=utf-8').header('cache-control', 'public, max-age=3600').send(readFileSync(arq, 'utf8'));
  });

  app.get('/licitacoes-desertas', async (req, reply) => {
    let r = { compras: [], total: 0 };
    try { r = await listarDesertas(db, { pagina: 1 }, { fetchImpl: app.fetchPncp }); } catch { /* base ainda vazia */ }
    const lista = r.compras.map((c) => `<div class="cartao" style="margin-bottom:12px">
<h3 style="font-size:16px">${esc(c.orgao ?? 'Órgão não identificado')}${c.uf ? ` · ${esc(c.municipio ? `${c.municipio}/` : '')}${esc(c.uf)}` : ''}</h3>
<p>${esc(c.modalidade ?? '')}${c.numero ? ` nº ${esc(c.numero)}/${esc(c.ano)}` : ''} · resultado em ${fmtData(c.quando)} · ${c.desertos} deserto(s), ${c.fracassados} fracassado(s)${c.valorTotal ? ` · o órgão estimava pagar ${brl(c.valorTotal)}` : ''}</p>
<ul class="lista-itens">${c.itens.slice(0, 5).map((i) => `<li>${esc(i.situacao)}: ${esc(String(i.descricao).slice(0, 140))}${i.quantidade != null ? ` (${Number(i.quantidade).toLocaleString('pt-BR')} ${esc(String(i.unidade ?? 'un.').toLowerCase())})` : ''}</li>`).join('')}</ul>
${c.linkPncp ? `<p><a href="${esc(c.linkPncp)}" target="_blank" rel="noopener">Ver no PNCP</a></p>` : ''}</div>`).join('');
    const conteudo = `<div class="artigo" style="max-width:900px">
<h1>Licitações desertas e fracassadas recentes</h1>
<p class="meta">Itens em que ninguém participou (deserto) ou ninguém foi aprovado (fracassado), com a situação oficial publicada pelo Compras.gov.br.</p>
<p>Quando uma licitação dá deserta ou fracassada, o órgão continua precisando do produto ou serviço. Na maioria das vezes ele <strong>repete a licitação</strong> ou, se as condições forem mantidas, pode <strong>comprar diretamente por dispensa</strong> (art. 75, III, da Lei 14.133/2021). Para quem vende o item, é uma ótima hora para acompanhar o órgão. Entenda a diferença em <a href="/artigos/licitacao-deserta-e-fracassada">Licitação deserta e fracassada</a>.</p>
${lista || '<div class="aviso">Ainda não há itens desertos guardados. A lista é atualizada todos os dias.</div>'}
<p><a class="btn" href="/app/#/entrar">Filtre por produto e estado no sistema e receba avisos no Telegram</a></p>
</div>`;
    return html(reply, pagina({ titulo: 'Licitações desertas e fracassadas recentes', descricao: 'Lista atualizada de itens de licitação desertos e fracassados, com órgão, quantidade e valor estimado. Oportunidades para quem vende ao governo.', conteudo, caminho: '/licitacoes-desertas' }));
  });

  app.get('/sobre', async (req, reply) => {
    const responsavel = process.env.SITE_RESPONSAVEL ? esc(process.env.SITE_RESPONSAVEL) : `a equipe do ${NOME}`;
    const conteudo = `<div class="artigo"><h1>Sobre o ${NOME}</h1>
<p>O ${NOME} é uma ferramenta para empresas que vendem — ou querem começar a vender — para órgãos públicos no Brasil. Ele é mantido por ${responsavel}.</p>
<h2>O que fazemos</h2>
<p>Reunimos as licitações e contratações publicadas nas fontes oficiais, principalmente o <strong>Portal Nacional de Contratações Públicas (PNCP)</strong> e os <strong>Dados Abertos do Compras.gov.br</strong>, e organizamos essas informações para que a empresa encontre rapidamente as oportunidades do seu ramo. Com inteligência artificial, o sistema lê os editais e resume o que importa: prazos, documentos exigidos, itens e pontos de atenção.</p>
<h2>Nossos princípios</h2>
<ul>
<li><strong>Só dados oficiais:</strong> não inventamos números. Quando uma informação não é pública, dizemos que ela não está disponível.</li>
<li><strong>Respeito às regras dos portais:</strong> não usamos robôs de lance nem acessamos áreas protegidas dos sistemas de compras.</li>
<li><strong>Apoio, não substituição:</strong> o sistema ajuda a decidir, mas a leitura do edital e a responsabilidade pela proposta são da empresa.</li>
</ul>
<h2>Conteúdo do site</h2>
<p>Além da ferramenta, publicamos <a href="/artigos">guias práticos sobre licitações</a>, uma <a href="/calculadora-de-preco-para-licitacao">calculadora de preço com DIFAL</a> e a lista de <a href="/licitacoes-desertas">licitações desertas</a>.</p>
<p>Dúvidas ou sugestões? Fale com a gente pela página de <a href="/contato">contato</a>.</p></div>`;
    return html(reply, pagina({ titulo: `Sobre o ${NOME}`, descricao: `Quem somos e como o ${NOME} usa dados públicos oficiais e inteligência artificial para ajudar empresas a vender para o governo.`, conteudo, caminho: '/sobre' }));
  });

  const formContato = (msg = '', dados = {}) => `<div class="artigo"><h1>Contato</h1>
<p>Envie sua dúvida, sugestão ou correção. Respondemos pelo e-mail que você informar.</p>
${msg}
<form method="post" action="/contato">
<div class="campo"><label for="nome">Seu nome</label><input id="nome" name="nome" required maxlength="120" value="${esc(dados.nome ?? '')}"></div>
<div class="campo"><label for="email">Seu e-mail</label><input id="email" name="email" type="email" required maxlength="200" value="${esc(dados.email ?? '')}"></div>
<div class="campo"><label for="mensagem">Mensagem</label><textarea id="mensagem" name="mensagem" rows="6" required maxlength="3000">${esc(dados.mensagem ?? '')}</textarea></div>
<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Não preencha<input name="site" tabindex="-1" autocomplete="off"></label></div>
<button class="btn" type="submit">Enviar mensagem</button>
</form>
<p class="meta" style="margin-top:16px">Os dados enviados são usados só para responder a sua mensagem. Veja a <a href="/politica-de-privacidade">Política de Privacidade</a>.</p></div>`;

  app.get('/contato', async (req, reply) => html(reply, pagina({ titulo: 'Contato', descricao: `Fale com o ${NOME}: dúvidas, sugestões e correções.`, conteudo: formContato(), caminho: '/contato', semAnuncio: true })));

  const enviosPorIp = new Map();
  app.post('/contato', async (req, reply) => {
    const b = req.body ?? {};
    const agora = Date.now();
    const lista = (enviosPorIp.get(req.ip) ?? []).filter((t) => agora - t < 3600000);
    const nome = String(b.nome ?? '').trim().slice(0, 120);
    const email = String(b.email ?? '').trim().slice(0, 200);
    const mensagem = String(b.mensagem ?? '').trim().slice(0, 3000);
    const pagErro = (m) => html(reply, pagina({ titulo: 'Contato', descricao: 'Contato', caminho: '/contato', semAnuncio: true, conteudo: formContato(`<div class="aviso" style="border-color:#dc2626">${m}</div>`, { nome, email, mensagem }) }), 400);
    if (b.site) return html(reply, pagina({ titulo: 'Contato', descricao: 'Contato', caminho: '/contato', semAnuncio: true, conteudo: formContato('<div class="aviso">Mensagem enviada. Obrigado!</div>') }));
    if (lista.length >= 5) return pagErro('Muitas mensagens em pouco tempo. Tente de novo mais tarde.');
    if (nome.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || mensagem.length < 5) return pagErro('Preencha nome, um e-mail válido e a mensagem.');
    lista.push(agora); enviosPorIp.set(req.ip, lista);
    db.prepare('INSERT INTO site_contatos (nome, email, mensagem) VALUES (?, ?, ?)').run(nome, email, mensagem);
    const dono = db.prepare('SELECT id FROM usuarios ORDER BY id LIMIT 1').get();
    if (dono) notificar(db, { usuarioId: dono.id, agente: 'site', tipo: 'contato', titulo: `Mensagem pelo site: ${nome}`, mensagem: `${email}\n\n${mensagem}` });
    return html(reply, pagina({ titulo: 'Contato', descricao: 'Contato', caminho: '/contato', semAnuncio: true, conteudo: formContato('<div class="aviso">Mensagem enviada. Obrigado! Responderemos pelo e-mail informado.</div>') }));
  });

  app.get('/politica-de-privacidade', async (req, reply) => {
    const ads = adsenseCliente();
    const conteudo = `<div class="artigo"><h1>Política de Privacidade</h1>
<div class="meta">Atualizada em 01/12/2026</div>
<p>Esta política explica quais dados o ${NOME} coleta, para que usa e quais são os seus direitos, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018 — LGPD).</p>
<h2>1. Dados que coletamos</h2>
<ul>
<li><strong>Visitantes do site público:</strong> dados técnicos de acesso (endereço IP, navegador, páginas visitadas) registrados pelo servidor por segurança, e cookies descritos abaixo.</li>
<li><strong>Usuários do sistema:</strong> nome, e-mail e senha (guardada embaralhada, nunca em texto puro), dados das empresas cadastradas (razão social, CNPJ), documentos enviados, negócios acompanhados e configurações de avisos (como o Telegram).</li>
<li><strong>Formulário de contato:</strong> nome, e-mail e a mensagem enviada.</li>
</ul>
<h2>2. Para que usamos</h2>
<ul>
<li>Fazer o sistema funcionar (login, busca de licitações, avisos, leitura de editais).</li>
<li>Responder mensagens e pedidos de suporte.</li>
<li>Manter a segurança, por exemplo bloqueando tentativas repetidas de login.</li>
<li>Exibir anúncios no site público, quando houver (ver item 4).</li>
</ul>
<p>Não vendemos dados pessoais.</p>
<h2>3. Dados públicos de licitações</h2>
<p>As informações de licitações, contratos, órgãos e fornecedores exibidas vêm de fontes públicas oficiais (PNCP, Compras.gov.br, Tesouro Nacional e cadastro público de CNPJ), publicadas por força da Lei de Acesso à Informação e da Lei 14.133/2021.</p>
<h2>4. Cookies e anúncios</h2>
<p>Usamos cookies essenciais para manter você conectado ao sistema e lembrar preferências (como o tema claro ou escuro).</p>
<p>${ads ? 'O site público exibe anúncios do Google AdSense.' : 'O site público pode exibir anúncios do Google AdSense.'} Fornecedores terceiros, incluindo o Google, usam cookies para veicular anúncios com base em visitas anteriores do usuário a este e a outros sites. O uso de cookies de publicidade permite ao Google e a seus parceiros veicular anúncios com base nessas visitas. Você pode desativar a publicidade personalizada nas <a href="https://adssettings.google.com" target="_blank" rel="noopener">Configurações de anúncios do Google</a> e saber mais em <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener">Como o Google usa cookies em publicidade</a>.</p>
<h2>5. Com quem compartilhamos</h2>
<ul>
<li><strong>Hospedagem:</strong> o sistema funciona em servidores de nuvem contratados.</li>
<li><strong>Inteligência artificial:</strong> o texto dos editais públicos e as perguntas feitas sobre eles são enviados ao provedor de IA (Anthropic) para gerar os resumos.</li>
<li><strong>Telegram:</strong> se você conectar, os avisos são enviados pela plataforma do Telegram.</li>
<li><strong>Google:</strong> para exibição de anúncios no site público, conforme o item 4.</li>
</ul>
<h2>6. Por quanto tempo guardamos</h2>
<p>Os dados da conta ficam guardados enquanto ela estiver ativa. Você pode pedir a exclusão a qualquer momento.</p>
<h2>7. Seus direitos</h2>
<p>Pela LGPD você pode pedir acesso, correção, exclusão ou portabilidade dos seus dados, e revogar consentimentos. Para isso, use a página de <a href="/contato">contato</a>.</p>
<h2>8. Segurança</h2>
<p>Usamos conexão criptografada (HTTPS), senhas embaralhadas, bloqueio de tentativas repetidas de login e separação dos dados de cada usuário.</p>
<h2>9. Alterações</h2>
<p>Esta política pode ser atualizada. A data no topo indica a última versão.</p></div>`;
    return html(reply, pagina({ titulo: 'Política de Privacidade', descricao: `Como o ${NOME} coleta, usa e protege dados pessoais, cookies e anúncios, conforme a LGPD.`, conteudo, caminho: '/politica-de-privacidade', semAnuncio: true }));
  });

  app.get('/termos-de-uso', async (req, reply) => {
    const conteudo = `<div class="artigo"><h1>Termos de Uso</h1>
<div class="meta">Atualizados em 01/12/2026</div>
<p>Ao usar o site e o sistema ${NOME}, você concorda com estes termos.</p>
<h2>1. O que oferecemos</h2>
<p>Uma ferramenta de apoio para encontrar e acompanhar licitações públicas, com informações obtidas de fontes oficiais e recursos de inteligência artificial (como resumos de editais), além de conteúdos educativos.</p>
<h2>2. Informação de apoio</h2>
<p>As informações exibidas vêm de fontes públicas e podem conter atrasos, falhas ou mudanças feitas pelos órgãos. Os resumos feitos por IA podem conter erros. <strong>A decisão de participar, a leitura completa do edital e a responsabilidade pela proposta são do usuário.</strong> Sempre confira os documentos oficiais.</p>
<h2>3. Conta e uso adequado</h2>
<ul>
<li>Você é responsável por manter sua senha em segredo e pelas ações feitas com sua conta.</li>
<li>Não é permitido usar o sistema para atividades ilegais, para tentar invadir ou sobrecarregar o serviço, nem para copiar a base de dados em massa.</li>
<li>O sistema não envia lances automáticos nem acessa áreas protegidas dos portais de compras.</li>
</ul>
<h2>4. Conteúdo do site</h2>
<p>Os textos, a organização e as ferramentas do site pertencem ao ${NOME}. Os dados públicos de licitações continuam sendo públicos.</p>
<h2>5. Disponibilidade</h2>
<p>Trabalhamos para manter o serviço no ar, mas ele pode ficar indisponível por manutenção ou por falhas das fontes oficiais (como o PNCP).</p>
<h2>6. Limitação de responsabilidade</h2>
<p>O ${NOME} não se responsabiliza por perdas decorrentes de decisões tomadas com base nas informações exibidas, nem por falhas ou mudanças nas fontes oficiais.</p>
<h2>7. Privacidade</h2>
<p>O tratamento de dados pessoais segue a nossa <a href="/politica-de-privacidade">Política de Privacidade</a>.</p>
<h2>8. Contato</h2>
<p>Dúvidas sobre estes termos: use a página de <a href="/contato">contato</a>.</p></div>`;
    return html(reply, pagina({ titulo: 'Termos de Uso', descricao: `Termos de uso do site e do sistema ${NOME}.`, conteudo, caminho: '/termos-de-uso', semAnuncio: true }));
  });

  app.get('/robots.txt', async (req, reply) => {
    const site = urlSite();
    const txt = sitePublico()
      ? `User-agent: *\nAllow: /\nDisallow: /app/\nDisallow: /api/\nDisallow: /mcp/\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`
      : 'User-agent: *\nDisallow: /\n';
    return reply.type('text/plain; charset=utf-8').send(txt);
  });

  app.get('/sitemap.xml', async (req, reply) => {
    const site = urlSite();
    const urls = ['/', '/artigos', '/calculadora-de-preco-para-licitacao', '/licitacoes-desertas', '/sobre', '/contato', '/politica-de-privacidade', '/termos-de-uso', ...artigos.map((a) => `/artigos/${a.slug}`)];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${esc(site + u)}</loc></url>`).join('\n')}\n</urlset>\n`;
    return reply.type('application/xml; charset=utf-8').send(xml);
  });

  app.get('/ads.txt', async (req, reply) => {
    const ads = adsenseCliente();
    if (!ads) return reply.code(404).type('text/plain').send('');
    return reply.type('text/plain; charset=utf-8').send(`google.com, ${ads.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
  });
}

export function naoEncontrado(reply) {
  return html(reply, pagina({ titulo: 'Página não encontrada', descricao: 'Página não encontrada.', caminho: '/404', semAnuncio: true,
    conteudo: '<div class="artigo"><h1>Página não encontrada</h1><p>O endereço pode ter mudado. Volte para o <a href="/">início</a> ou veja os <a href="/artigos">artigos</a>.</p></div>' }), 404);
}
