/* Wedding guest characters API (Cloudflare Worker + D1).
 *
 *   GET    /api/guests              every visible character (no emails), for the home-page sim
 *   POST   /api/lookup  {email}     the characters saved under an email, for editing
 *   PUT    /api/party   {email, characters: [{slot, name, look, lines}]}   create / replace a party
 *   GET    /api/admin/characters    everything incl. hidden            (Authorization: Bearer ADMIN_TOKEN)
 *   POST   /api/admin/hide {id, hidden}                                (Authorization: Bearer ADMIN_TOKEN)
 *
 * Emails are never stored, only a salted SHA-256 hash of the lowercased address. */

const MAX_SLOTS = 2;
const MAX_LINES = 8;
const MAX_LINE = 140;
const MAX_NAME = 24;
const MAX_LOOK = 64;

export default {
  async fetch(req, env) {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    try {
      const out = await route(req, env, url);
      return json(out.body, out.status || 200, cors);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status, cors);
      console.error(e);
      return json({ error: 'Something went wrong' }, 500, cors);
    }
  },
};

async function route(req, env, url) {
  const p = url.pathname.replace(/\/+$/, '');
  if (p === '/api/guests' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, name, look, lines FROM characters WHERE hidden = 0 ORDER BY id').all();
    return { body: { guests: results.map(publicChar) } };
  }
  if (p === '/api/lookup' && req.method === 'POST') {
    const { email } = await body(req);
    const h = await emailHash(email, env);
    const { results } = await env.DB.prepare('SELECT id, slot, name, look, lines FROM characters WHERE email_hash = ? ORDER BY slot').bind(h).all();
    return { body: { characters: results.map((r) => Object.assign(publicChar(r), { slot: r.slot })) } };
  }
  if (p === '/api/party' && req.method === 'PUT') {
    const data = await body(req);
    const h = await emailHash(data.email, env);
    const chars = validateParty(data.characters);
    const slots = chars.map((c) => c.slot);
    const stmts = chars.map((c) => env.DB.prepare(
      `INSERT INTO characters (email_hash, slot, name, look, lines) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (email_hash, slot) DO UPDATE SET name = excluded.name, look = excluded.look, lines = excluded.lines, updated_at = datetime('now')`,
    ).bind(h, c.slot, c.name, JSON.stringify(c.look), JSON.stringify(c.lines)));
    // drop a plus-one that was removed in the creator
    stmts.push(env.DB.prepare(`DELETE FROM characters WHERE email_hash = ? AND slot NOT IN (${slots.map(() => '?').join(',')})`).bind(h, ...slots));
    await env.DB.batch(stmts);
    const { results } = await env.DB.prepare('SELECT id, slot, name, look, lines FROM characters WHERE email_hash = ? ORDER BY slot').bind(h).all();
    return { body: { characters: results.map((r) => Object.assign(publicChar(r), { slot: r.slot })) } };
  }
  if (p.startsWith('/api/admin/')) {
    admin(req, env);
    if (p === '/api/admin/characters' && req.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT id, slot, name, look, lines, hidden, created_at, updated_at FROM characters ORDER BY id').all();
      return { body: { characters: results.map((r) => Object.assign(publicChar(r), { slot: r.slot, hidden: !!r.hidden, created_at: r.created_at, updated_at: r.updated_at })) } };
    }
    if (p === '/api/admin/hide' && req.method === 'POST') {
      const { id, hidden } = await body(req);
      if (!Number.isInteger(id)) throw new HttpError(400, 'id must be an integer');
      await env.DB.prepare('UPDATE characters SET hidden = ? WHERE id = ?').bind(hidden === false ? 0 : 1, id).run();
      return { body: { ok: true } };
    }
  }
  throw new HttpError(404, 'Not found');
}

function publicChar(r) {
  return { id: r.id, name: r.name, look: JSON.parse(r.look), lines: JSON.parse(r.lines) };
}

function validateParty(list) {
  if (!Array.isArray(list) || list.length < 1 || list.length > MAX_SLOTS) throw new HttpError(400, `Send 1 to ${MAX_SLOTS} characters`);
  const seen = new Set();
  return list.map((c) => {
    if (!c || typeof c !== 'object') throw new HttpError(400, 'Bad character');
    const slot = c.slot;
    if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_SLOTS || seen.has(slot)) throw new HttpError(400, 'Bad slot');
    seen.add(slot);
    const name = clean(c.name).slice(0, MAX_NAME);
    if (!name) throw new HttpError(400, 'Every character needs a name');
    if (!Array.isArray(c.look) || !c.look.length || c.look.length > MAX_LOOK || !c.look.every((n) => Number.isInteger(n) && n >= 0 && n < 65536)) {
      throw new HttpError(400, 'Bad look');
    }
    if (!Array.isArray(c.lines)) throw new HttpError(400, 'Bad lines');
    const lines = c.lines.map((l) => clean(l).slice(0, MAX_LINE)).filter(Boolean).slice(0, MAX_LINES);
    if (!lines.length) throw new HttpError(400, 'Every character needs at least one line');
    return { slot, name, look: c.look, lines };
  });
}

// strip control characters and collapse whitespace
const clean = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

async function emailHash(email, env) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new HttpError(400, 'Please use a valid email');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((env.EMAIL_SALT || '') + email));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function admin(req, env) {
  const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!env.ADMIN_TOKEN || !tok || !timingSafeEqual(tok, env.ADMIN_TOKEN)) throw new HttpError(401, 'Unauthorized');
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function body(req) {
  if (Number(req.headers.get('Content-Length') || 0) > 20000) throw new HttpError(413, 'Too big');
  try { return await req.json(); } catch (e) { throw new HttpError(400, 'Expected JSON'); }
}

function corsHeaders(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = { 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
  if (allowed.includes(origin) || allowed.includes('*')) h['Access-Control-Allow-Origin'] = origin || '*';
  return h;
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, headers) });
}

class HttpError extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}
