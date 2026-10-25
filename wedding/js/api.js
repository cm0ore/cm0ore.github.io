/* Talks to the Cloudflare Worker (see worker/). With no API_BASE set it falls back to localStorage
 * so the site works as a demo before the backend exists. */
(function (root) {
  'use strict';
  const cfg = root.WEDDING || {};
  const BASE = (cfg.API_BASE || '').replace(/\/+$/, '');
  const LS = 'wedding-demo-db';
  const MINE = 'wedding-mine';

  async function call(path, opts) {
    const res = await fetch(BASE + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts));
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
    return body;
  }
  const norm = (e) => String(e || '').trim().toLowerCase();
  // localStorage can be missing or throw (private browsing), so fall back to memory
  const mem = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] == null ? null : mem[k]; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
  };
  const local = {
    read: () => { try { return JSON.parse(store.get(LS)) || {}; } catch (e) { return {}; } },
    write: (db) => store.set(LS, JSON.stringify(db)),
  };

  root.WeddingAPI = {
    live: !!BASE,

    // -> [{ id, name, look: [..ints], lines: [..] }]
    async guests() {
      if (BASE) return (await call('/api/guests')).guests || [];
      const db = local.read(), out = [];
      for (const party of Object.values(db)) out.push(...party);
      return out;
    },

    // -> [{ id, slot, name, look, lines }] for that email (empty if new)
    async lookup(email) {
      email = norm(email);
      if (BASE) return (await call('/api/lookup', { method: 'POST', body: JSON.stringify({ email }) })).characters || [];
      return local.read()[email] || [];
    },

    // chars: [{ slot, name, look, lines }] -> saved list with ids
    async save(email, chars) {
      email = norm(email);
      let saved;
      if (BASE) saved = (await call('/api/party', { method: 'PUT', body: JSON.stringify({ email, characters: chars }) })).characters || [];
      else {
        const db = local.read();
        saved = chars.map((c) => Object.assign({ id: 'local-' + email + '-' + c.slot }, c));
        db[email] = saved;
        local.write(db);
      }
      this.remember(saved.map((c) => c.id));
      return saved;
    },

    // ids of characters made in this browser get a little heart in the sim
    mine() { try { return JSON.parse(store.get(MINE)) || []; } catch (e) { return []; } },
    remember(ids) { store.set(MINE, JSON.stringify(ids.map(String))); },
  };
})(window);
