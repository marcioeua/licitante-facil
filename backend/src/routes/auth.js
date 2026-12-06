import { hashSenha, conferirSenha, criarToken } from '../services/auth.js';
import { httpError, COOKIE } from '../http.js';
import { config } from '../config.js';
import { randomBytes, createHash } from 'node:crypto';

// Esqueci minha senha: link de uso único, válido por 15 minutos, enviado SÓ para o Telegram já ligado à conta.
const VALIDADE_LINK_MS = 15 * 60 * 1000;
const pedidosSenha = new Map(); // chave -> horários dos pedidos (limite contra abuso)
const hashLink = (t) => createHash('sha256').update(String(t)).digest('hex');
// Endereço do sistema: nunca vem do pedido (um golpista poderia trocar o "Host" para receber o link).
function enderecoDoSistema() {
  if (/^https?:\/\//.test(config.appUrl ?? '')) return config.appUrl.replace(/\/$/, '');
  if (process.env.RAILWAY_PUBLIC_DOMAIN) return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  return null;
}

const cookieOpts = () => ({
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: config.sessionDays * 86400,
});

// Proteção contra adivinhar senha: no máximo 5 erros em 15 minutos por e-mail e 20 por endereço de internet (IP).
const JANELA_MS = 15 * 60 * 1000;
const erros = new Map(); // chave -> lista de horários dos erros
function contar(chave, agora) {
  const lista = (erros.get(chave) ?? []).filter((t) => agora - t < JANELA_MS);
  erros.set(chave, lista);
  return lista;
}
export function _limparTentativas() { erros.clear(); pedidosSenha.clear(); }

export default async function (app) {
  const { db } = app;

  app.post('/cadastro', {
    schema: {
      body: {
        type: 'object',
        required: ['nome', 'email', 'senha'],
        properties: {
          nome: { type: 'string', minLength: 2, maxLength: 120 },
          email: { type: 'string', format: 'email', maxLength: 200 },
          senha: { type: 'string', minLength: 8, maxLength: 200 },
          convite: { type: 'string', maxLength: 200 },
        },
      },
    },
  }, async (req, reply) => {
    const { nome, email, senha, convite } = req.body;
    // Em produção o cadastro fica fechado depois da primeira conta (a do dono),
    // a não ser que haja código de convite ou CADASTRO_ABERTO=true.
    const temUsuarios = !!db.prepare('SELECT 1 FROM usuarios LIMIT 1').get();
    const codigo = process.env.CODIGO_CONVITE;
    const aberto = process.env.CADASTRO_ABERTO === 'true' || (process.env.NODE_ENV !== 'production' && !codigo);
    if (temUsuarios && !aberto) {
      if (!codigo) throw httpError(403, 'O cadastro de novas contas está fechado. Peça acesso ao administrador.');
      if (convite?.trim() !== codigo) throw httpError(403, 'Código de convite inválido.');
    }
    if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(email)) {
      throw httpError(409, 'Já existe uma conta com este e-mail.');
    }
    const u = db.prepare('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?) RETURNING id, nome, email')
      .get(nome.trim(), email.trim(), hashSenha(senha));
    reply.setCookie(COOKIE, criarToken(u.id), cookieOpts());
    return u;
  });

  app.post('/login', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'senha'],
        properties: { email: { type: 'string' }, senha: { type: 'string' } },
      },
    },
  }, async (req, reply) => {
    const agora = Date.now();
    const email = req.body.email.trim().toLowerCase();
    const chaves = [`e:${email}`, `ip:${req.ip}`];
    if (contar(chaves[0], agora).length >= 5 || contar(chaves[1], agora).length >= 20) {
      throw httpError(429, 'Muitas tentativas de login erradas. Por segurança, espere 15 minutos e tente de novo.');
    }
    const u = db.prepare('SELECT * FROM usuarios WHERE email = ? COLLATE NOCASE').get(req.body.email.trim());
    if (!u || !conferirSenha(req.body.senha, u.senha_hash)) {
      for (const c of chaves) contar(c, agora).push(agora);
      throw httpError(401, 'E-mail ou senha incorretos.');
    }
    erros.delete(chaves[0]);
    reply.setCookie(COOKIE, criarToken(u.id), cookieOpts());
    return { id: u.id, nome: u.nome, email: u.email };
  });

  app.post('/logout', async (req, reply) => {
    reply.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  });

  app.put('/senha', {
    schema: {
      body: {
        type: 'object',
        required: ['atual', 'nova'],
        properties: { atual: { type: 'string' }, nova: { type: 'string', minLength: 8, maxLength: 200 } },
      },
    },
  }, async (req) => {
    if (!req.usuarioId) throw httpError(401, 'Faça login para continuar.');
    const u = db.prepare('SELECT senha_hash FROM usuarios WHERE id = ?').get(req.usuarioId);
    if (!u || !conferirSenha(req.body.atual, u.senha_hash)) throw httpError(400, 'A senha atual está incorreta.');
    db.prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?').run(hashSenha(req.body.nova), req.usuarioId);
    return { ok: true };
  });

  // Pede o link de nova senha. A resposta é sempre a mesma, para não revelar quais e-mails têm conta.
  app.post('/esqueci', {
    schema: { body: { type: 'object', required: ['email'], properties: { email: { type: 'string', maxLength: 200 } } } },
  }, async (req) => {
    const resposta = { ok: true, mensagem: 'Se este e-mail tiver uma conta com o Telegram conectado, enviamos agora um link para criar uma senha nova. Abra o Telegram.' };
    const agora = Date.now();
    const email = req.body.email.trim().toLowerCase();
    const recentes = (k) => { const l = (pedidosSenha.get(k) ?? []).filter((t) => agora - t < 60 * 60 * 1000); pedidosSenha.set(k, l); return l; };
    if (recentes(`e:${email}`).length >= 3 || recentes(`ip:${req.ip}`).length >= 10) {
      throw httpError(429, 'Muitos pedidos de nova senha. Espere uma hora e tente de novo.');
    }
    recentes(`e:${email}`).push(agora); recentes(`ip:${req.ip}`).push(agora);
    const u = db.prepare('SELECT id, nome, telegram_chat_id, telegram_ativo FROM usuarios WHERE email = ? COLLATE NOCASE').get(email);
    const base = enderecoDoSistema();
    if (!u || !u.telegram_chat_id || !u.telegram_ativo || !app.telegram || !base) {
      if (u && base) req.log.info({ usuario: u.id }, 'esqueci a senha: conta sem Telegram conectado');
      return resposta;
    }
    const token = randomBytes(32).toString('base64url');
    db.prepare('DELETE FROM senha_tokens WHERE usuario_id = ? OR expira_em < ?').run(u.id, agora);
    db.prepare('INSERT INTO senha_tokens (token_hash, usuario_id, expira_em) VALUES (?, ?, ?)').run(hashLink(token), u.id, agora + VALIDADE_LINK_MS);
    const link = `${base}/#/redefinir-senha?t=${token}`;
    try {
      await app.telegram.enviarTexto(u.telegram_chat_id,
        `🔑 <b>Criar uma senha nova</b>\n\nAlguém (provavelmente você) pediu para trocar a senha do Busca Pregão IA.\n\n`
        + `<a href="${link}">Toque aqui para escolher a senha nova</a>\n\nO link vale por 15 minutos e só funciona uma vez. `
        + 'Se não foi você, ignore esta mensagem: sua senha continua a mesma.',
        link.startsWith('https://') ? { teclado: [[{ text: '🔑 Escolher senha nova', url: link }]] } : {});
    } catch (e) {
      req.log.warn({ err: e.message }, 'esqueci a senha: falha ao enviar no Telegram');
    }
    return resposta;
  });

  // Troca a senha com o link recebido no Telegram e já entra no sistema.
  app.post('/redefinir', {
    schema: {
      body: {
        type: 'object', required: ['token', 'senha'],
        properties: { token: { type: 'string', minLength: 20, maxLength: 200 }, senha: { type: 'string', minLength: 8, maxLength: 200 } },
      },
    },
  }, async (req, reply) => {
    const t = db.prepare('SELECT * FROM senha_tokens WHERE token_hash = ?').get(hashLink(req.body.token));
    if (!t || t.usado_em || t.expira_em < Date.now()) {
      throw httpError(400, 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".');
    }
    db.prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?').run(hashSenha(req.body.senha), t.usuario_id);
    db.prepare("UPDATE senha_tokens SET usado_em = datetime('now') WHERE token_hash = ?").run(t.token_hash);
    db.prepare('DELETE FROM senha_tokens WHERE usuario_id = ? AND usado_em IS NULL').run(t.usuario_id);
    const u = db.prepare('SELECT id, nome, email FROM usuarios WHERE id = ?').get(t.usuario_id);
    for (const k of [...erros.keys()]) if (k === `e:${u.email.toLowerCase()}`) erros.delete(k);
    reply.setCookie(COOKIE, criarToken(u.id), cookieOpts());
    return u;
  });

  app.get('/me', async (req) => {
    if (!req.usuarioId) throw httpError(401, 'Não autenticado.');
    const u = db.prepare('SELECT id, nome, email FROM usuarios WHERE id = ?').get(req.usuarioId);
    if (!u) throw httpError(401, 'Não autenticado.');
    return u;
  });
}
