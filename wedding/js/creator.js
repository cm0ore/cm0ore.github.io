/* The RSVP character creator. Builds its own UI inside #creator.
 * One character per email (raise MAX_CHARS to 2 to allow a second); each has a look, a name and 1-8 bubble lines. */
(function (root) {
  'use strict';
  const S = root.S, API = root.WeddingAPI;
  const el = document.getElementById('creator');
  if (!el || !S) return;

  const MAX_LINES = 8, MAX_LEN = 140, MAX_CHARS = 1;
  const GROUPS = ['Body', 'Face', 'Hair', 'Clothes', 'Extras'];
  const POSES = {
    Stand: (t) => ({}),
    Wave: (t) => ({ armR: 'wave', frame: Math.floor(t * 4) }),
    Walk: (t) => ({ legs: 'walk', frame: Math.floor(t * 7) % 4 }),
    Sit: (t) => ({ legs: 'sit', eyes: t % 4 > 3.85 ? 'closed' : 'open' }),
    Cheers: (t) => ({ item: [3, 4, 5, 6].includes(state().look.item) ? null : 3, armR: t % 3 > 2 ? 'mouth' : 'hold' }),
    Dance: (t) => { const f = Math.floor(t * 2.6) % 4; const a = [['up', 'up'], ['out', 'out'], ['wave', 'wave'], ['hip', 'up']][f]; return { legs: 'walk', armL: a[0], armR: a[1], frame: f, bob: f % 2 }; },
    Cry: (t) => ({ armL: 'eye', item: 16, tears: true, frame: Math.floor(t * 3) }),
  };

  let party = { email: '', chars: [blank(0)] };
  let cur = 0, group = 'Body', catKey = 'body', pose = 'Wave', dirty = false;
  const state = () => party.chars[cur];

  function blank(slot) {
    return { slot, name: '', look: slot ? S.randomLook() : S.defaultLook(), lines: [''] };
  }

  el.innerHTML = `
    <div class="cc-party">
      <label class="cc-field cc-email"><span>Your email <small>(you'll use it to come back and edit)</small></span>
        <input type="email" autocomplete="email" placeholder="you@example.com" required></label>
      <button type="button" class="btn btn-ghost cc-load">Load my character</button>
    </div>
    <div class="cc-tabs" role="tablist"></div>
    <div class="cc-main">
      <div class="cc-left">
        <div class="cc-preview"><canvas width="240" height="360"></canvas><img class="cc-pet" alt=""></div>
        <div class="cc-poses"></div>
        <div class="cc-tools">
          <button type="button" class="btn btn-small cc-random" data-confetti>🎲 Randomize</button>
          <button type="button" class="btn btn-small btn-ghost cc-reset">↺ Reset</button>
        </div>
      </div>
      <div class="cc-right">
        <div class="cc-groups" role="tablist"></div>
        <div class="cc-cats"></div>
        <div class="cc-grid"></div>
      </div>
    </div>
    <div class="cc-words">
      <label class="cc-field"><span>Character name</span><input class="cc-name" maxlength="24" placeholder="What should we call you?"></label>
      <div class="cc-field"><span>Things you'll say in the clubhouse <small>(at least one; they pop up in speech bubbles)</small></span>
        <div class="cc-lines"></div>
        <button type="button" class="btn btn-small btn-ghost cc-addline">+ Add another line</button>
      </div>
    </div>
    <div class="cc-save-row">
      <button type="button" class="btn btn-big cc-save">Save & join the party ✨</button>
      <button type="button" class="btn btn-small btn-ghost cc-copy" title="For the couple: copy this look into config.js">Copy look code</button>
      <p class="cc-msg" role="status"></p>
    </div>`;

  const $ = (s) => el.querySelector(s);
  const emailIn = $('.cc-email input'), nameIn = $('.cc-name'), msg = $('.cc-msg');
  const pcv = $('.cc-preview canvas'), pctx = pcv.getContext('2d');
  pctx.imageSmoothingEnabled = false;
  const petImg = $('.cc-pet');

  // ---------- preview ----------
  let t0 = performance.now(), lastKey = '', lastPet = -1;
  function drawPreview() {
    const t = (performance.now() - t0) / 1000;
    const p = POSES[pose](t);
    const key = JSON.stringify([state().look, p]);
    if (key !== lastKey) {
      lastKey = key;
      const c = S.render(state().look, p);
      pctx.clearRect(0, 0, pcv.width, pcv.height);
      pctx.drawImage(c, 0, 0, 240, 360);
    }
    const pet = state().look.pet;
    if (pet !== lastPet) {
      lastPet = pet;
      const pc = S.renderPet(pet, 0);
      petImg.hidden = !pc;
      if (pc) petImg.src = big(pc, 5).toDataURL();
    }
    requestAnimationFrame(drawPreview);
  }
  function big(c, k) {
    const o = document.createElement('canvas');
    o.width = c.width * k;
    o.height = c.height * k;
    const x = o.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(c, 0, 0, o.width, o.height);
    return o;
  }
  const poseBox = $('.cc-poses');
  for (const name of Object.keys(POSES)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (name === pose ? ' on' : '');
    b.textContent = name;
    b.addEventListener('click', () => { pose = name; t0 = performance.now(); poseBox.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); });
    poseBox.appendChild(b);
  }

  // ---------- categories ----------
  const groupBox = $('.cc-groups'), catBox = $('.cc-cats'), grid = $('.cc-grid');
  for (const g of GROUPS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cc-group';
    b.textContent = g;
    b.dataset.g = g;
    b.addEventListener('click', () => { group = g; catKey = S.CATEGORIES.find((c) => c.group === g).key; renderCats(); });
    groupBox.appendChild(b);
  }
  function renderCats() {
    groupBox.querySelectorAll('.cc-group').forEach((b) => b.classList.toggle('on', b.dataset.g === group));
    catBox.innerHTML = '';
    for (const c of S.CATEGORIES.filter((c) => c.group === group)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (c.key === catKey ? ' on' : '');
      b.innerHTML = `<span aria-hidden="true">${c.icon}</span> ${c.label}`;
      b.addEventListener('click', () => { catKey = c.key; renderCats(); });
      catBox.appendChild(b);
    }
    renderGrid();
  }

  function thumb(look, cat, i) {
    const cv = document.createElement('canvas');
    if (cat.crop === 'pet') {
      cv.width = 20; cv.height = 16;
      const pc = S.renderPet(i, 0);
      if (pc) cv.getContext('2d').drawImage(pc, 0, 0);
      return cv;
    }
    const [x, y, w, h] = S.cropBox(look, cat.crop);
    cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(S.render(look, {}), x, y, w, h, 0, 0, w, h);
    return cv;
  }
  const swatchCss = (hex) => (hex === 'rainbow' ? `linear-gradient(${S.RAINBOW.join(',')})` : hex || 'transparent');

  // render grids lazily in small batches so switching tabs stays snappy
  let gridJob = 0;
  function renderGrid() {
    const job = ++gridJob;
    const cat = S.CAT[catKey];
    const look = state().look;
    grid.innerHTML = '';
    grid.className = 'cc-grid ' + (cat.type === 'color' ? 'is-colors' : cat.type === 'bits' ? 'is-bits' : 'is-parts');
    const items = cat.opts.map((opt, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cc-opt';
      const label = Array.isArray(opt) ? opt[0] : opt;
      b.title = label;
      b.setAttribute('aria-label', label);
      if (cat.type === 'color') {
        const sw = document.createElement('span');
        sw.className = 'cc-swatch' + (opt[1] ? '' : ' is-none');
        sw.style.background = swatchCss(opt[1]);
        b.append(sw);
      } else {
        const name = document.createElement('small');
        name.textContent = label;
        b.append(name);
      }
      b.addEventListener('click', () => choose(cat, i));
      grid.appendChild(b);
      return b;
    });
    markGrid();
    if (cat.type === 'color') return;
    let i = 0;
    const step = () => {
      if (job !== gridJob) return;
      const end = Math.min(items.length, i + 8);
      for (; i < end; i++) {
        let l = Object.assign({}, look);
        if (cat.type === 'bits') l[cat.key] = 1 << i;
        else l[cat.key] = i;
        if (cat.key === 'outfit') l = withOutfitColors(l, i);
        items[i].prepend(thumb(l, cat, i));
      }
      if (i < items.length) requestAnimationFrame(step);
    };
    step();
  }
  function markGrid() {
    const cat = S.CAT[catKey], v = state().look[catKey];
    grid.querySelectorAll('.cc-opt').forEach((b, i) => {
      const on = cat.type === 'bits' ? !!(v & (1 << i)) : v === i;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
  }
  function withOutfitColors(look, i) {
    const o = S.OUTFITS[i];
    const l = Object.assign({}, look, { outfit: i });
    if (o.col != null) l.color = o.col;
    if (o.acc != null) l.accent = o.acc;
    return l;
  }
  function choose(cat, i) {
    const s = state();
    if (cat.type === 'bits') s.look[cat.key] ^= 1 << i;
    else if (cat.key === 'outfit') s.look = withOutfitColors(s.look, i);
    else s.look[cat.key] = i;
    dirty = true;
    // other categories' thumbnails depend on the look, so refresh them when the base changes
    if (['body', 'skin', 'head', 'hair', 'hairColor', 'outfit', 'color', 'accent'].includes(cat.key) && cat.type !== 'color') renderGrid();
    else markGrid();
  }

  $('.cc-random').addEventListener('click', () => { state().look = S.randomLook(); dirty = true; renderGrid(); });
  $('.cc-reset').addEventListener('click', () => { state().look = S.defaultLook(); dirty = true; renderGrid(); });

  // ---------- party tabs ----------
  const tabBox = $('.cc-tabs');
  function renderTabs() {
    tabBox.innerHTML = '';
    party.chars.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cc-tab' + (i === cur ? ' on' : '');
      const face = thumb(c.look, { crop: 'head' });
      b.append(face, document.createTextNode(c.name || (i ? 'Second character' : 'You')));
      b.addEventListener('click', () => { readWords(); cur = i; renderAll(); });
      tabBox.appendChild(b);
      if (i > 0) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'cc-tab-x';
        x.title = 'Remove this character';
        x.textContent = '×';
        x.addEventListener('click', (e) => { e.stopPropagation(); party.chars.splice(i, 1); cur = 0; dirty = true; renderAll(); });
        b.appendChild(x);
      }
    });
    if (party.chars.length < MAX_CHARS) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'cc-tab cc-tab-add';
      add.textContent = '+ Add another character';
      add.addEventListener('click', () => {
        readWords();
        const used = party.chars.map((c) => c.slot);
        party.chars.push(blank([0, 1].find((s) => !used.includes(s))));
        cur = party.chars.length - 1;
        dirty = true;
        renderAll();
      });
      tabBox.appendChild(add);
    }
  }

  // ---------- name + lines ----------
  const linesBox = $('.cc-lines');
  function renderWords() {
    const s = state();
    nameIn.value = s.name;
    linesBox.innerHTML = '';
    if (!s.lines.length) s.lines = [''];
    s.lines.forEach((l, i) => {
      const row = document.createElement('div');
      row.className = 'cc-line';
      const inp = document.createElement('input');
      inp.maxLength = MAX_LEN;
      inp.value = l;
      inp.placeholder = ['Congrats you two!!', 'Where is the cake?', 'I call dibs on the dance floor.', 'Is that a banana slug?'][i % 4];
      inp.setAttribute('aria-label', 'Line ' + (i + 1));
      inp.addEventListener('input', () => { s.lines[i] = inp.value; dirty = true; });
      row.appendChild(inp);
      if (s.lines.length > 1) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'cc-line-x';
        x.setAttribute('aria-label', 'Remove line');
        x.textContent = '×';
        x.addEventListener('click', () => { s.lines.splice(i, 1); dirty = true; renderWords(); });
        row.appendChild(x);
      }
      linesBox.appendChild(row);
    });
    $('.cc-addline').hidden = s.lines.length >= MAX_LINES;
  }
  nameIn.addEventListener('input', () => { state().name = nameIn.value; dirty = true; });
  nameIn.addEventListener('change', renderTabs);
  $('.cc-addline').addEventListener('click', () => {
    state().lines.push('');
    renderWords();
    const ins = linesBox.querySelectorAll('input');
    ins[ins.length - 1].focus();
  });
  function readWords() {
    const s = state();
    s.name = nameIn.value;
    s.lines = [...linesBox.querySelectorAll('input')].map((i) => i.value);
  }

  function renderAll() { renderTabs(); renderCats(); renderWords(); lastKey = ''; lastPet = -1; }

  // ---------- load / save ----------
  const say = (text, kind) => { msg.textContent = text; msg.className = 'cc-msg ' + (kind || ''); };
  const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  $('.cc-load').addEventListener('click', async () => {
    const email = emailIn.value.trim();
    if (!validEmail(email)) { say('Type the email you used when you first saved.', 'err'); emailIn.focus(); return; }
    say('Looking you up…');
    try {
      const chars = await API.lookup(email);
      if (!chars.length) { say("No characters for that email yet. Make one below!", 'ok'); return; }
      party = { email, chars: chars.map((c) => ({ slot: c.slot, name: c.name, look: S.decode(c.look), lines: c.lines.length ? c.lines : [''] })) };
      cur = 0;
      dirty = false;
      renderAll();
      say(`Welcome back${chars[0].name ? ', ' + chars[0].name : ''}! Make your changes and save again.`, 'ok');
    } catch (e) { say(e.message, 'err'); }
  });

  $('.cc-save').addEventListener('click', async () => {
    readWords();
    const email = emailIn.value.trim();
    if (!validEmail(email)) { say('Please add your email first, so you can edit later.', 'err'); emailIn.focus(); return; }
    for (let i = 0; i < party.chars.length; i++) {
      const c = party.chars[i];
      c.name = c.name.trim();
      c.lines = c.lines.map((l) => l.trim()).filter(Boolean);
      if (!c.name || !c.lines.length) {
        cur = i;
        renderAll();
        if (!c.lines.length) c.lines = [''];
        renderWords();
        say(`${i ? 'Your second character needs' : 'You need'} a name and at least one line to say.`, 'err');
        (c.name ? linesBox.querySelector('input') : nameIn).focus();
        return;
      }
    }
    say('Saving…');
    const btn = $('.cc-save');
    btn.disabled = true;
    try {
      await API.save(email, party.chars.map((c) => ({ slot: c.slot, name: c.name, look: S.encode(c.look), lines: c.lines })));
      party.email = email;
      dirty = false;
      renderAll();
      say(API.live ? "Saved! You're in the clubhouse now. Go find yourself on the home page 💕" : 'Saved in this browser (demo mode: the couple has not connected the guest database yet).', 'ok');
      if (root.confetti) root.confetti();
    } catch (e) {
      say('Hmm, that did not save: ' + e.message, 'err');
    } finally { btn.disabled = false; }
  });

  $('.cc-copy').addEventListener('click', async () => {
    const look = state().look, out = {};
    for (const k of S.KEYS) if (look[k]) out[k] = look[k];
    const text = 'look: ' + JSON.stringify(out).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ');
    try { await navigator.clipboard.writeText(text); say('Look code copied!', 'ok'); } catch (e) { prompt('Copy this:', text); }
  });

  addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  renderAll();
  requestAnimationFrame(drawPreview);
})(window);
