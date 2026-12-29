#!/usr/bin/env node
/* Add and remove throwaway guests in the live database, for testing.
 *
 *   node test-guests.mjs add [count]   add `count` random test guests (default 5)
 *   node test-guests.mjs list          show the test guests currently stored
 *   node test-guests.mjs remove        delete every test guest
 *
 * Test guests are named "TEST <something>" and saved under test-guest-<n>@example.com,
 * so `remove` only ever touches rows whose name starts with "TEST ". Run from wedding/worker. */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, '..');
const PREFIX = 'TEST ';
const DB = 'wedding-guests';

// Load the site's own config and sprite engine so looks are always valid for the current art.
const sandbox = { window: {} };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
for (const f of ['js/config.js', 'js/sprite/core.js', 'js/sprite/face.js', 'js/sprite/hair.js', 'js/sprite/outfits.js',
  'js/sprite/wear.js', 'js/sprite/pets.js', 'js/sprite/render.js']) {
  vm.runInContext(readFileSync(join(site, f), 'utf8'), sandbox, { filename: f });
}
const S = sandbox.window.S;
const API = String(sandbox.window.WEDDING.API_BASE || '').replace(/\/+$/, '');
if (!API) throw new Error('API_BASE is empty in js/config.js');

const NAMES = ['Pat', 'Sam', 'Robin', 'Alex', 'Jo', 'Max', 'Kit', 'Lee', 'Ash', 'Remy', 'Sky', 'Noor', 'Ines', 'Theo', 'Uma', 'Bo'];
const LINES = ['Is there cake yet?', 'I love this song!', 'What a beautiful day.', 'Where is the bar?', 'Cheers to the couple!',
  'These shoes were a mistake.', 'Save me a dance.', 'I cried during the vows.'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function d1(sql) {
  const out = execFileSync('npx', ['--yes', 'wrangler', 'd1', 'execute', DB, '--remote', '--json', '--command', sql],
    { cwd: here, encoding: 'utf8', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' }, stdio: ['ignore', 'pipe', 'inherit'] });
  return JSON.parse(out.slice(out.indexOf('[')));
}
const testRows = () => d1(`SELECT id, slot, name, hidden, created_at FROM characters WHERE name GLOB '${PREFIX}*' ORDER BY id`)[0].results;

async function add(count) {
  const stamp = Date.now().toString(36);
  for (let i = 0; i < count; i++) {
    const name = PREFIX + pick(NAMES) + ' ' + (i + 1);
    const res = await fetch(API + '/api/party', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `test-guest-${stamp}-${i}@example.com`,
        characters: [{ slot: 0, name, look: S.encode(S.randomLook()), lines: [pick(LINES), pick(LINES)] }],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`${name}: ${res.status} ${data.error || ''}`);
    console.log(`added  #${data.characters[0].id}  ${name}`);
  }
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'add') {
  const n = arg === undefined ? 5 : Number(arg);
  if (!Number.isInteger(n) || n < 1 || n > 200) throw new Error('count must be a whole number from 1 to 200');
  await add(n);
} else if (cmd === 'list') {
  const rows = testRows();
  rows.forEach((r) => console.log(`#${r.id}  ${r.name}${r.hidden ? '  (hidden)' : ''}  ${r.created_at}`));
  console.log(`${rows.length} test guest(s)`);
} else if (cmd === 'remove') {
  const rows = testRows();
  if (rows.length) d1(`DELETE FROM characters WHERE name GLOB '${PREFIX}*'`);
  console.log(`removed ${rows.length} test guest(s); ${testRows().length} left`);
} else {
  console.log('usage: node test-guests.mjs add [count] | list | remove');
  process.exit(cmd ? 1 : 0);
}
